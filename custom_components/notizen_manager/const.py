# SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): 6ae179019eaee5236f9ba9642aef46e0d9f1c63ef9bae472b0caa4532f1c309c
"""Konstanten der Integration notizen_manager (Notizen Manager)."""

from typing import Final

from homeassistant.const import Platform

DOMAIN: Final = "notizen_manager"
NAME: Final = "Notizen Manager"
MANUFACTURER: Final = "Google"
VERSION: Final = "1.1.0"
GITHUB_REPO: Final = "Meine-smarte-Welt/notizen_manager"
GITHUB_URL: Final = f"https://github.com/{GITHUB_REPO}"
GITHUB_RELEASES_URL: Final = f"{GITHUB_URL}/releases"
GITHUB_LATEST_RELEASE_API: Final = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
GITHUB_TAGS_API: Final = f"https://api.github.com/repos/{GITHUB_REPO}/tags?per_page=30"
UPDATE_CHECK_HOURS: Final = 12

PLATFORMS: Final = [Platform.TODO, Platform.SENSOR]

# --- Karte -----------------------------------------------------------------
CARD_FILENAME: Final = "notizen-manager-card.js"
URL_BASE: Final = f"/{DOMAIN}_files"
CARD_URL: Final = f"{URL_BASE}/{CARD_FILENAME}"
URL_BRAND: Final = f"/{DOMAIN}_brand"

# --- Konfiguration (Config Entry) ---------------------------------------
CONF_EMAIL: Final = "email"
CONF_TOKEN: Final = "token"  # Eingabe: Master-Token (aas_et/...) oder OAuth-Token (oauth2_4/...)
CONF_MASTER_TOKEN: Final = "master_token"  # gespeichert wird immer der Master-Token
CONF_DEVICE_ID: Final = "device_id"

# --- Optionen (Options Flow) --------------------------------------------
CONF_LISTS: Final = "lists"  # IDs der Listen, die als Todo-Liste erscheinen
CONF_SCAN_INTERVAL: Final = "scan_interval"  # Minuten
CONF_NEW_ITEMS_TOP: Final = "new_items_top"
CONF_MIRRORS: Final = "mirrors"  # Kopplung {keep_list_id: todo.xyz}
CONF_CREATE_LIST: Final = "create_list"  # einmalig: neue Liste anlegen
CONF_ALLOW_USERS_CHECK: Final = "allow_users_check"  # Nicht-Admins dürfen in der Karte abhaken

DEFAULT_SCAN_INTERVAL: Final = 5
MIN_SCAN_INTERVAL: Final = 1
MAX_SCAN_INTERVAL: Final = 60
DEFAULT_NEW_ITEMS_TOP: Final = False
DEFAULT_ALLOW_USERS_CHECK: Final = False

# Präfixe der Google-Token
MASTER_TOKEN_PREFIX: Final = "aas_et/"
OAUTH_TOKEN_PREFIX: Final = "oauth2_4/"

# Speicher (Zustand der Bibliothek und Abgleich-Schnappschüsse)
STORAGE_VERSION: Final = 1
STORAGE_SAVE_DELAY: Final = 30

# Ereignisse
EVENT_ITEM_ADDED: Final = f"{DOMAIN}_item_added"
EVENT_ITEM_COMPLETED: Final = f"{DOMAIN}_item_completed"
EVENT_LOG_SIZE: Final = 30  # Einträge im Protokoll der Karte (seit Start)

# Services
SERVICE_SYNC_NOW: Final = "sync_now"
SERVICE_CREATE_LIST: Final = "create_list"
ATTR_ENTRY_ID: Final = "entry_id"
ATTR_TITLE: Final = "title"

# Farben aus Google Notizen (Werte von gkeepapi.node.ColorValue)
KEEP_COLORS: Final = (
    "DEFAULT", "RED", "ORANGE", "YELLOW", "GREEN", "TEAL",
    "BLUE", "CERULEAN", "PURPLE", "PINK", "BROWN", "GRAY",
)

# Grenzen für Eingaben aus der Karte
MAX_TITLE_LEN: Final = 1000
MAX_TEXT_LEN: Final = 20000
MAX_ITEM_LEN: Final = 1000
MAX_LABEL_LEN: Final = 100

# Links (Einrichtungs- und Optionsdialog, README)
URL_YOUTUBE_SUB: Final = "https://www.youtube.com/@meinesmartewelt?sub_confirmation=1"
URL_LINKTREE: Final = "https://meinesmartewelt.de/linktree"
URL_FEEDBACK: Final = "https://feedback.meinesmartewelt.de/"
URL_TOKEN_HELP: Final = f"{GITHUB_URL}#token-erzeugen"

# Experimentelle Funktionen (gleiche Schlüssel wie EXPERIMENTAL in der Karte
# und in EXPERIMENTELL.md). Geprüft: Anmeldung mit OAuth-Token und Abgleich
# der Listen (15.12.2026), Abhaken für Nicht-Administratoren und Hinweis auf
# neue Version (Rückmeldung „funktioniert“ zu 1.0.0).
EXPERIMENTAL_FEATURES: Final = {
    "move_items": "Einträge in Home Assistant verschieben (Reihenfolge in Google Notizen)",
    "mirror": "Kopplung mit einer vorhandenen Home-Assistant-Todo-Liste",
    "create_list": "Neue Liste anlegen (Optionen und Aktion)",
    "events": "Ereignisse bei neuen und erledigten Einträgen",
    "card": "Eigene Karte (Notizen, Listen, Tags, Einstellungen)",
    "item_check": "Listeneinträge in der Karte abhaken",
    "item_edit": "Listeneinträge in der Karte hinzufügen, ändern und löschen",
    "note_edit": "Titel und Text in der Karte bearbeiten",
    "note_create": "Notiz oder Liste in der Karte anlegen",
    "note_style": "Farbe, Anheften und Archivieren in der Karte",
    "note_trash": "Notiz in den Papierkorb verschieben",
    "labels": "Tags (Labels) aus Google Notizen übernehmen und filtern",
    "label_assign": "Tags in der Karte zuweisen und entfernen",
    "label_manage": "Tags anlegen, umbenennen und löschen",
    "trash": "Kategorie Papierkorb: ansehen und wiederherstellen",
    "note_delete": "Notiz im Papierkorb endgültig löschen",
}
