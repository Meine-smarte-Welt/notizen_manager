# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): 3cf4cce72e1434fe43be6cba6185be499017a8183bf2bf54b551cf9c077c5757
"""Hinweis auf neue Versionen: fragt GitHub beim Start und alle 12 Stunden ab."""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
import logging
import re
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from .const import (
    GITHUB_LATEST_RELEASE_API,
    GITHUB_RELEASES_URL,
    GITHUB_TAGS_API,
    UPDATE_CHECK_HOURS,
    VERSION,
)

_LOGGER = logging.getLogger(__name__)

# 1.7.0, v1.7.0, 1.7.0b2, 1.7.0-beta.2, 1.7.0rc1
_VERSION_RE = re.compile(
    r"^v?(\d+)\.(\d+)(?:\.(\d+))?(?:[-.]?(a|alpha|b|beta|rc)[-.]?(\d+)?)?$", re.IGNORECASE
)
_PRE_ORDER = {"a": 0, "alpha": 0, "b": 1, "beta": 1, "rc": 2}


def parse_version(text: Any) -> tuple[int, int, int, int, int] | None:
    """Versionsnummer vergleichbar machen (Vorabversionen < fertige Version)."""
    match = _VERSION_RE.match(str(text or "").strip())
    if not match:
        return None
    major, minor, patch, pre, pre_no = match.groups()
    stage, number = (3, 0) if pre is None else (_PRE_ORDER[pre.lower()], int(pre_no or 0))
    return int(major), int(minor), int(patch or 0), stage, number


def is_newer(latest: Any, installed: Any) -> bool:
    new, old = parse_version(latest), parse_version(installed)
    return new is not None and old is not None and new > old


class UpdateChecker:
    """Gemeinsam für alle Konten; Ergebnis für Karte und Optionen-Dialog."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.latest: str | None = None
        self.release_url: str = GITHUB_RELEASES_URL
        self.checked_at: datetime | None = None
        self.check_failed = False
        self._listeners: list[Callable[[], None]] = []
        self._unsub: CALLBACK_TYPE | None = None

    def as_dict(self) -> dict[str, Any]:
        return {
            "installed": VERSION,
            "latest": self.latest,
            "update_available": bool(self.latest and is_newer(self.latest, VERSION)),
            "release_url": self.release_url,
            "checked_at": self.checked_at.isoformat() if self.checked_at else None,
            "check_failed": self.check_failed,
        }

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.append(listener)

        @callback
        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    @callback
    def async_start(self) -> None:
        if self._unsub is not None:
            return
        self.hass.async_create_background_task(self.async_check(), "notizen_manager_update_check")
        self._unsub = async_track_time_interval(
            self.hass, self._interval, timedelta(hours=UPDATE_CHECK_HOURS)
        )

    @callback
    def async_stop(self) -> None:
        if self._unsub is not None:
            self._unsub()
            self._unsub = None

    async def _interval(self, _now: datetime) -> None:
        await self.async_check()

    async def async_check(self) -> None:
        """releases/latest abfragen, ersatzweise das höchste Versions-Tag."""
        session = async_get_clientsession(self.hass)
        headers = {"Accept": "application/vnd.github+json"}
        latest: str | None = None
        url = GITHUB_RELEASES_URL
        try:
            async with session.get(GITHUB_LATEST_RELEASE_API, headers=headers, timeout=15) as resp:
                if resp.status == 200:
                    payload = await resp.json()
                    tag = str(payload.get("tag_name") or "")
                    if parse_version(tag) and not payload.get("draft") and not payload.get("prerelease"):
                        latest = tag.lstrip("vV")
                        html = str(payload.get("html_url") or "")
                        url = html if html.startswith("https://github.com/") else GITHUB_RELEASES_URL
            if latest is None:
                async with session.get(GITHUB_TAGS_API, headers=headers, timeout=15) as resp:
                    if resp.status != 200:
                        raise ValueError(f"HTTP {resp.status}")
                    tags = [str(t.get("name") or "") for t in await resp.json()]
                    parsed = [(parse_version(t), t) for t in tags if parse_version(t)]
                    if parsed:
                        latest = max(parsed)[1].lstrip("vV")
            self.check_failed = latest is None
        except Exception as err:  # noqa: BLE001 - GitHub nicht erreichbar
            _LOGGER.debug("Versionsprüfung nicht möglich: %s", err)
            self.check_failed = True
        if latest is not None:
            self.latest = latest
            self.release_url = url
        self.checked_at = dt_util.utcnow()
        for listener in list(self._listeners):
            listener()
