# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): 55bafbcfebc6ab1e73c2951a144c0f467916f49f582f3e1cc41dd5a1ec1e307f
"""Notizen Manager: Notizen, Listen und Tags aus Google Notizen (Google Keep) in Home Assistant."""

from __future__ import annotations

import logging
import os

import voluptuous as vol

from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from .api import KeepClient
from .const import (
    ATTR_ENTRY_ID,
    ATTR_TITLE,
    CARD_FILENAME,
    CARD_URL,
    CONF_DEVICE_ID,
    CONF_EMAIL,
    CONF_LISTS,
    CONF_MASTER_TOKEN,
    DOMAIN,
    PLATFORMS,
    SERVICE_CREATE_LIST,
    SERVICE_SYNC_NOW,
    STORAGE_VERSION,
    URL_BASE,
    URL_BRAND,
    VERSION,
)
from .coordinator import NotizenManagerConfigEntry, NotizenManagerCoordinator
from .mirror import MirrorManager
from .update_check import UpdateChecker
from .websocket_api import async_register as async_register_websocket

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Services, WebSocket-Befehle und Versionsprüfung registrieren."""
    hass.data.setdefault(DOMAIN, {})["update"] = UpdateChecker(hass)
    async_register_websocket(hass)

    def _entries(call: ServiceCall) -> list[NotizenManagerConfigEntry]:
        entries = [
            e for e in hass.config_entries.async_loaded_entries(DOMAIN)
            if ATTR_ENTRY_ID not in call.data or e.entry_id == call.data[ATTR_ENTRY_ID]
        ]
        if not entries:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="no_entry"
            )
        return entries

    async def sync_now(call: ServiceCall) -> None:
        for entry in _entries(call):
            await entry.runtime_data.async_refresh()
            await entry.runtime_data.mirror.async_sync_all()

    async def create_list(call: ServiceCall) -> None:
        entry = _entries(call)[0]
        coordinator = entry.runtime_data
        list_id = await coordinator.async_write(
            coordinator.client.create_list, call.data[ATTR_TITLE]
        )
        options = dict(entry.options)
        options[CONF_LISTS] = [*options.get(CONF_LISTS, []), list_id]
        hass.config_entries.async_update_entry(entry, options=options)

    hass.services.async_register(
        DOMAIN, SERVICE_SYNC_NOW, sync_now, schema=vol.Schema({vol.Optional(ATTR_ENTRY_ID): cv.string})
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_CREATE_LIST,
        create_list,
        schema=vol.Schema(
            {vol.Required(ATTR_TITLE): cv.string, vol.Optional(ATTR_ENTRY_ID): cv.string}
        ),
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: NotizenManagerConfigEntry) -> bool:
    client = KeepClient(
        entry.data[CONF_EMAIL], entry.data[CONF_MASTER_TOKEN], entry.data[CONF_DEVICE_ID]
    )
    coordinator = NotizenManagerCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()

    coordinator.mirror = MirrorManager(hass, entry, coordinator)
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    coordinator.mirror.async_start()
    entry.async_on_unload(coordinator.mirror.async_stop)
    await _async_register_card(hass)
    hass.data[DOMAIN]["update"].async_start()
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: NotizenManagerConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: NotizenManagerConfigEntry) -> bool:
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded and not [
        e for e in hass.config_entries.async_loaded_entries(DOMAIN) if e.entry_id != entry.entry_id
    ]:
        hass.data[DOMAIN]["update"].async_stop()
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: NotizenManagerConfigEntry) -> None:
    """Gespeicherten Zustand löschen; mit dem letzten Konto auch die Karten-Ressource."""
    await Store(hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}").async_remove()
    others = [
        e for e in hass.config_entries.async_entries(DOMAIN) if e.entry_id != entry.entry_id
    ]
    if not others:
        await _async_remove_lovelace_resource(hass)


# ---------------------------------------------------------------------------
# Dashboard-Karte
# ---------------------------------------------------------------------------


async def _async_register_card(hass: HomeAssistant) -> None:
    """Karten-Datei und Logo bereitstellen und die Karte als Ressource eintragen."""
    base = os.path.dirname(__file__)
    registered: set[str] = hass.data[DOMAIN].setdefault("static_paths", set())
    paths = []
    if URL_BASE not in registered:
        paths.append(StaticPathConfig(URL_BASE, os.path.join(base, "www"), False))
        registered.add(URL_BASE)
    if URL_BRAND not in registered:
        paths.append(StaticPathConfig(URL_BRAND, os.path.join(base, "brand"), False))
        registered.add(URL_BRAND)
    if paths and getattr(hass, "http", None) is not None:
        await hass.http.async_register_static_paths(paths)
    if not os.path.exists(os.path.join(base, "www", CARD_FILENAME)):
        _LOGGER.warning("Karten-Datei %s nicht gefunden", CARD_FILENAME)
        return
    try:
        await _async_ensure_lovelace_resource(hass)
    except Exception:  # noqa: BLE001 - die Integration läuft auch ohne Ressource
        _LOGGER.exception("Lovelace-Ressource konnte nicht eingetragen werden")


def _lovelace_resources(hass: HomeAssistant):
    lovelace = hass.data.get("lovelace")
    if lovelace is None:
        return None
    resources = getattr(lovelace, "resources", None)
    if resources is None and isinstance(lovelace, dict):
        resources = lovelace.get("resources")
    return resources


async def _async_ensure_lovelace_resource(hass: HomeAssistant) -> None:
    """Karte einmalig als Modul-Ressource eintragen bzw. Versionsparameter anpassen.

    Im YAML-Modus verwaltet der Nutzer die Ressourcen selbst.
    """
    versioned_url = f"{CARD_URL}?v={VERSION}"
    resources = _lovelace_resources(hass)
    if resources is None:
        return
    if getattr(resources, "store", None) is None:
        _LOGGER.info(
            "Lovelace läuft im YAML-Modus. Bitte '%s' manuell als Modul-Ressource eintragen",
            versioned_url,
        )
        return
    if not getattr(resources, "loaded", False):
        await resources.async_load()
        resources.loaded = True
    for item in resources.async_items():
        url = str(item.get("url", ""))
        if url.split("?")[0] != CARD_URL:
            continue
        if url != versioned_url:
            await resources.async_update_item(item["id"], {"url": versioned_url})
        return
    await resources.async_create_item({"res_type": "module", "url": versioned_url})


async def _async_remove_lovelace_resource(hass: HomeAssistant) -> None:
    try:
        resources = _lovelace_resources(hass)
        if resources is None or getattr(resources, "store", None) is None:
            return
        if not getattr(resources, "loaded", False):
            await resources.async_load()
            resources.loaded = True
        for item in list(resources.async_items()):
            if str(item.get("url", "")).split("?")[0] == CARD_URL:
                await resources.async_delete_item(item["id"])
    except Exception:  # noqa: BLE001 - Aufräumen darf das Löschen nie verhindern
        _LOGGER.debug("Lovelace-Ressource konnte nicht entfernt werden", exc_info=True)
