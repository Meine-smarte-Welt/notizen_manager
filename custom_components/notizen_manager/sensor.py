# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): bdf430c96be61470ed8a964eef3eabad82bc07220630a207fb6d4b57aa88cf5b
"""Übersichts-Sensoren: offene Einträge und letzter Abgleich."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import CONF_LISTS, CONF_MIRRORS, EXPERIMENTAL_FEATURES, VERSION
from .coordinator import NotizenManagerConfigEntry, NotizenManagerCoordinator
from .todo import device_info


async def async_setup_entry(
    hass: HomeAssistant,
    entry: NotizenManagerConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(
        [OpenItemsSensor(coordinator, entry), LastSyncSensor(coordinator, entry)]
    )


class _Base(CoordinatorEntity[NotizenManagerCoordinator], SensorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator: NotizenManagerCoordinator, entry: NotizenManagerConfigEntry) -> None:
        super().__init__(coordinator)
        self._entry = entry
        self._attr_unique_id = f"{entry.entry_id}_{self.translation_key}"
        self._attr_device_info = device_info(entry)


class OpenItemsSensor(_Base):
    """Offene Einträge über alle gewählten Listen."""

    _attr_translation_key = "open_items"
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> int | None:
        if self.coordinator.data is None:
            return None
        return sum(
            sum(1 for item in self.coordinator.data[list_id].items if not item.checked)
            for list_id in self._entry.options.get(CONF_LISTS, [])
            if list_id in self.coordinator.data
        )

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        lists = {
            data[list_id].title: sum(1 for i in data[list_id].items if not i.checked)
            for list_id in self._entry.options.get(CONF_LISTS, [])
            if list_id in data
        }
        return {
            "lists": lists,
            "mirrors": len(self._entry.options.get(CONF_MIRRORS, {})),
            "notes": sum(1 for n in data.values() if n.kind == "note"),
            "labels": sorted(lab.name for lab in self.coordinator.labels.values()),
            "version": VERSION,
            # Teil 0.10: alle experimentellen Funktionen sichtbar
            "experimental_features": list(EXPERIMENTAL_FEATURES.values()),
        }


class LastSyncSensor(_Base):
    """Zeitpunkt des letzten erfolgreichen Abgleichs."""

    _attr_translation_key = "last_sync"
    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    @property
    def native_value(self) -> datetime | None:
        return self.coordinator.last_sync
