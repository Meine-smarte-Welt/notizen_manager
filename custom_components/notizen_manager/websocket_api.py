# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): d59d54c525eff95d66bf99098228c7d2931dd41253fa1b310f056277b2e3bcd8
"""WebSocket-Schnittstelle für die Karte.

* ``notizen_manager/subscribe``    Stand + laufende Aktualisierungen (alle Benutzer, lesend)
* ``notizen_manager/action``       Änderungen (nur Administratoren; Abhaken optional für alle)
* ``notizen_manager/check_update`` Versionsprüfung sofort (nur Administratoren)
* ``notizen_manager/info``         Version und Konten für den Karten-Editor

Feldnamen bewusst ohne ``id`` (kollidiert mit der Nachrichten-ID von Home Assistant).
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import entity_registry as er

from .const import (
    CONF_ALLOW_USERS_CHECK,
    CONF_EMAIL,
    CONF_LISTS,
    CONF_MIRRORS,
    CONF_NEW_ITEMS_TOP,
    DOMAIN,
    EXPERIMENTAL_FEATURES,
    KEEP_COLORS,
    MAX_ITEM_LEN,
    MAX_LABEL_LEN,
    MAX_TEXT_LEN,
    MAX_TITLE_LEN,
    VERSION,
)

ACTIONS = (
    "item_check",
    "item_add",
    "item_update",
    "item_delete",
    "note_update",
    "note_pin",
    "note_archive",
    "note_color",
    "note_labels",
    "note_create",
    "note_trash",
    "note_restore",
    "note_delete",
    "label_create",
    "label_rename",
    "label_delete",
    "sync_now",
)
# Diese Aktion dürfen mit der Option "allow_users_check" auch Nicht-Administratoren.
USER_ACTIONS = ("item_check",)


@callback
def async_register(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_action)
    websocket_api.async_register_command(hass, ws_check_update)
    websocket_api.async_register_command(hass, ws_info)


def _entry(hass: HomeAssistant, entry_id: str | None):
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    for entry in entries:
        if entry_id in (None, "", entry.entry_id):
            return entry
    return None


def build_payload(hass: HomeAssistant, entry, user) -> dict[str, Any]:
    """Alles, was die Karte zum Zeichnen braucht."""
    coordinator = entry.runtime_data
    data = coordinator.data or {}
    selected = list(entry.options.get(CONF_LISTS, []))
    registry = er.async_get(hass)
    todo_entities = {
        list_id: registry.async_get_entity_id("todo", DOMAIN, f"{entry.entry_id}_{list_id}")
        for list_id in selected
    }
    is_admin = bool(user and user.is_admin)
    update = hass.data.get(DOMAIN, {}).get("update")
    return {
        "version": VERSION,
        "entry_id": entry.entry_id,
        "account": entry.data.get(CONF_EMAIL, entry.title),
        "entries": [
            {"entry_id": e.entry_id, "title": e.title}
            for e in hass.config_entries.async_loaded_entries(DOMAIN)
        ],
        "can_write": is_admin,
        "can_check": is_admin or bool(entry.options.get(CONF_ALLOW_USERS_CHECK, False)),
        "last_sync": coordinator.last_sync.isoformat() if coordinator.last_sync else None,
        "last_update_success": coordinator.last_update_success,
        "last_error": coordinator.last_error,
        "scan_interval": entry.options.get("scan_interval"),
        "new_items_top": bool(entry.options.get(CONF_NEW_ITEMS_TOP, False)),
        "mirrors": len(entry.options.get(CONF_MIRRORS, {})),
        "experimental": list(EXPERIMENTAL_FEATURES),
        "update": update.as_dict() if update is not None else None,
        "labels": [
            {"label": lab.uid, "name": lab.name}
            for lab in sorted(coordinator.labels.values(), key=lambda x: x.name.casefold())
        ],
        "notes": [
            {
                "note": note.uid,
                "kind": note.kind,
                "title": note.title,
                "text": note.text,
                "items": [
                    {"item": i.uid, "text": i.text, "checked": i.checked} for i in note.items
                ],
                "labels": [lid for lid in note.labels if lid in coordinator.labels],
                "color": note.color,
                "pinned": note.pinned,
                "archived": note.archived,
                "edited": note.edited,
                "todo_entity": todo_entities.get(note.uid),
            }
            for note in data.values()
        ],
        "trash": [
            {
                "note": note.uid,
                "kind": note.kind,
                "title": note.title,
                "text": note.text,
                "items": [
                    {"item": i.uid, "text": i.text, "checked": i.checked} for i in note.items
                ],
                "labels": [lid for lid in note.labels if lid in coordinator.labels],
                "color": note.color,
                "trashed": note.trashed,
            }
            for note in coordinator.trash.values()
        ],
        "events": list(coordinator.events),
    }


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/subscribe", vol.Optional("entry_id"): str}
)
@websocket_api.async_response
async def ws_subscribe(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    entry = _entry(hass, msg.get("entry_id"))
    if entry is None:
        connection.send_error(msg["id"], "not_found", "Kein Notizen-Manager-Konto eingerichtet")
        return
    coordinator = entry.runtime_data
    user = connection.user

    @callback
    def forward() -> None:
        connection.send_message(
            websocket_api.event_message(msg["id"], build_payload(hass, entry, user))
        )

    unsubs = [coordinator.async_add_listener(forward)]
    update = hass.data.get(DOMAIN, {}).get("update")
    if update is not None:
        unsubs.append(update.async_add_listener(forward))

    @callback
    def unsubscribe() -> None:
        for unsub in unsubs:
            unsub()

    connection.subscriptions[msg["id"]] = unsubscribe
    connection.send_result(msg["id"])
    forward()


def _text(value: Any, limit: int) -> str:
    text = str(value if value is not None else "")
    if len(text) > limit:
        raise vol.Invalid("Text zu lang")
    return text


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/action",
        vol.Optional("entry_id"): str,
        vol.Required("action"): vol.In(ACTIONS),
        vol.Optional("note"): vol.All(str, vol.Length(max=200)),
        vol.Optional("item"): vol.All(str, vol.Length(max=200)),
        vol.Optional("label"): vol.All(str, vol.Length(max=200)),
        vol.Optional("title"): vol.All(str, vol.Length(max=MAX_TITLE_LEN)),
        vol.Optional("text"): vol.All(str, vol.Length(max=MAX_TEXT_LEN)),
        vol.Optional("checked"): bool,
        vol.Optional("value"): bool,
        vol.Optional("color"): vol.In(KEEP_COLORS),
        vol.Optional("kind"): vol.In(("note", "list")),
        vol.Optional("labels"): vol.All([vol.All(str, vol.Length(max=200))], vol.Length(max=100)),
    }
)
@websocket_api.async_response
async def ws_action(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    entry = _entry(hass, msg.get("entry_id"))
    if entry is None:
        connection.send_error(msg["id"], "not_found", "Kein Notizen-Manager-Konto eingerichtet")
        return
    action = msg["action"]
    user = connection.user
    allowed = user.is_admin or (
        action in USER_ACTIONS and entry.options.get(CONF_ALLOW_USERS_CHECK, False)
    )
    if not allowed:
        raise Unauthorized()
    try:
        result = await _run(entry, action, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "failed", str(err))
        return
    connection.send_result(msg["id"], {"ok": True, "result": result})


def _need(msg: dict[str, Any], *keys: str) -> None:
    for key in keys:
        if key not in msg:
            raise vol.Invalid(f"{key} fehlt")


async def _run(entry, action: str, msg: dict[str, Any]) -> Any:
    coordinator = entry.runtime_data
    client = coordinator.client
    write = coordinator.async_write
    note = msg.get("note")
    top = bool(entry.options.get(CONF_NEW_ITEMS_TOP, False))
    title = (coordinator.data or {}).get(note).title if note in (coordinator.data or {}) else ""

    if action == "sync_now":
        await coordinator.async_refresh()
        if coordinator.mirror is not None:
            await coordinator.mirror.async_sync_all()
        return None
    if action == "item_check":
        _need(msg, "note", "item", "checked")
        await write(client.update_item, note, msg["item"], None, msg["checked"])
        coordinator.log_event("card_check" if msg["checked"] else "card_uncheck", list=title)
        return None
    if action == "item_add":
        _need(msg, "note", "text")
        text = _text(msg["text"], MAX_ITEM_LEN).strip()
        if not text:
            raise vol.Invalid("Text fehlt")
        return await write(client.add_item, note, text, False, top)
    if action == "item_update":
        _need(msg, "note", "item", "text")
        text = _text(msg["text"], MAX_ITEM_LEN).strip()
        if not text:
            raise vol.Invalid("Text fehlt")
        await write(client.update_item, note, msg["item"], text, None)
        return None
    if action == "item_delete":
        _need(msg, "note", "item")
        await write(client.delete_items, note, [msg["item"]])
        return None
    if action == "note_update":
        _need(msg, "note")
        await write(client.update_note, note, msg.get("title"), msg.get("text"))
        coordinator.log_event("card_note_update", list=msg.get("title", title))
        return None
    if action == "note_pin":
        _need(msg, "note", "value")
        await write(client.set_pinned, note, msg["value"])
        return None
    if action == "note_archive":
        _need(msg, "note", "value")
        await write(client.set_archived, note, msg["value"])
        return None
    if action == "note_color":
        _need(msg, "note", "color")
        await write(client.set_color, note, msg["color"])
        return None
    if action == "note_labels":
        _need(msg, "note", "labels")
        await write(client.set_labels, note, list(dict.fromkeys(msg["labels"])))
        return None
    if action == "note_create":
        kind = msg.get("kind", "note")
        new_id = await write(
            client.create_note,
            kind,
            msg.get("title", "").strip(),
            msg.get("text", "") if kind == "note" else "",
            list(dict.fromkeys(msg.get("labels", []))),
        )
        coordinator.log_event("card_note_create", list=msg.get("title", ""))
        return new_id
    if action == "note_trash":
        _need(msg, "note")
        await write(client.trash_note, note)
        coordinator.log_event("card_note_trash", list=title)
        return None
    if action == "note_restore":
        _need(msg, "note")
        name = coordinator.trash[note].title if note in coordinator.trash else ""
        await write(client.restore_note, note)
        coordinator.log_event("card_note_restore", list=name)
        return None
    if action == "note_delete":
        _need(msg, "note")
        name = coordinator.trash[note].title if note in coordinator.trash else ""
        await write(client.delete_note, note)
        coordinator.log_event("card_note_delete", list=name)
        return None
    if action in ("label_create", "label_rename"):
        _need(msg, "text")
        name = _text(msg["text"], MAX_LABEL_LEN).strip()
        if not name:
            raise vol.Invalid("Name fehlt")
        if action == "label_create":
            return await write(client.create_label, name)
        _need(msg, "label")
        await write(client.rename_label, msg["label"], name)
        return None
    if action == "label_delete":
        _need(msg, "label")
        await write(client.delete_label, msg["label"])
        return None
    raise vol.Invalid("Unbekannte Aktion")


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/check_update"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_check_update(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    update = hass.data.get(DOMAIN, {}).get("update")
    if update is not None:
        await update.async_check()
    connection.send_result(msg["id"], update.as_dict() if update is not None else None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/info"})
@callback
def ws_info(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    update = hass.data.get(DOMAIN, {}).get("update")
    connection.send_result(
        msg["id"],
        {
            "version": VERSION,
            "update": update.as_dict() if update is not None else None,
            "entries": [
                {"entry_id": e.entry_id, "title": e.title}
                for e in hass.config_entries.async_loaded_entries(DOMAIN)
            ],
        },
    )
