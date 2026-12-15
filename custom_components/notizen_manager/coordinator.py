# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): e06d7484ef65d2342bfec8f078d8d948aa3839b772341be8550333c054d0b2a1
"""Koordinator: hält den Stand aus Google Notizen und schreibt Änderungen."""

from __future__ import annotations

import asyncio
from collections import deque
from collections.abc import Callable
from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, HomeAssistantError
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import KeepAuthError, KeepClient, KeepConnectionError, KeepLabel, KeepList
from .const import (
    CONF_LISTS,
    CONF_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    EVENT_ITEM_ADDED,
    EVENT_ITEM_COMPLETED,
    EVENT_LOG_SIZE,
    STORAGE_SAVE_DELAY,
    STORAGE_VERSION,
)

_LOGGER = logging.getLogger(__name__)

type NotizenManagerConfigEntry = ConfigEntry[NotizenManagerCoordinator]


class NotizenManagerCoordinator(DataUpdateCoordinator[dict[str, KeepList]]):
    """Fragt Google Notizen regelmäßig ab und bündelt Schreibzugriffe."""

    config_entry: NotizenManagerConfigEntry

    def __init__(
        self, hass: HomeAssistant, entry: NotizenManagerConfigEntry, client: KeepClient
    ) -> None:
        minutes = int(entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL))
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(minutes=minutes),
        )
        self.client = client
        self._lock = asyncio.Lock()
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}"
        )
        self._stored: dict[str, Any] = {}
        self._keep_state: dict | None = None
        self.last_sync: datetime | None = None
        self.last_error: str | None = None
        self.mirror: Any = None  # MirrorManager, wird in __init__.py gesetzt
        self.labels: dict[str, KeepLabel] = {}
        self.trash: dict[str, KeepList] = {}
        # Protokoll seit Start für die Karte (Einstellungen → Ereignisse)
        self.events: deque[dict[str, Any]] = deque(maxlen=EVENT_LOG_SIZE)

    # --- Speicher -------------------------------------------------------
    @property
    def mirror_snapshots(self) -> dict[str, dict[str, bool]]:
        """Abgleich-Schnappschüsse der Kopplungen (siehe mirror.py)."""
        return self._stored.setdefault("mirror", {})

    def schedule_save(self) -> None:
        self._store.async_delay_save(self._data_to_save, STORAGE_SAVE_DELAY)

    def _data_to_save(self) -> dict[str, Any]:
        return {"keep_state": self._keep_state, "mirror": self.mirror_snapshots}

    # --- Abgleich -------------------------------------------------------
    async def _async_setup(self) -> None:
        self._stored = await self._store.async_load() or {}
        state = self._stored.get("keep_state")
        try:
            await self.hass.async_add_executor_job(self.client.login, state)
        except KeepAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except KeepConnectionError as err:
            raise UpdateFailed(str(err)) from err

    def _sync_job(self, action: Callable[..., Any] | None, args: tuple) -> tuple[Any, dict]:
        """Im Executor: holen, ggf. ändern, hochladen, Stand lesen."""
        result = None
        if action is not None:
            self.client.sync()  # vorher den neuesten Stand holen
            result = action(*args)
        self.client.sync()
        snapshot = self.client.snapshot()
        self.labels = self.client.labels()
        self.trash = self.client.trash_snapshot()
        self._keep_state = self.client.dump()
        return result, snapshot

    async def _async_update_data(self) -> dict[str, KeepList]:
        async with self._lock:
            try:
                _, data = await self.hass.async_add_executor_job(self._sync_job, None, ())
            except KeepAuthError as err:
                self.last_error = "auth"
                raise ConfigEntryAuthFailed(str(err)) from err
            except KeepConnectionError as err:
                self.last_error = str(err)
                self.log_event("sync_failed", error=str(err))
                raise UpdateFailed(str(err)) from err
        self._after_sync(data)
        return data

    def log_event(self, kind: str, **data: Any) -> None:
        """Eintrag im Protokoll der Karte (ohne Weitergabe nach außen)."""
        self.events.appendleft({"time": dt_util.utcnow().isoformat(), "kind": kind, **data})

    async def async_write(self, action: Callable[..., Any], *args: Any) -> Any:
        """Änderung an Google Notizen senden und den neuen Stand übernehmen."""
        async with self._lock:
            try:
                result, data = await self.hass.async_add_executor_job(
                    self._sync_job, action, args
                )
            except KeepAuthError as err:
                self.config_entry.async_start_reauth(self.hass)
                raise HomeAssistantError(
                    translation_domain=DOMAIN, translation_key="auth_failed"
                ) from err
            except KeepConnectionError as err:
                self.log_event("write_failed", error=str(err))
                raise HomeAssistantError(
                    translation_domain=DOMAIN,
                    translation_key="write_failed",
                    translation_placeholders={"error": str(err)},
                ) from err
        self._after_sync(data)
        self.async_set_updated_data(data)
        return result

    def _after_sync(self, data: dict[str, KeepList]) -> None:
        if self.data is not None:
            self._fire_events(self.data, data)
        self.last_sync = dt_util.utcnow()
        self.last_error = None
        self.schedule_save()

    def _fire_events(self, old: dict[str, KeepList], new: dict[str, KeepList]) -> None:
        """Ereignisse für neue und erledigte Einträge (nur gewählte Listen)."""
        wanted = set(self.config_entry.options.get(CONF_LISTS, []))
        for list_id in wanted:
            before, after = old.get(list_id), new.get(list_id)
            if before is None or after is None:
                continue
            previous = {item.uid: item for item in before.items}
            for item in after.items:
                prev = previous.get(item.uid)
                base = {"list_id": list_id, "list": after.title, "item": item.text}
                if prev is None and not item.checked:
                    self.hass.bus.async_fire(EVENT_ITEM_ADDED, base)
                    self.log_event("item_added", list=after.title, item=item.text)
                elif prev is not None and item.checked and not prev.checked:
                    self.hass.bus.async_fire(EVENT_ITEM_COMPLETED, base)
                    self.log_event("item_completed", list=after.title, item=item.text)
