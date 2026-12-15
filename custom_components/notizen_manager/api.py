# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): fce8cbcaf2fdcf0673335302026e50e601e39230c4dc093324917eb753f718bc
"""Zugriff auf Google Notizen (Google Keep) über gkeepapi.

Google bietet für private Konten keine offizielle Keep-Schnittstelle an.
gkeepapi spricht die inoffizielle Schnittstelle der Android-App an und
meldet sich mit einem Master-Token an. Alle Funktionen hier blockieren
und laufen deshalb im Executor von Home Assistant.
"""

from __future__ import annotations

from dataclasses import dataclass, field
import logging
from typing import Any

import gkeepapi
from gkeepapi import exception as gkeep_exc
from gkeepapi import node as gkeep_node
import gpsoauth

from .const import KEEP_COLORS, MASTER_TOKEN_PREFIX, OAUTH_TOKEN_PREFIX

_LOGGER = logging.getLogger(__name__)


class KeepAuthError(Exception):
    """Anmeldung abgelehnt (Token ungültig oder abgelaufen)."""


class KeepConnectionError(Exception):
    """Google Notizen nicht erreichbar oder Abgleich fehlgeschlagen."""


@dataclass(slots=True)
class KeepItem:
    """Ein Eintrag einer Liste."""

    uid: str
    text: str
    checked: bool
    sort: int


@dataclass(slots=True)
class KeepList:
    """Eine Notiz oder Liste aus Google Notizen.

    Der Name bleibt aus 1.0.0 (Google Notizen Sync) erhalten; seit dem
    Notizen Manager stehen hier auch Notizen ohne Kontrollkästchen
    (``kind == "note"``, Text in ``text``, keine ``items``).
    """

    uid: str
    title: str
    archived: bool
    items: list[KeepItem] = field(default_factory=list)
    kind: str = "list"
    text: str = ""
    labels: list[str] = field(default_factory=list)  # Label-IDs
    color: str = "DEFAULT"
    pinned: bool = False
    edited: str | None = None  # ISO-Zeitpunkt der letzten Änderung
    trashed: str | None = None  # ISO-Zeitpunkt, seit dem die Notiz im Papierkorb liegt


KeepNote = KeepList


@dataclass(slots=True)
class KeepLabel:
    """Ein Tag (Label) aus Google Notizen."""

    uid: str
    name: str


def exchange_oauth_token(email: str, oauth_token: str, device_id: str) -> str:
    """OAuth-Token (oauth2_4/...) in einen Master-Token tauschen."""
    try:
        response = gpsoauth.exchange_token(email, oauth_token, device_id)
    except Exception as err:  # noqa: BLE001 - Netzwerkfehler aller Art
        raise KeepConnectionError(str(err)) from err
    token = response.get("Token")
    if not token:
        _LOGGER.debug("Token-Umtausch abgelehnt: %s", response.get("Error"))
        raise KeepAuthError(response.get("Error") or "exchange_failed")
    return token


def normalize_token(email: str, token: str, device_id: str) -> str:
    """Eingegebenes Token prüfen und als Master-Token zurückgeben."""
    token = token.strip().strip('"').strip("'")
    if token.startswith(OAUTH_TOKEN_PREFIX):
        return exchange_oauth_token(email, token, device_id)
    if token.startswith(MASTER_TOKEN_PREFIX):
        return token
    raise KeepAuthError("unknown_token_format")


class KeepClient:
    """Dünne, thread-gebundene Hülle um gkeepapi.Keep."""

    def __init__(self, email: str, master_token: str, device_id: str) -> None:
        self._email = email
        self._master_token = master_token
        self._device_id = device_id
        self._keep = gkeepapi.Keep()
        self._logged_in = False

    # --- Anmeldung und Abgleich -----------------------------------------
    def login(self, state: dict | None = None) -> None:
        """Anmelden und (falls vorhanden) gespeicherten Zustand laden."""
        try:
            self._keep.authenticate(
                self._email,
                self._master_token,
                state=state,
                sync=True,
                device_id=self._device_id,
            )
        except gkeep_exc.LoginException as err:
            raise KeepAuthError(str(err)) from err
        except gkeep_exc.KeepException as err:
            if state is not None:
                # Gespeicherter Zustand passt nicht mehr: ohne ihn neu laden.
                _LOGGER.debug("Gespeicherter Zustand verworfen: %s", err)
                self.login(None)
                return
            raise KeepConnectionError(str(err)) from err
        except Exception as err:  # noqa: BLE001
            raise KeepConnectionError(str(err)) from err
        self._logged_in = True

    def sync(self) -> None:
        """Lokale Änderungen hochladen und neue Änderungen holen."""
        if not self._logged_in:
            self.login()
            return
        try:
            self._keep.sync()
        except gkeep_exc.ResyncRequiredException:
            _LOGGER.info("Google Notizen verlangt einen vollständigen Neuabgleich")
            try:
                self._keep.sync(resync=True)
            except Exception as err:  # noqa: BLE001
                raise KeepConnectionError(str(err)) from err
        except gkeep_exc.LoginException as err:
            raise KeepAuthError(str(err)) from err
        except Exception as err:  # noqa: BLE001
            # Häufig: abgelaufener Zugriffstoken. Einmal neu anmelden.
            _LOGGER.debug("Abgleich fehlgeschlagen, melde neu an: %s", err)
            self._logged_in = False
            self.login(None)

    def dump(self) -> dict:
        """Zustand der Bibliothek zum Speichern."""
        return self._keep.dump()

    # --- Lesen ------------------------------------------------------------
    def _notes(self) -> list[gkeep_node.TopLevelNode]:
        return [
            node
            for node in self._keep.all()
            if isinstance(node, (gkeep_node.List, gkeep_node.Note))
            and not node.trashed
            and not node.deleted
        ]

    def _get_node(self, note_id: str) -> gkeep_node.TopLevelNode:
        node = self._keep.get(note_id)
        if not isinstance(node, (gkeep_node.List, gkeep_node.Note)) or node.trashed:
            raise KeepConnectionError(f"Notiz {note_id} nicht gefunden")
        return node

    def _get_list(self, list_id: str) -> gkeep_node.List:
        node = self._keep.get(list_id)
        if not isinstance(node, gkeep_node.List):
            raise KeepConnectionError(f"Liste {list_id} nicht gefunden")
        return node

    def _get_item(self, list_id: str, item_id: str) -> gkeep_node.ListItem:
        for item in self._get_list(list_id).items:
            if item.id == item_id:
                return item
        raise KeepConnectionError(f"Eintrag {item_id} nicht gefunden")

    def _get_label(self, label_id: str) -> gkeep_node.Label:
        label = self._keep.getLabel(label_id)
        if label is None or label.deleted:
            raise KeepConnectionError(f"Tag {label_id} nicht gefunden")
        return label

    def snapshot(self) -> dict[str, KeepList]:
        """Alle Notizen und Listen mit Einträgen (ohne Papierkorb)."""
        return self._convert(self._notes())

    def trash_snapshot(self) -> dict[str, KeepList]:
        """Notizen und Listen im Papierkorb (noch nicht endgültig gelöscht)."""
        return self._convert(
            [
                node
                for node in self._keep.all()
                if isinstance(node, (gkeep_node.List, gkeep_node.Note))
                and node.trashed
                and not node.deleted
            ],
            trash=True,
        )

    @staticmethod
    def _iso(value: Any) -> str | None:
        try:
            return value.isoformat() if value else None
        except Exception:  # noqa: BLE001 - Zeitstempel sind optional
            return None

    def _convert(self, nodes: list, trash: bool = False) -> dict[str, KeepList]:
        result: dict[str, KeepList] = {}
        for node in nodes:
            is_list = isinstance(node, gkeep_node.List)
            edited = self._iso(getattr(node.timestamps, "edited", None))
            color = getattr(node.color, "value", "DEFAULT")
            result[node.id] = KeepList(
                uid=node.id,
                title=node.title or "",
                archived=bool(node.archived),
                items=[
                    KeepItem(uid=i.id, text=i.text, checked=bool(i.checked), sort=int(i.sort))
                    for i in node.items
                ]
                if is_list
                else [],
                kind="list" if is_list else "note",
                text="" if is_list else (node.text or ""),
                labels=[label.id for label in node.labels.all() if not label.deleted],
                color=color if color in KEEP_COLORS else "DEFAULT",
                pinned=bool(node.pinned),
                edited=edited,
                trashed=self._iso(getattr(node.timestamps, "trashed", None)) if trash else None,
            )
        return result

    def labels(self) -> dict[str, KeepLabel]:
        """Alle Tags (Labels) des Kontos."""
        return {
            label.id: KeepLabel(uid=label.id, name=label.name or "")
            for label in self._keep.labels()
            if not label.deleted
        }

    # --- Schreiben (danach sync() aufrufen) -------------------------------
    def add_item(self, list_id: str, text: str, checked: bool, top: bool) -> str:
        placement = (
            gkeep_node.NewListItemPlacementValue.Top
            if top
            else gkeep_node.NewListItemPlacementValue.Bottom
        )
        item = self._get_list(list_id).add(text, checked, placement)
        return item.id

    def update_item(
        self, list_id: str, item_id: str, text: str | None, checked: bool | None
    ) -> None:
        item = self._get_item(list_id, item_id)
        if text is not None and item.text != text:
            item.text = text
        if checked is not None and bool(item.checked) != checked:
            item.checked = checked

    def delete_items(self, list_id: str, item_ids: list[str]) -> None:
        wanted = set(item_ids)
        for item in self._get_list(list_id).items:
            if item.id in wanted:
                item.delete()

    def move_item(self, list_id: str, item_id: str, previous_id: str | None) -> None:
        """Eintrag hinter previous_id schieben (None = ganz nach oben)."""
        keep_list = self._get_list(list_id)
        items = [i for i in keep_list.items if not i.indented]
        moving = next((i for i in items if i.id == item_id), None)
        if moving is None:
            raise KeepConnectionError(f"Eintrag {item_id} nicht gefunden")
        items.remove(moving)
        index = 0
        if previous_id is not None:
            index = next(
                (pos + 1 for pos, i in enumerate(items) if i.id == previous_id), len(items)
            )
        items.insert(index, moving)
        # Oben = größter Sortwert. Abstände wie gkeepapi (SORT_DELTA).
        top = max(int(i.sort) for i in items) + gkeep_node.List.SORT_DELTA
        for pos, item in enumerate(items):
            value = top - pos * gkeep_node.List.SORT_DELTA
            if int(item.sort) != value:
                item.sort = value

    def create_list(self, title: str) -> str:
        return self._keep.createList(title, []).id

    # --- Notizen (seit Notizen Manager) ---------------------------------
    def update_note(self, note_id: str, title: str | None, text: str | None) -> None:
        node = self._get_node(note_id)
        if title is not None and (node.title or "") != title:
            node.title = title
        if text is not None:
            if isinstance(node, gkeep_node.List):
                raise KeepConnectionError("Eine Liste hat keinen Text")
            if (node.text or "") != text:
                node.text = text

    def set_pinned(self, note_id: str, value: bool) -> None:
        node = self._get_node(note_id)
        if bool(node.pinned) != value:
            node.pinned = value

    def set_archived(self, note_id: str, value: bool) -> None:
        node = self._get_node(note_id)
        if bool(node.archived) != value:
            node.archived = value

    def set_color(self, note_id: str, color: str) -> None:
        if color not in KEEP_COLORS:
            raise KeepConnectionError(f"Unbekannte Farbe {color}")
        node = self._get_node(note_id)
        if getattr(node.color, "value", None) != color:
            node.color = gkeep_node.ColorValue(color)

    def set_labels(self, note_id: str, label_ids: list[str]) -> None:
        """Tags einer Notiz genau auf ``label_ids`` setzen."""
        node = self._get_node(note_id)
        wanted = {lid: self._get_label(lid) for lid in label_ids}
        current = {label.id: label for label in node.labels.all()}
        for lid, label in current.items():
            if lid not in wanted:
                node.labels.remove(label)
        for lid, label in wanted.items():
            if lid not in current:
                node.labels.add(label)

    def create_note(
        self, kind: str, title: str, text: str, label_ids: list[str] | None = None
    ) -> str:
        if kind == "list":
            node = self._keep.createList(title, [])
        else:
            node = self._keep.createNote(title, text)
        for lid in label_ids or []:
            node.labels.add(self._get_label(lid))
        return node.id

    def trash_note(self, note_id: str) -> None:
        self._get_node(note_id).trash()

    def _get_trashed(self, note_id: str) -> gkeep_node.TopLevelNode:
        node = self._keep.get(note_id)
        if (
            not isinstance(node, (gkeep_node.List, gkeep_node.Note))
            or not node.trashed
            or node.deleted
        ):
            raise KeepConnectionError(f"Notiz {note_id} nicht im Papierkorb")
        return node

    def restore_note(self, note_id: str) -> None:
        """Aus dem Papierkorb zurückholen."""
        self._get_trashed(note_id).untrash()

    def delete_note(self, note_id: str) -> None:
        """Endgültig löschen (nur aus dem Papierkorb heraus)."""
        self._get_trashed(note_id).delete()

    def create_label(self, name: str) -> str:
        if self._keep.findLabel(name) is not None:
            raise KeepConnectionError("Tag existiert bereits")
        return self._keep.createLabel(name).id

    def rename_label(self, label_id: str, name: str) -> None:
        other = self._keep.findLabel(name)
        if other is not None and other.id != label_id:
            raise KeepConnectionError("Tag existiert bereits")
        label = self._get_label(label_id)
        if label.name != name:
            label.name = name

    def delete_label(self, label_id: str) -> None:
        self._get_label(label_id)
        self._keep.deleteLabel(label_id)

    @staticmethod
    def as_dict(lists: dict[str, KeepList]) -> dict[str, Any]:
        """Für Diagnose (ohne Texte)."""
        return {
            "lists": sum(1 for lst in lists.values() if lst.kind == "list"),
            "notes": sum(1 for lst in lists.values() if lst.kind == "note"),
            "items": sum(len(lst.items) for lst in lists.values()),
        }
