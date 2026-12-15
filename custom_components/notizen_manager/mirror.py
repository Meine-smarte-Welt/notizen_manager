# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): f82b3264bf1013f88065ee35dbca8253c535d48139da60cfd70159463d6c06e2
"""Kopplung einer Google-Notizen-Liste mit einer vorhandenen HA-Todo-Liste.

Beispiel: Die Liste „Einkauf“ aus Google Notizen wird mit todo.einkaufsliste
abgeglichen. Verglichen wird über den Text des Eintrags (Groß-/Kleinschreibung
und Leerzeichen am Rand egal). Ein Schnappschuss des letzten gemeinsamen
Stands entscheidet, welche Seite etwas geändert hat:

* Eintrag nur auf einer Seite, nicht im Schnappschuss  -> neu, auf die andere Seite kopieren
* Eintrag nur auf einer Seite, aber im Schnappschuss   -> auf der anderen Seite gelöscht, hier auch löschen
* Erledigt-Status unterschiedlich                      -> die Seite, die vom Schnappschuss abweicht, gewinnt
  (haben beide geändert, gewinnt Google Notizen)

Beim ersten Abgleich gibt es keinen Schnappschuss: Dann wird nur ergänzt, nie gelöscht.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.components.todo import TodoItemStatus
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers.debounce import Debouncer
from homeassistant.helpers.event import async_track_state_change_event

from .api import KeepItem
from .const import CONF_MIRRORS, CONF_NEW_ITEMS_TOP
from .coordinator import NotizenManagerConfigEntry, NotizenManagerCoordinator

_LOGGER = logging.getLogger(__name__)


def _key(text: str) -> str:
    return " ".join(text.split()).casefold()


class MirrorManager:
    """Hält alle Kopplungen eines Config Entry."""

    def __init__(
        self, hass: HomeAssistant, entry: NotizenManagerConfigEntry, coordinator: NotizenManagerCoordinator
    ) -> None:
        self.hass = hass
        self.entry = entry
        self.coordinator = coordinator
        self.pairs: dict[str, str] = dict(entry.options.get(CONF_MIRRORS, {}))
        self._unsubs: list[CALLBACK_TYPE] = []
        self._running = False
        self._debouncer = Debouncer(
            hass, _LOGGER, cooldown=2.0, immediate=False, function=self.async_sync_all
        )

    @callback
    def async_start(self) -> None:
        if not self.pairs:
            return
        self._unsubs.append(self.coordinator.async_add_listener(self._schedule))
        self._unsubs.append(
            async_track_state_change_event(self.hass, list(self.pairs.values()), self._state_changed)
        )
        self._schedule()

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        self._debouncer.async_cancel()

    @callback
    def _state_changed(self, event: Event[EventStateChangedData]) -> None:
        self._schedule()

    @callback
    def _schedule(self) -> None:
        if not self._running:
            self.hass.async_create_task(self._debouncer.async_call())

    async def async_sync_all(self) -> None:
        if self._running or self.coordinator.data is None:
            return
        self._running = True
        try:
            for list_id, entity_id in self.pairs.items():
                try:
                    await self._async_sync_pair(list_id, entity_id)
                except Exception:  # noqa: BLE001 - eine Kopplung darf die andere nicht stoppen
                    _LOGGER.exception("Kopplung %s <-> %s fehlgeschlagen", list_id, entity_id)
        finally:
            self._running = False

    async def _async_ha_items(self, entity_id: str) -> list[dict[str, Any]] | None:
        if self.hass.states.get(entity_id) is None:
            return None
        response = await self.hass.services.async_call(
            "todo", "get_items", {"entity_id": entity_id}, blocking=True, return_response=True
        )
        return list((response or {}).get(entity_id, {}).get("items", []))

    async def _async_sync_pair(self, list_id: str, entity_id: str) -> None:
        keep_list = self.coordinator.data.get(list_id)
        ha_raw = await self._async_ha_items(entity_id)
        if keep_list is None or ha_raw is None:
            _LOGGER.debug("Kopplung %s <-> %s: eine Seite fehlt", list_id, entity_id)
            return

        pair_key = f"{list_id}|{entity_id}"
        snapshot: dict[str, bool] | None = self.coordinator.mirror_snapshots.get(pair_key)

        keep: dict[str, KeepItem] = {}
        for item in keep_list.items:
            keep.setdefault(_key(item.text), item)
        ha: dict[str, dict[str, Any]] = {}
        for item in ha_raw:
            ha.setdefault(_key(item.get("summary", "")), item)

        keep_add: list[tuple[str, bool]] = []
        keep_update: list[tuple[str, bool]] = []
        keep_delete: list[str] = []
        ha_add: list[tuple[str, bool]] = []
        ha_update: list[tuple[str, bool]] = []
        ha_delete: list[str] = []
        new_snapshot: dict[str, bool] = {}

        for key in set(keep) | set(ha) | set(snapshot or {}):
            if not key:
                continue
            k, h = keep.get(key), ha.get(key)
            known = snapshot is not None and key in snapshot
            if k is not None and h is not None:
                h_done = h.get("status") == TodoItemStatus.COMPLETED
                done = k.checked
                if k.checked != h_done:
                    if known and snapshot[key] == k.checked:
                        done = h_done  # in HA geändert
                        keep_update.append((k.uid, done))
                    else:
                        ha_update.append((h["uid"], done))  # in Google Notizen geändert
                new_snapshot[key] = done
            elif k is not None:
                if known:
                    keep_delete.append(k.uid)
                else:
                    ha_add.append((k.text, k.checked))
                    new_snapshot[key] = k.checked
            elif h is not None:
                if known:
                    ha_delete.append(h["uid"])
                else:
                    h_done = h.get("status") == TodoItemStatus.COMPLETED
                    keep_add.append((h.get("summary", ""), h_done))
                    new_snapshot[key] = h_done

        changed = any((keep_add, keep_update, keep_delete, ha_add, ha_update, ha_delete))
        if changed:
            _LOGGER.debug(
                "Kopplung %s <-> %s: Keep +%d ~%d -%d, HA +%d ~%d -%d",
                list_id, entity_id, len(keep_add), len(keep_update), len(keep_delete),
                len(ha_add), len(ha_update), len(ha_delete),
            )

        # Schnappschuss zuerst setzen, damit die eigenen Änderungen keinen
        # zweiten Durchlauf mit falscher Richtung auslösen.
        self.coordinator.mirror_snapshots[pair_key] = new_snapshot
        self.coordinator.schedule_save()

        if keep_add or keep_update or keep_delete:
            top = bool(self.entry.options.get(CONF_NEW_ITEMS_TOP, False))
            client = self.coordinator.client

            def _apply() -> None:
                for text, done in keep_add:
                    client.add_item(list_id, text, done, top)
                for uid, done in keep_update:
                    client.update_item(list_id, uid, None, done)
                if keep_delete:
                    client.delete_items(list_id, keep_delete)

            await self.coordinator.async_write(_apply)

        for text, done in ha_add:
            await self._call("add_item", entity_id, {"item": text})
            if done:
                await self._call(
                    "update_item", entity_id, {"item": text, "status": TodoItemStatus.COMPLETED}
                )
        for uid, done in ha_update:
            status = TodoItemStatus.COMPLETED if done else TodoItemStatus.NEEDS_ACTION
            await self._call("update_item", entity_id, {"item": uid, "status": status})
        if ha_delete:
            await self._call("remove_item", entity_id, {"item": ha_delete})

    async def _call(self, service: str, entity_id: str, data: dict[str, Any]) -> None:
        try:
            await self.hass.services.async_call(
                "todo", service, {"entity_id": entity_id, **data}, blocking=True
            )
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("%s auf %s nicht möglich: %s", service, entity_id, err)
