# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): 4b55240566ee458762ca053636af72654604c24fc52e0681ad1916c0e91e5f1d
"""Anonymisierter Diagnose-Download (keine Texte, keine Tokens)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.core import HomeAssistant

from .const import CONF_EMAIL, CONF_MASTER_TOKEN, CONF_DEVICE_ID, CONF_MIRRORS, VERSION
from .coordinator import NotizenManagerConfigEntry

TO_REDACT = {CONF_EMAIL, CONF_MASTER_TOKEN, CONF_DEVICE_ID, "title"}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: NotizenManagerConfigEntry
) -> dict[str, Any]:
    coordinator = entry.runtime_data
    data = coordinator.data or {}
    selected = entry.options.get("lists", [])
    return {
        "version": VERSION,
        "entry": async_redact_data({"data": dict(entry.data), "title": entry.title}, TO_REDACT),
        "options": {
            "lists": len(selected),
            "scan_interval": entry.options.get("scan_interval"),
            "new_items_top": entry.options.get("new_items_top"),
            "mirrors": len(entry.options.get(CONF_MIRRORS, {})),
            "allow_users_check": entry.options.get("allow_users_check"),
        },
        "keep": {
            "lists_total": sum(1 for n in data.values() if n.kind == "list"),
            "notes_total": sum(1 for n in data.values() if n.kind == "note"),
            "labels_total": len(coordinator.labels),
            "trash_total": len(coordinator.trash),
            "lists_selected_found": sum(1 for i in selected if i in data),
            "items_per_selected_list": [
                {
                    "items": len(data[i].items),
                    "checked": sum(1 for x in data[i].items if x.checked),
                    "archived": data[i].archived,
                }
                for i in selected
                if i in data
            ],
        },
        "last_sync": coordinator.last_sync.isoformat() if coordinator.last_sync else None,
        "last_update_success": coordinator.last_update_success,
        "last_error": coordinator.last_error,
    }
