# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): a05ba56dff89d48662f879ee3b630d27de46121afe6a49517b5cd4bc57aa0476
"""Einrichtung, Neu-Anmeldung, Neu-Konfigurieren und Optionen."""

from __future__ import annotations

from collections.abc import Mapping
import logging
import secrets
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    SOURCE_REAUTH,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .api import KeepAuthError, KeepClient, KeepConnectionError, KeepList, normalize_token
from .const import (
    CONF_ALLOW_USERS_CHECK,
    CONF_CREATE_LIST,
    CONF_DEVICE_ID,
    CONF_EMAIL,
    CONF_LISTS,
    CONF_MASTER_TOKEN,
    CONF_MIRRORS,
    CONF_NEW_ITEMS_TOP,
    CONF_SCAN_INTERVAL,
    CONF_TOKEN,
    DEFAULT_ALLOW_USERS_CHECK,
    DEFAULT_NEW_ITEMS_TOP,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    URL_FEEDBACK,
    URL_LINKTREE,
    URL_TOKEN_HELP,
    URL_YOUTUBE_SUB,
    VERSION,
)

_LOGGER = logging.getLogger(__name__)

PLACEHOLDERS = {
    "token_help": URL_TOKEN_HELP,
    "youtube": URL_YOUTUBE_SUB,
    "linktree": URL_LINKTREE,
    "feedback": URL_FEEDBACK,
    "embedded_setup": "https://accounts.google.com/EmbeddedSetup",
}

_PASSWORD = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))


def _login(email: str, token: str, device_id: str) -> tuple[str, dict[str, KeepList]]:
    """Im Executor: Token prüfen, anmelden, Listen lesen."""
    master = normalize_token(email, token, device_id)
    client = KeepClient(email, master, device_id)
    client.login(None)
    return master, client.snapshot()


def _list_options(lists: Mapping[str, KeepList]) -> list[SelectOptionDict]:
    return [
        SelectOptionDict(
            value=lst.uid,
            label=(lst.title or "(ohne Titel)") + (" (archiviert)" if lst.archived else ""),
        )
        for lst in sorted(lists.values(), key=lambda x: (x.archived, x.title.casefold()))
        if lst.kind == "list"
    ]


class NotizenManagerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Einrichtung über E-Mail-Adresse und Token."""

    VERSION = 1

    def __init__(self) -> None:
        self._email = ""
        self._master = ""
        self._device_id = ""
        self._lists: dict[str, KeepList] = {}

    async def _async_validate(
        self, email: str, token: str, device_id: str, errors: dict[str, str]
    ) -> bool:
        try:
            self._master, self._lists = await self.hass.async_add_executor_job(
                _login, email, token, device_id
            )
        except KeepAuthError as err:
            errors["base"] = "invalid_format" if str(err) == "unknown_token_format" else "invalid_auth"
        except KeepConnectionError:
            errors["base"] = "cannot_connect"
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Unerwarteter Fehler bei der Anmeldung")
            errors["base"] = "unknown"
        return not errors

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            self._email = user_input[CONF_EMAIL].strip()
            await self.async_set_unique_id(self._email.casefold())
            self._abort_if_unique_id_configured()
            self._device_id = secrets.token_hex(8)
            if await self._async_validate(
                self._email, user_input[CONF_TOKEN], self._device_id, errors
            ):
                return await self.async_step_lists()
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_EMAIL, default=self._email): TextSelector(
                        TextSelectorConfig(type=TextSelectorType.EMAIL)
                    ),
                    vol.Required(CONF_TOKEN): _PASSWORD,
                }
            ),
            errors=errors,
            description_placeholders=PLACEHOLDERS,
        )

    async def async_step_lists(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                title=self._email,
                data={
                    CONF_EMAIL: self._email,
                    CONF_MASTER_TOKEN: self._master,
                    CONF_DEVICE_ID: self._device_id,
                },
                options={
                    CONF_LISTS: user_input.get(CONF_LISTS, []),
                    CONF_SCAN_INTERVAL: DEFAULT_SCAN_INTERVAL,
                    CONF_NEW_ITEMS_TOP: DEFAULT_NEW_ITEMS_TOP,
                    CONF_MIRRORS: {},
                    CONF_ALLOW_USERS_CHECK: DEFAULT_ALLOW_USERS_CHECK,
                },
            )
        default = [
            lst.uid for lst in self._lists.values() if lst.kind == "list" and not lst.archived
        ]
        return self.async_show_form(
            step_id="lists",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_LISTS, default=default): SelectSelector(
                        SelectSelectorConfig(options=_list_options(self._lists), multiple=True)
                    )
                }
            ),
            description_placeholders={
                **PLACEHOLDERS,
                "count": str(sum(1 for lst in self._lists.values() if lst.kind == "list")),
            },
        )

    # --- Neu anmelden (Token abgelaufen) ---------------------------------
    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        return await self._async_token_step("reauth_confirm", user_input)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        return await self._async_token_step("reconfigure", user_input)

    async def _async_token_step(
        self, step_id: str, user_input: dict[str, Any] | None
    ) -> ConfigFlowResult:
        entry = (
            self._get_reauth_entry() if self.source == SOURCE_REAUTH else self._get_reconfigure_entry()
        )
        errors: dict[str, str] = {}
        if user_input is not None:
            email = entry.data[CONF_EMAIL]
            device_id = entry.data[CONF_DEVICE_ID]
            if await self._async_validate(email, user_input[CONF_TOKEN], device_id, errors):
                data = {**entry.data, CONF_MASTER_TOKEN: self._master}
                return self.async_update_reload_and_abort(entry, data=data)
        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema({vol.Required(CONF_TOKEN): _PASSWORD}),
            errors=errors,
            description_placeholders={**PLACEHOLDERS, "email": entry.data[CONF_EMAIL]},
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry) -> OptionsFlow:
        return NotizenManagerOptionsFlow()


class NotizenManagerOptionsFlow(OptionsFlow):
    """Listen, Abfrageintervall, Abhaken für alle, neue Liste, Kopplungen."""

    def __init__(self) -> None:
        self._options: dict[str, Any] = {}

    def _version_placeholders(self) -> dict[str, str]:
        """Version und Update-Hinweis für den Optionen-Dialog (Design-Master 6)."""
        info = (self.hass.data.get(DOMAIN) or {}).get("update")
        state = info.as_dict() if info is not None else {}
        lang = str(self.hass.config.language or "")
        de, nl = lang.startswith("de"), lang.startswith("nl")
        lang = "de" if de else ("nl" if nl else "en")
        latest = state.get("latest")
        texts = {
            "update": {
                "de": "⬆️ Neue Version {v} verfügbar. Aktualisiere über HACS und starte Home Assistant neu. Danach Browser neu laden (Strg+F5).",
                "en": "⬆️ New version {v} available. Update via HACS and restart Home Assistant. Then reload the browser (Ctrl+F5).",
                "nl": "⬆️ Nieuwe versie {v} beschikbaar. Werk bij via HACS en herstart Home Assistant. Herlaad daarna de browser (Ctrl+F5).",
            },
            "failed": {"de": "Prüfung nicht möglich.", "en": "Check not possible.", "nl": "Controle niet mogelijk."},
            "ok": {"de": "Aktuell.", "en": "Up to date.", "nl": "Actueel."},
            "none": {"de": "Noch nicht geprüft.", "en": "Not checked yet.", "nl": "Nog niet gecontroleerd."},
        }
        if state.get("update_available"):
            key = "update"
        elif state.get("check_failed"):
            key = "failed"
        elif latest:
            key = "ok"
        else:
            key = "none"
        text = texts[key][lang].format(v=latest)
        return {"version": VERSION, "update_info": text}

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        coordinator = self.config_entry.runtime_data
        lists: dict[str, KeepList] = coordinator.data or {}
        errors: dict[str, str] = {}
        if user_input is not None:
            self._options = {**self.config_entry.options, **user_input}
            self._options[CONF_SCAN_INTERVAL] = int(user_input[CONF_SCAN_INTERVAL])
            title = (self._options.pop(CONF_CREATE_LIST, "") or "").strip()
            if title:
                try:
                    list_id = await coordinator.async_write(coordinator.client.create_list, title)
                except Exception:  # noqa: BLE001
                    _LOGGER.exception("Liste konnte nicht angelegt werden")
                    errors["base"] = "create_failed"
                else:
                    self._options[CONF_LISTS] = [*self._options.get(CONF_LISTS, []), list_id]
            if not errors:
                return await self.async_step_mirrors()

        current = [i for i in self.config_entry.options.get(CONF_LISTS, []) if i in lists]
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_LISTS, default=current): SelectSelector(
                        SelectSelectorConfig(options=_list_options(lists), multiple=True)
                    ),
                    vol.Required(
                        CONF_SCAN_INTERVAL,
                        default=self.config_entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL),
                    ): NumberSelector(
                        NumberSelectorConfig(
                            min=MIN_SCAN_INTERVAL,
                            max=MAX_SCAN_INTERVAL,
                            step=1,
                            mode=NumberSelectorMode.BOX,
                            unit_of_measurement="min",
                        )
                    ),
                    vol.Required(
                        CONF_NEW_ITEMS_TOP,
                        default=self.config_entry.options.get(CONF_NEW_ITEMS_TOP, DEFAULT_NEW_ITEMS_TOP),
                    ): bool,
                    vol.Required(
                        CONF_ALLOW_USERS_CHECK,
                        default=self.config_entry.options.get(
                            CONF_ALLOW_USERS_CHECK, DEFAULT_ALLOW_USERS_CHECK
                        ),
                    ): bool,
                    vol.Optional(CONF_CREATE_LIST, default=""): str,
                }
            ),
            errors=errors,
            description_placeholders={**PLACEHOLDERS, **self._version_placeholders()},
        )

    async def async_step_mirrors(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Je gewählter Liste optional eine vorhandene HA-Todo-Liste koppeln."""
        coordinator = self.config_entry.runtime_data
        lists: dict[str, KeepList] = coordinator.data or {}
        selected = [i for i in self._options.get(CONF_LISTS, []) if i in lists]
        if not selected:
            self._options[CONF_MIRRORS] = {}
            return self.async_create_entry(data=self._options)

        # Feldname = Titel der Liste (eindeutig gemacht), damit er lesbar ist.
        fields: dict[str, str] = {}
        for list_id in selected:
            name = lists[list_id].title or "(ohne Titel)"
            while name in fields:
                name += " "
            fields[name] = list_id

        if user_input is not None:
            mirrors = {
                fields[name]: entity_id
                for name, entity_id in user_input.items()
                if name in fields and entity_id
            }
            self._options[CONF_MIRRORS] = mirrors
            return self.async_create_entry(data=self._options)

        own = [
            e.entity_id
            for e in er.async_entries_for_config_entry(
                er.async_get(self.hass), self.config_entry.entry_id
            )
        ]
        current = self.config_entry.options.get(CONF_MIRRORS, {})
        schema: dict[Any, Any] = {}
        for name, list_id in fields.items():
            key = (
                vol.Optional(name, description={"suggested_value": current[list_id]})
                if list_id in current
                else vol.Optional(name)
            )
            schema[key] = EntitySelector(EntitySelectorConfig(domain="todo", exclude_entities=own))
        return self.async_show_form(
            step_id="mirrors",
            data_schema=vol.Schema(schema),
            description_placeholders=PLACEHOLDERS,
        )
