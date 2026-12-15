// SHA256 (Inhalt ab Zeile 2, d.h. dieser Datei ohne diese erste Zeile): a7475cc2e313e2cd4a472d1e760bd9a760f4b33308fabd49bee7f8400839e839
/**
 * Notizen Manager – Dashboard-Karte
 * Teil der Integration notizen_manager (Meine smarte Welt).
 *
 * - Light DOM mit Präfix "nm-" (wie FRITZ!Box Netzwerk): <ha-icon> löst im
 *   Shadow DOM unzuverlässig auf; alle Klassen tragen das Präfix.
 * - Gerüst (Kopf, Reiter, Werkzeugleiste mit Suchfeld) wird einmal gebaut,
 *   bei neuen Daten wird nur der Inhalt ersetzt. Fokus, Cursor, Eingaben
 *   (data-fk) und Akkordeon-Zustand (data-k) bleiben erhalten.
 * - Alle Texte werden maskiert, Farben laufen über eine Allowlist.
 * - Schreiben nur, wenn die Integration es erlaubt (Administratoren; Abhaken
 *   optional für alle). Riskantes (Löschen) mit Zwei-Klick-Bestätigung.
 */
import { mswMarke, mswEinstellungen } from "./msw-rueckmeldung.js?v=1.1.0";

const CARD_VERSION = "1.1.0";
const DOMAIN = "notizen_manager";
const PROJEKT = "notizen_manager";
const BRAND_ICON = `/${DOMAIN}_brand/icon.png`;
const RELEASES_URL = "https://github.com/Meine-smarte-Welt/notizen_manager/releases";
const FEEDBACK_KEY = "notizen_manager_feedback";

const TAB_ORDER = ["notes", "lists", "labels", "trash", "settings"];
const TAB_META = {
  notes: { icon: "mdi:note-text-outline", label: "tab_notes" },
  lists: { icon: "mdi:format-list-checks", label: "tab_lists" },
  labels: { icon: "mdi:tag-multiple-outline", label: "tab_labels" },
  trash: { icon: "mdi:delete-outline", label: "tab_trash" },
  settings: { icon: "mdi:cog", label: "tab_settings" },
};
const CATEGORY_ICON_COLOR_KEYS = Object.fromEntries(TAB_ORDER.map((k) => [k, `color_icon_${k}`]));

/* Farben aus Google Notizen (feste Werte, nur als Streifen/Punkt genutzt). */
const KEEP_COLORS = {
  DEFAULT: "", RED: "#f28b82", ORANGE: "#fbbc04", YELLOW: "#fff475", GREEN: "#ccff90",
  TEAL: "#a7ffeb", BLUE: "#cbf0f8", CERULEAN: "#aecbfa", PURPLE: "#d7aefb", PINK: "#fdcfe8",
  BROWN: "#e6c9a8", GRAY: "#e8eaed",
};

const CONFIG_DEFAULTS = {
  entry_id: "",
  title: "Notizen Manager",
  show_title: true,
  show_icon: true,
  show_notes: true,
  show_lists: true,
  show_labels: true,
  show_trash: true,
  show_settings: true,
  default_tab: "notes",
  max_rows: 0,
  zoom: 100,
  show_stats: true,
  show_search: true,
  show_filter_bar: true,
  show_preview: true,
  show_checked: true,
  show_archived: false,
  default_sort: "edited",
  read_only: false,
};

const COLOR_CONFIG_KEYS = {
  tab_active: { cssVar: "--nm-color-tab-active", fallback: "var(--primary-color, #03a9f4)" },
  success: { cssVar: "--nm-color-success", fallback: "var(--success-color, #43a047)" },
  warning: { cssVar: "--nm-color-warning", fallback: "var(--warning-color, #ff9800)" },
  error: { cssVar: "--nm-color-error", fallback: "var(--error-color, #db4437)" },
  info: { cssVar: "--nm-color-info", fallback: "var(--info-color, #039be5)" },
  row_icon: { cssVar: "--nm-color-row-icon", fallback: "var(--secondary-text-color, #727272)" },
  live_banner: { cssVar: "--nm-color-live-banner", fallback: "var(--state-icon-active-color, #03a9f4)" },
};
const SAFE_COLOR_RE = /^[a-zA-Z0-9#(),.%\-\s]+$/;
function sanitizeColor(v) {
  const t = String(v || "").trim();
  return t && SAFE_COLOR_RE.test(t) ? t : "";
}

/* Registry der experimentellen Funktionen (gleiche Schlüssel wie EXPERIMENTAL_FEATURES in const.py). */
const G = {
  card: { de: "Karte", en: "Card", nl: "Kaart" },
  lists: { de: "Listen und Einträge", en: "Lists and items", nl: "Lijsten en items" },
  notes: { de: "Notizen", en: "Notes", nl: "Notities" },
  labels: { de: "Tags", en: "Tags", nl: "Labels" },
  background: { de: "Integration und Hintergrund", en: "Integration and background", nl: "Integratie en achtergrond" },
};
const EXPERIMENTAL = [
  { key: "card", since: "1.0.0", gruppe: G.card, label: { de: "Eigene Karte (Notizen, Listen, Tags, Einstellungen)", en: "Own card (notes, lists, tags, settings)", nl: "Eigen kaart (notities, lijsten, labels, instellingen)" } },
  { key: "item_check", since: "1.0.0", gruppe: G.lists, label: { de: "Listeneinträge in der Karte abhaken", en: "Check list items in the card", nl: "Lijstitems in de kaart afvinken" } },
  { key: "item_edit", since: "1.0.0", gruppe: G.lists, label: { de: "Einträge hinzufügen, ändern und löschen", en: "Add, edit and delete items", nl: "Items toevoegen, wijzigen en verwijderen" } },
  { key: "note_edit", since: "1.0.0", gruppe: G.notes, label: { de: "Titel und Text bearbeiten", en: "Edit title and text", nl: "Titel en tekst bewerken" } },
  { key: "note_create", since: "1.0.0", gruppe: G.notes, label: { de: "Notiz oder Liste anlegen", en: "Create note or list", nl: "Notitie of lijst aanmaken" } },
  { key: "note_style", since: "1.0.0", gruppe: G.notes, label: { de: "Farbe, Anheften und Archivieren", en: "Color, pin and archive", nl: "Kleur, vastmaken en archiveren" } },
  { key: "note_trash", since: "1.0.0", gruppe: G.notes, label: { de: "In den Papierkorb verschieben", en: "Move to trash", nl: "Naar prullenbak verplaatsen" } },
  { key: "trash", since: "1.1.0", gruppe: G.notes, label: { de: "Kategorie Papierkorb: ansehen und wiederherstellen", en: "Trash category: view and restore", nl: "Categorie prullenbak: bekijken en terugzetten" } },
  { key: "note_delete", since: "1.1.0", gruppe: G.notes, label: { de: "Im Papierkorb endgültig löschen", en: "Delete forever from trash", nl: "Definitief verwijderen uit prullenbak" } },
  { key: "labels", since: "1.0.0", gruppe: G.labels, label: { de: "Tags aus Google Notizen übernehmen und filtern", en: "Import and filter Google Keep tags", nl: "Labels uit Google Keep overnemen en filteren" } },
  { key: "label_assign", since: "1.0.0", gruppe: G.labels, label: { de: "Tags zuweisen und entfernen", en: "Assign and remove tags", nl: "Labels toewijzen en verwijderen" } },
  { key: "label_manage", since: "1.0.0", gruppe: G.labels, label: { de: "Tags anlegen, umbenennen und löschen", en: "Create, rename and delete tags", nl: "Labels aanmaken, hernoemen en verwijderen" } },
  { key: "move_items", since: "1.0.0", gruppe: G.background, label: { de: "Einträge in Home Assistant verschieben", en: "Move items in Home Assistant", nl: "Items verplaatsen in Home Assistant" } },
  { key: "mirror", since: "1.0.0", gruppe: G.background, label: { de: "Kopplung mit vorhandener Todo-Liste (Optionen)", en: "Link with existing to-do list (options)", nl: "Koppeling met bestaande takenlijst (opties)" } },
  { key: "create_list", since: "1.0.0", gruppe: G.background, label: { de: "Neue Liste anlegen (Optionen und Aktion)", en: "Create list (options and action)", nl: "Nieuwe lijst aanmaken (opties en actie)" } },
  { key: "events", since: "1.0.0", gruppe: G.background, label: { de: "Ereignisse bei neuen und erledigten Einträgen", en: "Events for new and completed items", nl: "Gebeurtenissen bij nieuwe en afgevinkte items" } },
];

/* ------------------------------------------------------------------ */
/* Texte                                                               */
/* ------------------------------------------------------------------ */
const I18N = {
  de: {
    tab_trash: "Papierkorb", trash_tab_hint: "Gelöschte Notizen und Listen. Google Notizen leert den Papierkorb nach 7 Tagen von selbst.",
    trash_empty: "Der Papierkorb ist leer.", restore: "Wiederherstellen", restored: "Wiederhergestellt.", delete_forever: "Endgültig löschen",
    delete_forever_confirm: "Wirklich endgültig löschen?", deleted: "Endgültig gelöscht.", trashed_at: "Im Papierkorb seit {t}",
    ev_card_note_restore: "Wiederhergestellt: {list}", ev_card_note_delete: "Endgültig gelöscht: {list}",
    tab_notes: "Notizen", tab_lists: "Listen", tab_labels: "Tags", tab_settings: "Einstellungen",
    stat_notes: "Notizen", stat_lists: "Listen", stat_open: "Offen", stat_pinned: "Angeheftet", stat_archived: "Archiviert",
    search: "Suchen …", sort_edited: "Zuletzt geändert", sort_title: "Titel A–Z", sort_open: "Meiste offene Einträge",
    all_labels: "Alle Tags", no_label: "Ohne Tag", new: "Neu", new_note: "Neue Notiz", new_list: "Neue Liste",
    empty: "Nichts gefunden.", loading: "Lade Daten …", no_entry: "Kein Konto des Notizen Managers gefunden. Richte die Integration unter Einstellungen → Geräte & Dienste ein.",
    open_n: "{n} offen", done_n: "{n} erledigt", show_done: "{n} erledigte anzeigen", hide_done: "Erledigte ausblenden",
    add_item: "Eintrag hinzufügen …", add: "Hinzufügen", check_hint: "Eintrag antippen zum Abhaken.",
    read_only_hint: "Nur lesen: Ändern dürfen Administratoren.", untitled: "(ohne Titel)",
    sec_content: "Inhalt", sec_items: "Einträge", sec_labels: "Tags", sec_style: "Darstellung", sec_info: "Informationen", sec_remove: "Entfernen",
    title: "Titel", text: "Text", save: "Speichern", saved: "Gespeichert.", create: "Anlegen", created: "Angelegt.",
    kind: "Art", kind_note: "Notiz", kind_list: "Liste", edited: "Zuletzt geändert", todo_entity: "Todo-Entität",
    open_keep: "In Google Notizen öffnen", color: "Farbe", pin: "Anheften", unpin: "Lösen", archive: "Archivieren", unarchive: "Zurückholen",
    pinned: "Angeheftet", archived: "Archiviert",
    trash: "In den Papierkorb", trash_confirm: "Wirklich in den Papierkorb?", trash_hint: "In Google Notizen bleibt die Notiz 7 Tage im Papierkorb.", trashed: "In den Papierkorb verschoben.",
    delete: "Löschen", delete_confirm: "Wirklich löschen?", close: "Schließen", cancel: "Abbrechen",
    no_labels: "Noch keine Tags vorhanden.", labels_hint: "Tags (Labels) aus Google Notizen. Antippen zeigt die Notizen mit diesem Tag.",
    new_label: "Neuer Tag …", rename: "Umbenennen", label_count: "{n} Notizen/Listen", label_delete_hint: "Der Tag wird überall entfernt, die Notizen bleiben.",
    filter_active: "Filter: {name}", filter_clear: "Filter aufheben",
    sec_version: "App-Version", sec_status: "Verbindung", sec_options: "Optionen", sec_maintenance: "Wartung", sec_events: "Ereignisse",
    v_integration: "Integration", v_card: "Karte", v_latest: "Neueste Version", v_checked: "Zuletzt geprüft", v_check: "Jetzt prüfen", v_release: "Release ansehen",
    v_update: "Neue Version {v} verfügbar. Aktualisiere über HACS und starte Home Assistant neu. Danach Browser neu laden (Strg+F5).",
    v_mismatch: "Karte {c} und Integration {i} passen nicht zusammen. Browser neu laden (Strg+F5).",
    v_failed: "Prüfung nicht möglich", v_current: "Aktuell", v_unknown: "Noch nicht geprüft",
    account: "Konto", last_sync: "Letzter Abgleich", interval: "Abfrage alle", minutes: "{n} min", status: "Status", ok: "Verbunden", error: "Fehler",
    todo_lists: "Listen als Todo-Liste", mirrors: "Kopplungen", users_check: "Abhaken für alle", yes: "ja", no: "nein",
    options_hint: "Listen, Abfrageintervall, Kopplungen und „Abhaken für alle“ stellst du in der Integration unter „Konfigurieren“ ein.",
    open_options: "Integration öffnen", sync_now: "Jetzt abgleichen", synced: "Abgeglichen.",
    no_events: "Seit dem Start keine Ereignisse.",
    ev_item_added: "Neu in „{list}“: {item}", ev_item_completed: "Erledigt in „{list}“: {item}", ev_sync_failed: "Abgleich fehlgeschlagen: {error}",
    ev_write_failed: "Senden fehlgeschlagen: {error}", ev_card_check: "In der Karte abgehakt („{list}“)", ev_card_uncheck: "In der Karte zurückgesetzt („{list}“)",
    ev_card_note_update: "In der Karte geändert: {list}", ev_card_note_create: "In der Karte angelegt: {list}", ev_card_note_trash: "In den Papierkorb: {list}",
    err_banner: "Google Notizen nicht erreichbar: {error}", failed: "Fehlgeschlagen: {error}", more_rows: "… und {n} weitere",
    exp_hint: "Diese Funktion ist noch nicht bestätigt. Funktioniert sie bei dir? Dann gib uns Rückmeldung.",
  },
  en: {
    tab_trash: "Trash", trash_tab_hint: "Deleted notes and lists. Google Keep empties the trash automatically after 7 days.",
    trash_empty: "The trash is empty.", restore: "Restore", restored: "Restored.", delete_forever: "Delete forever",
    delete_forever_confirm: "Really delete forever?", deleted: "Deleted forever.", trashed_at: "In trash since {t}",
    ev_card_note_restore: "Restored: {list}", ev_card_note_delete: "Deleted forever: {list}",
    tab_notes: "Notes", tab_lists: "Lists", tab_labels: "Tags", tab_settings: "Settings",
    stat_notes: "Notes", stat_lists: "Lists", stat_open: "Open", stat_pinned: "Pinned", stat_archived: "Archived",
    search: "Search …", sort_edited: "Last edited", sort_title: "Title A–Z", sort_open: "Most open items",
    all_labels: "All tags", no_label: "No tag", new: "New", new_note: "New note", new_list: "New list",
    empty: "Nothing found.", loading: "Loading data …", no_entry: "No Notizen Manager account found. Set up the integration under Settings → Devices & services.",
    open_n: "{n} open", done_n: "{n} done", show_done: "Show {n} completed", hide_done: "Hide completed",
    add_item: "Add item …", add: "Add", check_hint: "Tap an item to check it.",
    read_only_hint: "Read only: only administrators can make changes.", untitled: "(untitled)",
    sec_content: "Content", sec_items: "Items", sec_labels: "Tags", sec_style: "Appearance", sec_info: "Information", sec_remove: "Remove",
    title: "Title", text: "Text", save: "Save", saved: "Saved.", create: "Create", created: "Created.",
    kind: "Type", kind_note: "Note", kind_list: "List", edited: "Last edited", todo_entity: "To-do entity",
    open_keep: "Open in Google Keep", color: "Color", pin: "Pin", unpin: "Unpin", archive: "Archive", unarchive: "Unarchive",
    pinned: "Pinned", archived: "Archived",
    trash: "Move to trash", trash_confirm: "Really move to trash?", trash_hint: "Google Keep keeps the note in the trash for 7 days.", trashed: "Moved to trash.",
    delete: "Delete", delete_confirm: "Really delete?", close: "Close", cancel: "Cancel",
    no_labels: "No tags yet.", labels_hint: "Tags (labels) from Google Keep. Tap to show the notes with this tag.",
    new_label: "New tag …", rename: "Rename", label_count: "{n} notes/lists", label_delete_hint: "The tag is removed everywhere, the notes stay.",
    filter_active: "Filter: {name}", filter_clear: "Clear filter",
    sec_version: "App version", sec_status: "Connection", sec_options: "Options", sec_maintenance: "Maintenance", sec_events: "Events",
    v_integration: "Integration", v_card: "Card", v_latest: "Latest version", v_checked: "Last checked", v_check: "Check now", v_release: "View release",
    v_update: "New version {v} available. Update via HACS and restart Home Assistant. Then reload the browser (Ctrl+F5).",
    v_mismatch: "Card {c} and integration {i} do not match. Reload the browser (Ctrl+F5).",
    v_failed: "Check not possible", v_current: "Up to date", v_unknown: "Not checked yet",
    account: "Account", last_sync: "Last sync", interval: "Poll every", minutes: "{n} min", status: "Status", ok: "Connected", error: "Error",
    todo_lists: "Lists as to-do list", mirrors: "Links", users_check: "Checking for everyone", yes: "yes", no: "no",
    options_hint: "Lists, poll interval, links and “checking for everyone” are set in the integration under “Configure”.",
    open_options: "Open integration", sync_now: "Sync now", synced: "Synced.",
    no_events: "No events since start.",
    ev_item_added: "New in “{list}”: {item}", ev_item_completed: "Completed in “{list}”: {item}", ev_sync_failed: "Sync failed: {error}",
    ev_write_failed: "Sending failed: {error}", ev_card_check: "Checked in the card (“{list}”)", ev_card_uncheck: "Unchecked in the card (“{list}”)",
    ev_card_note_update: "Changed in the card: {list}", ev_card_note_create: "Created in the card: {list}", ev_card_note_trash: "Moved to trash: {list}",
    err_banner: "Google Keep not reachable: {error}", failed: "Failed: {error}", more_rows: "… and {n} more",
    exp_hint: "This feature is not confirmed yet. Does it work for you? Please give feedback.",
  },
  nl: {
    tab_trash: "Prullenbak", trash_tab_hint: "Verwijderde notities en lijsten. Google Keep leegt de prullenbak na 7 dagen automatisch.",
    trash_empty: "De prullenbak is leeg.", restore: "Terugzetten", restored: "Teruggezet.", delete_forever: "Definitief verwijderen",
    delete_forever_confirm: "Echt definitief verwijderen?", deleted: "Definitief verwijderd.", trashed_at: "In prullenbak sinds {t}",
    ev_card_note_restore: "Teruggezet: {list}", ev_card_note_delete: "Definitief verwijderd: {list}",
    tab_notes: "Notities", tab_lists: "Lijsten", tab_labels: "Labels", tab_settings: "Instellingen",
    stat_notes: "Notities", stat_lists: "Lijsten", stat_open: "Open", stat_pinned: "Vastgemaakt", stat_archived: "Gearchiveerd",
    search: "Zoeken …", sort_edited: "Laatst gewijzigd", sort_title: "Titel A–Z", sort_open: "Meeste open items",
    all_labels: "Alle labels", no_label: "Zonder label", new: "Nieuw", new_note: "Nieuwe notitie", new_list: "Nieuwe lijst",
    empty: "Niets gevonden.", loading: "Gegevens laden …", no_entry: "Geen Notizen Manager-account gevonden. Stel de integratie in via Instellingen → Apparaten & diensten.",
    open_n: "{n} open", done_n: "{n} afgevinkt", show_done: "{n} afgevinkte tonen", hide_done: "Afgevinkte verbergen",
    add_item: "Item toevoegen …", add: "Toevoegen", check_hint: "Tik op een item om het af te vinken.",
    read_only_hint: "Alleen lezen: alleen beheerders kunnen wijzigen.", untitled: "(zonder titel)",
    sec_content: "Inhoud", sec_items: "Items", sec_labels: "Labels", sec_style: "Weergave", sec_info: "Informatie", sec_remove: "Verwijderen",
    title: "Titel", text: "Tekst", save: "Opslaan", saved: "Opgeslagen.", create: "Aanmaken", created: "Aangemaakt.",
    kind: "Soort", kind_note: "Notitie", kind_list: "Lijst", edited: "Laatst gewijzigd", todo_entity: "Taken-entiteit",
    open_keep: "Openen in Google Keep", color: "Kleur", pin: "Vastmaken", unpin: "Losmaken", archive: "Archiveren", unarchive: "Terughalen",
    pinned: "Vastgemaakt", archived: "Gearchiveerd",
    trash: "Naar prullenbak", trash_confirm: "Echt naar de prullenbak?", trash_hint: "Google Keep bewaart de notitie 7 dagen in de prullenbak.", trashed: "Naar de prullenbak verplaatst.",
    delete: "Verwijderen", delete_confirm: "Echt verwijderen?", close: "Sluiten", cancel: "Annuleren",
    no_labels: "Nog geen labels.", labels_hint: "Labels uit Google Keep. Tik om de notities met dit label te tonen.",
    new_label: "Nieuw label …", rename: "Hernoemen", label_count: "{n} notities/lijsten", label_delete_hint: "Het label wordt overal verwijderd, de notities blijven.",
    filter_active: "Filter: {name}", filter_clear: "Filter wissen",
    sec_version: "App-versie", sec_status: "Verbinding", sec_options: "Opties", sec_maintenance: "Onderhoud", sec_events: "Gebeurtenissen",
    v_integration: "Integratie", v_card: "Kaart", v_latest: "Nieuwste versie", v_checked: "Laatst gecontroleerd", v_check: "Nu controleren", v_release: "Release bekijken",
    v_update: "Nieuwe versie {v} beschikbaar. Werk bij via HACS en herstart Home Assistant. Herlaad daarna de browser (Ctrl+F5).",
    v_mismatch: "Kaart {c} en integratie {i} komen niet overeen. Herlaad de browser (Ctrl+F5).",
    v_failed: "Controle niet mogelijk", v_current: "Actueel", v_unknown: "Nog niet gecontroleerd",
    account: "Account", last_sync: "Laatste synchronisatie", interval: "Opvragen elke", minutes: "{n} min", status: "Status", ok: "Verbonden", error: "Fout",
    todo_lists: "Lijsten als takenlijst", mirrors: "Koppelingen", users_check: "Afvinken voor iedereen", yes: "ja", no: "nee",
    options_hint: "Lijsten, interval, koppelingen en “afvinken voor iedereen” stel je in bij de integratie onder “Configureren”.",
    open_options: "Integratie openen", sync_now: "Nu synchroniseren", synced: "Gesynchroniseerd.",
    no_events: "Geen gebeurtenissen sinds de start.",
    ev_item_added: "Nieuw in “{list}”: {item}", ev_item_completed: "Afgevinkt in “{list}”: {item}", ev_sync_failed: "Synchronisatie mislukt: {error}",
    ev_write_failed: "Verzenden mislukt: {error}", ev_card_check: "Afgevinkt in de kaart (“{list}”)", ev_card_uncheck: "Teruggezet in de kaart (“{list}”)",
    ev_card_note_update: "Gewijzigd in de kaart: {list}", ev_card_note_create: "Aangemaakt in de kaart: {list}", ev_card_note_trash: "Naar prullenbak: {list}",
    err_banner: "Google Keep niet bereikbaar: {error}", failed: "Mislukt: {error}", more_rows: "… en nog {n}",
    exp_hint: "Deze functie is nog niet bevestigd. Werkt ze bij jou? Geef dan feedback.",
  },
};

/** Sprach-Tag nicht blind kürzen: Schriftvarianten (sr-Latn, zh-Hant) bleiben erhalten. */
function langTag(hass, override) {
  const raw = String(override || hass?.locale?.language || hass?.language || "en");
  if (I18N[raw]) return raw;
  const parts = raw.split("-");
  if (parts.length > 1 && /^[A-Z][a-z]{3}$/.test(parts[1]) && I18N[`${parts[0]}-${parts[1]}`]) return `${parts[0]}-${parts[1]}`;
  return I18N[parts[0]] ? parts[0] : "en";
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/* ------------------------------------------------------------------ */
/* Karte                                                               */
/* ------------------------------------------------------------------ */
class NotizenManagerCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("notizen-manager-card-editor");
  }

  static getStubConfig() {
    return { title: "Notizen Manager" };
  }

  constructor() {
    super();
    this._config = { ...CONFIG_DEFAULTS };
    this._data = null;
    this._error = "";
    this._tab = "";
    this._search = "";
    this._sort = "";
    this._labelFilter = "";
    this._statFilter = "";
    this._acc = {};
    this._drafts = {};
    this._popup = null;
    this._popupSig = "";
    this._confirm = "";
    this._showDone = new Set();
    this._badges = new Map();
    this._given = new Set();
    this._busy = false;
    this._escHandler = (e) => {
      if (e.key === "Escape" && this._popup && !e.defaultPrevented && !document.querySelector("dialog[open]")) this._closePopup();
    };
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Ungültige Konfiguration");
    const old = this._config.entry_id;
    this._config = { ...CONFIG_DEFAULTS, ...config };
    // Alte Schalter aus anderen Karten dürfen keinen Fehler auslösen (Teil 0.5).
    delete this._config.show_experimental;
    delete this._config.experimental_enabled;
    this._sort = this._config.default_sort;
    this._tab = "";
    if (this._root) this._build();
    if (old !== this._config.entry_id && this._unsub) this._resubscribe();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._root) this._build();
    if (first || !this._unsub) this._subscribe();
    if (first) this._loadGiven();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  connectedCallback() {
    document.addEventListener("keydown", this._escHandler);
    if (this._hass && !this._unsub) this._subscribe();
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._escHandler);
    this._unsubscribe();
  }

  /* -- Daten -------------------------------------------------------- */

  async _subscribe() {
    if (!this._hass?.connection || this._subscribing) return;
    this._subscribing = true;
    try {
      const msg = { type: `${DOMAIN}/subscribe` };
      if (this._config.entry_id) msg.entry_id = this._config.entry_id;
      this._unsub = await this._hass.connection.subscribeMessage((payload) => {
        this._data = payload;
        this._error = "";
        this._render();
      }, msg);
    } catch (err) {
      this._error = err?.code === "not_found" || err?.code === "unknown_command" ? this._t("no_entry") : err?.message || String(err);
      this._render();
    } finally {
      this._subscribing = false;
    }
  }

  _unsubscribe() {
    if (this._unsub) {
      try {
        this._unsub();
      } catch (_e) {
        /* Verbindung schon weg */
      }
    }
    this._unsub = null;
  }

  _resubscribe() {
    this._unsubscribe();
    this._data = null;
    this._subscribe();
  }

  async _loadGiven() {
    try {
      const res = await this._hass.callWS({ type: "frontend/get_user_data", key: FEEDBACK_KEY });
      const value = res?.value || {};
      this._given = new Set(Object.keys(value).filter((k) => k.endsWith(`@${CARD_VERSION}`)).map((k) => k.split("@")[0]));
      this._render();
    } catch (_e) {
      /* ältere Home-Assistant-Version: ohne Merker */
    }
  }

  async _markGiven(key) {
    this._given.add(key);
    this._badges.clear();
    this._render();
    try {
      const res = await this._hass.callWS({ type: "frontend/get_user_data", key: FEEDBACK_KEY });
      const value = { ...(res?.value || {}), [`${key}@${CARD_VERSION}`]: true };
      await this._hass.callWS({ type: "frontend/set_user_data", key: FEEDBACK_KEY, value });
    } catch (_e) {
      /* nur für diese Sitzung gemerkt */
    }
  }

  async _action(action, params = {}, okText = "") {
    if (!this._data) return null;
    this._busy = true;
    try {
      const res = await this._hass.callWS({ type: `${DOMAIN}/action`, entry_id: this._data.entry_id, action, ...params });
      if (okText) this._toast(okText);
      return res?.result ?? null;
    } catch (err) {
      this._toast(this._t("failed", { error: err?.message || err?.code || String(err) }), true);
      this._render();
      return undefined;
    } finally {
      this._busy = false;
    }
  }

  /* -- Hilfen ------------------------------------------------------- */

  _t(key, vars = {}) {
    const lang = langTag(this._hass);
    let text = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key] ?? key;
    for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v));
    return text;
  }

  _canWrite() {
    return !!this._data?.can_write && !this._config.read_only;
  }

  _canCheck() {
    return !!this._data?.can_check && !this._config.read_only;
  }

  _tabs() {
    const tabs = TAB_ORDER.filter((k) => this._config[`show_${k}`] !== false);
    return tabs.length ? tabs : [TAB_ORDER[0]];
  }

  _fmtTime(iso) {
    if (!iso) return "–";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "–";
    return d.toLocaleString(langTag(this._hass), { dateStyle: "short", timeStyle: "short" });
  }

  _labelName(id) {
    return this._data?.labels?.find((l) => l.label === id)?.name || "";
  }

  _note(id) {
    return this._data?.notes?.find((n) => n.note === id) || null;
  }

  _exp(key, place) {
    if (!this._data?.experimental?.includes(key) || this._given.has(key)) return "";
    return `<span class="nm-exp" data-exp="${esc(key)}" data-pl="${esc(place)}"></span>`;
  }

  _expHint(key, place) {
    const badge = this._exp(key, place);
    return badge ? `<div class="nm-exp-line">${badge}<span>${esc(this._t("exp_hint"))}</span></div>` : "";
  }

  /** Platzhalter durch die (wiederverwendeten) Rückmelde-Badges ersetzen. */
  _fillBadges(scope) {
    scope.querySelectorAll(".nm-exp[data-exp]").forEach((el) => {
      const id = `${el.dataset.exp}@${el.dataset.pl}`;
      let badge = this._badges.get(id);
      if (!badge) {
        badge = mswMarke({ art: "experimentell", projekt: PROJEKT, version: CARD_VERSION, funktion: el.dataset.exp, hass: this._hass, gesendet: (k) => this._markGiven(k) });
        this._badges.set(id, badge);
      }
      el.replaceChildren(badge);
    });
  }

  _acco(key, icon, title, body, { open = false, meta = "", variant = "" } = {}) {
    const isOpen = key in this._acc ? this._acc[key] : open;
    return `<details class="nm-acc ${variant}" data-k="${esc(key)}" ${isOpen ? "open" : ""}>
      <summary class="nm-acc-sum"><ha-icon icon="${icon}"></ha-icon><span class="nm-grow">${esc(title)}</span>${meta ? `<span class="nm-meta">${meta}</span>` : ""}</summary>
      <div class="nm-acc-body">${body}</div></details>`;
  }

  _line(label, value) {
    return `<div class="nm-line"><span>${esc(label)}</span><b>${value}</b></div>`;
  }

  _draft(fk, fallback) {
    return fk in this._drafts ? this._drafts[fk] : fallback;
  }

  _toast(text, error = false) {
    if (!this._root) return;
    const el = this._root.querySelector(".nm-toast");
    el.textContent = text;
    el.classList.toggle("nm-toast-err", error);
    el.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 5000);
  }

  _colorVars() {
    const vars = [];
    for (const [key, meta] of Object.entries(COLOR_CONFIG_KEYS)) {
      vars.push(`${meta.cssVar}: ${sanitizeColor(this._config[`color_${key}`]) || meta.fallback};`);
    }
    for (const [tab, key] of Object.entries(CATEGORY_ICON_COLOR_KEYS)) {
      const own = sanitizeColor(this._config.color_row_icon) || sanitizeColor(this._config[key]);
      vars.push(`--nm-icon-${tab}: ${own || "var(--nm-color-row-icon)"};`);
    }
    const zoom = Number(this._config.zoom) || 100;
    if (zoom !== 100) vars.push(`zoom: ${Math.min(200, Math.max(50, zoom)) / 100};`);
    return vars.join("");
  }

  /* -- Gerüst ------------------------------------------------------- */

  _build() {
    this.innerHTML = "";
    this._badges.clear();
    const card = document.createElement("ha-card");
    card.className = "nm-card";
    card.innerHTML = `
      <style>${STYLES}</style>
      <div class="nm-root">
        <div class="nm-head"></div>
        <div class="nm-banner" hidden></div>
        <div class="nm-tabs" role="tablist"></div>
        <div class="nm-stats"></div>
        <div class="nm-toolbar">
          <label class="nm-search"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" data-fk="search" placeholder=""></label>
          <select class="nm-sort" aria-label="Sort"></select>
          <span class="nm-newwrap"></span>
        </div>
        <div class="nm-filters"></div>
        <div class="nm-content"></div>
        <div class="nm-popup-host"></div>
        <div class="nm-toast" role="status" hidden></div>
      </div>`;
    this.appendChild(card);
    this._root = card.querySelector(".nm-root");
    this._root.style.cssText = this._colorVars();

    const search = this._root.querySelector(".nm-search input");
    search.value = this._search;
    search.addEventListener("input", () => {
      this._search = search.value;
      this._renderContent();
    });
    const sort = this._root.querySelector(".nm-sort");
    sort.addEventListener("change", () => {
      this._sort = sort.value;
      this._renderContent();
    });
    this._root.addEventListener("click", (e) => this._onClick(e));
    this._root.addEventListener("change", (e) => this._onChange(e));
    this._root.addEventListener("input", (e) => {
      const fk = e.target?.dataset?.fk;
      if (fk && fk !== "search") {
        this._drafts[fk] = e.target.value;
        if (fk.startsWith("p:")) this._updatePopupSave();
      }
    });
    this._root.addEventListener("keydown", (e) => this._onKey(e));
    this._root.addEventListener(
      "toggle",
      (e) => {
        const d = e.target;
        if (d?.dataset?.k) this._acc[d.dataset.k] = d.open; // kein Neuzeichnen hier (Endlosschleife)
      },
      true
    );
    this._render();
  }

  /* -- Zeichnen ----------------------------------------------------- */

  _render() {
    if (!this._root) return;
    const tabs = this._tabs();
    if (!tabs.includes(this._tab)) this._tab = tabs.includes(this._config.default_tab) ? this._config.default_tab : tabs[0];
    this._renderHead();
    this._renderBanner();
    this._renderTabs(tabs);
    this._renderStats();
    this._renderToolbar();
    this._renderFilters();
    this._renderContent();
    this._renderPopup();
  }

  _renderHead() {
    const head = this._root.querySelector(".nm-head");
    const c = this._config;
    if (!c.show_title || (!c.title && !c.show_icon)) {
      head.hidden = true;
      return;
    }
    head.hidden = false;
    const upd = this._data?.update;
    const mismatch = this._data && this._data.version !== CARD_VERSION;
    const sig = JSON.stringify([c.title, c.show_icon, upd?.update_available, upd?.latest, mismatch, [...this._given]]);
    if (head.dataset.sig === sig) return;
    head.dataset.sig = sig;
    head.innerHTML = `
      ${c.show_icon ? `<img class="nm-logo" src="${BRAND_ICON}" alt="" onerror="this.style.display='none'">` : ""}
      <span class="nm-title">${esc(c.title)}</span>
      <span class="nm-ver">${esc(CARD_VERSION)}</span>
      ${upd?.update_available || mismatch ? `<button type="button" class="nm-pill nm-warn" data-act="goto-settings" title="${esc(upd?.update_available ? this._t("v_update", { v: upd.latest }) : this._t("v_mismatch", { c: CARD_VERSION, i: this._data.version }))}">↑ ${esc(upd?.latest || this._data.version)}</button>` : ""}
      ${this._exp("card", "head")}`;
    this._fillBadges(head);
  }

  _renderBanner() {
    const el = this._root.querySelector(".nm-banner");
    let text = "";
    if (this._error) text = this._error;
    else if (this._data && (this._data.last_error || this._data.last_update_success === false)) {
      text = this._t("err_banner", { error: this._data.last_error === "auth" ? "Login" : this._data.last_error || "?" });
    }
    el.hidden = !text;
    el.textContent = text;
  }

  _renderTabs(tabs) {
    const bar = this._root.querySelector(".nm-tabs");
    if (tabs.length < 2) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const upd = this._data?.update?.update_available || (this._data && this._data.version !== CARD_VERSION);
    const counts = this._counts();
    const html = tabs
      .map((k) => {
        const m = TAB_META[k];
        let badge = "";
        if (k === "lists" && counts.open) badge = `<span class="nm-count">${counts.open}</span>`;
        if (k === "trash" && this._data?.trash?.length) badge = `<span class="nm-count nm-muted-count">${this._data.trash.length}</span>`;
        if (k === "settings" && upd) badge = `<span class="nm-count nm-warnbg">↑</span>`;
        return `<button type="button" class="nm-tab" role="tab" data-act="tab" data-tab="${k}" aria-selected="${k === this._tab}" title="${esc(this._t(m.label))}">
          <ha-icon icon="${m.icon}" style="color:var(--nm-icon-${k})"></ha-icon><span>${esc(this._t(m.label))}</span>${badge}</button>`;
      })
      .join("");
    if (bar.dataset.html !== html) {
      bar.innerHTML = html;
      bar.dataset.html = html;
    }
  }

  _visibleNotes() {
    const all = this._data?.notes || [];
    return all.filter((n) => this._statFilter === "archived" || this._config.show_archived || !n.archived);
  }

  _counts() {
    const notes = this._data?.notes || [];
    const live = notes.filter((n) => !n.archived);
    return {
      notes: live.filter((n) => n.kind === "note").length,
      lists: live.filter((n) => n.kind === "list").length,
      open: live.filter((n) => n.kind === "list").reduce((s, n) => s + n.items.filter((i) => !i.checked).length, 0),
      pinned: live.filter((n) => n.pinned).length,
      archived: notes.filter((n) => n.archived).length,
    };
  }

  _renderStats() {
    const el = this._root.querySelector(".nm-stats");
    if (!this._config.show_stats || !this._data || this._tab === "settings" || this._tab === "trash") {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const c = this._counts();
    const chip = (key, icon, label, n, cls = "") =>
      `<button type="button" class="nm-chip ${cls}" data-act="stat" data-stat="${key}" aria-pressed="${this._statFilter === key}"><ha-icon icon="${icon}"></ha-icon>${esc(label)} <b>${n}</b></button>`;
    el.innerHTML =
      chip("notes", "mdi:note-text-outline", this._t("stat_notes"), c.notes) +
      chip("lists", "mdi:format-list-checks", this._t("stat_lists"), c.lists) +
      chip("open", "mdi:checkbox-blank-outline", this._t("stat_open"), c.open, c.open ? "nm-c-warn" : "") +
      chip("pinned", "mdi:pin-outline", this._t("stat_pinned"), c.pinned) +
      chip("archived", "mdi:archive-outline", this._t("stat_archived"), c.archived);
  }

  _renderToolbar() {
    const bar = this._root.querySelector(".nm-toolbar");
    const show = (this._tab === "notes" || this._tab === "lists") && !!this._data;
    bar.hidden = !show;
    if (!show) return;
    const search = bar.querySelector(".nm-search");
    search.hidden = !this._config.show_search;
    search.querySelector("input").placeholder = this._t("search");
    const sort = bar.querySelector(".nm-sort");
    const opts = ["edited", "title", ...(this._tab === "lists" ? ["open"] : [])];
    if (!opts.includes(this._sort)) this._sort = "edited";
    const html = opts.map((o) => `<option value="${o}" ${o === this._sort ? "selected" : ""}>${esc(this._t(`sort_${o}`))}</option>`).join("");
    if (sort.dataset.html !== html) {
      sort.innerHTML = html;
      sort.dataset.html = html;
    }
    const wrap = bar.querySelector(".nm-newwrap");
    const kind = this._tab === "lists" ? "list" : "note";
    const newHtml = this._canWrite()
      ? `<button type="button" class="nm-btn nm-primary" data-act="new" data-kind="${kind}"><ha-icon icon="mdi:plus"></ha-icon>${esc(this._t(kind === "list" ? "new_list" : "new_note"))}</button>${this._exp("note_create", "toolbar-" + kind)}`
      : "";
    if (wrap.dataset.html !== newHtml + [...this._given]) {
      wrap.innerHTML = newHtml;
      wrap.dataset.html = newHtml + [...this._given];
      this._fillBadges(wrap);
    }
  }

  _renderFilters() {
    const el = this._root.querySelector(".nm-filters");
    const labels = this._data?.labels || [];
    const show = this._config.show_filter_bar && (this._tab === "notes" || this._tab === "lists") && labels.length > 0;
    el.hidden = !show;
    if (!show) return;
    const chip = (id, name) =>
      `<button type="button" class="nm-chip nm-small" data-act="labelfilter" data-label="${esc(id)}" aria-pressed="${this._labelFilter === id}">${id && id !== "__none" ? '<ha-icon icon="mdi:tag-outline"></ha-icon>' : ""}${esc(name)}</button>`;
    el.innerHTML =
      chip("", this._t("all_labels")) + labels.map((l) => chip(l.label, l.name)).join("") + chip("__none", this._t("no_label")) + this._exp("labels", "filter");
    this._fillBadges(el);
  }

  _filtered(kind) {
    const q = this._search.trim().toLowerCase();
    let list = this._visibleNotes().filter((n) => n.kind === kind);
    if (this._statFilter === "pinned") list = list.filter((n) => n.pinned);
    if (this._statFilter === "archived") list = list.filter((n) => n.archived);
    if (this._statFilter === "open") list = list.filter((n) => n.items.some((i) => !i.checked));
    if (this._labelFilter === "__none") list = list.filter((n) => !n.labels.length);
    else if (this._labelFilter) list = list.filter((n) => n.labels.includes(this._labelFilter));
    if (q) {
      list = list.filter((n) =>
        [n.title, n.text, ...n.items.map((i) => i.text), ...n.labels.map((l) => this._labelName(l))].some((t) => String(t || "").toLowerCase().includes(q))
      );
    }
    const open = (n) => n.items.filter((i) => !i.checked).length;
    const sorters = {
      edited: (a, b) => String(b.edited || "").localeCompare(String(a.edited || "")),
      title: (a, b) => (a.title || "").localeCompare(b.title || "", langTag(this._hass), { sensitivity: "base" }),
      open: (a, b) => open(b) - open(a),
    };
    list.sort((a, b) => (b.pinned - a.pinned) || (sorters[this._sort] || sorters.edited)(a, b));
    return list;
  }

  _labelPills(note) {
    return note.labels.map((l) => `<span class="nm-pill">${esc(this._labelName(l))}</span>`).join("");
  }

  _stripe(note) {
    const c = KEEP_COLORS[note.color] || "";
    return c ? `style="--nm-keep:${c}"` : "";
  }

  _limit(list) {
    const max = Number(this._config.max_rows) || 0;
    if (!max || list.length <= max) return { rows: list, more: 0 };
    return { rows: list.slice(0, max), more: list.length - max };
  }

  _renderContent() {
    const el = this._root.querySelector(".nm-content");
    // Fokus und Cursor merken (data-fk)
    const active = this.querySelector(":focus");
    const fk = active?.dataset?.fk;
    const sel = fk && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
    let html = "";
    if (!this._data) html = `<div class="nm-empty">${esc(this._error || this._t("loading"))}</div>`;
    else if (this._tab === "notes") html = this._htmlNotes();
    else if (this._tab === "lists") html = this._htmlLists();
    else if (this._tab === "labels") html = this._htmlLabels();
    else if (this._tab === "trash") html = this._htmlTrash();
    else html = this._htmlSettings();
    el.innerHTML = html;
    this._fillBadges(el);
    if (this._tab === "settings" && this._data) {
      const host = el.querySelector(".nm-msw");
      if (host) {
        if (!this._mswEl || this._mswGiven !== [...this._given].join()) {
          this._mswEl = mswEinstellungen({ projekt: PROJEKT, version: CARD_VERSION, hass: this._hass, funktionen: EXPERIMENTAL.filter((f) => this._data.experimental.includes(f.key)), gegeben: this._given });
          this._mswGiven = [...this._given].join();
        }
        host.replaceChildren(this._mswEl);
      }
    }
    if (fk && fk !== "search") {
      const again = this.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
      if (again && again !== document.activeElement) {
        again.focus();
        if (sel && again.setSelectionRange) {
          try {
            again.setSelectionRange(sel[0], sel[1]);
          } catch (_e) {
            /* nicht jedes Feld kennt eine Auswahl */
          }
        }
      }
    }
  }

  _filterNote() {
    if (!this._labelFilter) return "";
    const name = this._labelFilter === "__none" ? this._t("no_label") : this._labelName(this._labelFilter);
    return `<div class="nm-filternote">${esc(this._t("filter_active", { name }))} <button type="button" class="nm-link" data-act="labelfilter" data-label="">${esc(this._t("filter_clear"))}</button></div>`;
  }

  _htmlNotes() {
    const { rows, more } = this._limit(this._filtered("note"));
    if (!rows.length) return this._filterNote() + `<div class="nm-empty">${esc(this._t("empty"))}</div>`;
    return (
      this._filterNote() +
      `<div class="nm-rows">${rows
        .map(
          (n) => `<button type="button" class="nm-row" data-act="open" data-note="${esc(n.note)}" ${this._stripe(n)}>
        <span class="nm-ricon"><ha-icon icon="mdi:note-text-outline" style="color:var(--nm-icon-notes)"></ha-icon></span>
        <span class="nm-rmain"><span class="nm-rtitle">${esc(n.title || this._t("untitled"))}${n.pinned ? ' <ha-icon class="nm-pin" icon="mdi:pin"></ha-icon>' : ""}${n.archived ? ' <ha-icon class="nm-pin" icon="mdi:archive-outline"></ha-icon>' : ""}</span>
        ${this._config.show_preview && n.text ? `<span class="nm-rsub">${esc(n.text.slice(0, 160))}</span>` : ""}
        <span class="nm-rpills">${this._labelPills(n)}</span></span></button>`
        )
        .join("")}</div>` +
      (more ? `<div class="nm-more">${esc(this._t("more_rows", { n: more }))}</div>` : "")
    );
  }

  _htmlLists() {
    const { rows, more } = this._limit(this._filtered("list"));
    const canCheck = this._canCheck();
    const hint = canCheck
      ? `<div class="nm-hint"><ha-icon icon="mdi:gesture-tap"></ha-icon><span>${esc(this._t("check_hint"))}</span>${this._exp("item_check", "lists")}</div>`
      : `<div class="nm-hint"><ha-icon icon="mdi:lock-outline"></ha-icon><span>${esc(this._t("read_only_hint"))}</span></div>`;
    if (!rows.length) return this._filterNote() + hint + `<div class="nm-empty">${esc(this._t("empty"))}</div>`;
    const showChecked = this._config.show_checked;
    return (
      this._filterNote() +
      hint +
      rows
        .map((n) => {
          const open = n.items.filter((i) => !i.checked);
          const done = n.items.filter((i) => i.checked);
          const expanded = this._showDone.has(n.note);
          const item = (i) => `<label class="nm-item ${i.checked ? "nm-done" : ""}">
            <input type="checkbox" data-act="check" data-note="${esc(n.note)}" data-item="${esc(i.item)}" ${i.checked ? "checked" : ""} ${canCheck ? "" : "disabled"}>
            <span>${esc(i.text)}</span></label>`;
          return `<section class="nm-list" ${this._stripe(n)}>
            <button type="button" class="nm-list-head" data-act="open" data-note="${esc(n.note)}">
              <ha-icon icon="mdi:format-list-checks" style="color:var(--nm-icon-lists)"></ha-icon>
              <span class="nm-rtitle nm-grow">${esc(n.title || this._t("untitled"))}${n.pinned ? ' <ha-icon class="nm-pin" icon="mdi:pin"></ha-icon>' : ""}</span>
              <span class="nm-rpills">${this._labelPills(n)}</span>
              <span class="nm-pill ${open.length ? "nm-pill-warn" : "nm-pill-ok"}">${esc(this._t("open_n", { n: open.length }))}</span>
            </button>
            <div class="nm-items">${open.map(item).join("")}</div>
            ${done.length && showChecked ? `<button type="button" class="nm-link nm-donebtn" data-act="toggle-done" data-note="${esc(n.note)}">${esc(expanded ? this._t("hide_done") : this._t("show_done", { n: done.length }))}</button>` : ""}
            ${expanded && showChecked ? `<div class="nm-items">${done.map(item).join("")}</div>` : ""}
            ${this._canWrite() ? `<div class="nm-addrow"><input type="text" data-fk="add:${esc(n.note)}" data-addnote="${esc(n.note)}" placeholder="${esc(this._t("add_item"))}" value="${esc(this._draft(`add:${n.note}`, ""))}" maxlength="1000"><button type="button" class="nm-btn nm-icon" data-act="add-item" data-note="${esc(n.note)}" title="${esc(this._t("add"))}" aria-label="${esc(this._t("add"))}"><ha-icon icon="mdi:plus"></ha-icon></button></div>` : ""}
          </section>`;
        })
        .join("") +
      (more ? `<div class="nm-more">${esc(this._t("more_rows", { n: more }))}</div>` : "")
    );
  }

  _htmlLabels() {
    const labels = this._data.labels || [];
    const notes = this._data.notes || [];
    const canWrite = this._canWrite();
    let html = `<div class="nm-hint"><ha-icon icon="mdi:tag-multiple-outline"></ha-icon><span>${esc(this._t("labels_hint"))}</span>${this._exp("labels", "tab")}</div>`;
    if (canWrite) {
      html += `<div class="nm-addrow"><input type="text" data-fk="newlabel" placeholder="${esc(this._t("new_label"))}" value="${esc(this._draft("newlabel", ""))}" maxlength="100">
        <button type="button" class="nm-btn nm-primary" data-act="label-create">${esc(this._t("create"))}</button>${this._exp("label_manage", "create")}</div>`;
    }
    if (!labels.length) return html + `<div class="nm-empty">${esc(this._t("no_labels"))}</div>`;
    html += `<div class="nm-rows">`;
    for (const l of labels) {
      const count = notes.filter((n) => n.labels.includes(l.label)).length;
      const editing = this._drafts[`ren:${l.label}`] !== undefined;
      const confirmKey = `label-delete:${l.label}`;
      html += `<div class="nm-row nm-labelrow">
        <span class="nm-ricon"><ha-icon icon="mdi:tag-outline" style="color:var(--nm-icon-labels)"></ha-icon></span>
        ${
          editing
            ? `<span class="nm-rmain nm-addrow"><input type="text" data-fk="ren:${esc(l.label)}" value="${esc(this._drafts[`ren:${l.label}`])}" maxlength="100">
               <button type="button" class="nm-btn nm-primary nm-small" data-act="label-rename" data-label="${esc(l.label)}">${esc(this._t("save"))}</button>
               <button type="button" class="nm-btn nm-small" data-act="label-rename-cancel" data-label="${esc(l.label)}">${esc(this._t("cancel"))}</button></span>`
            : `<button type="button" class="nm-rmain nm-linkrow" data-act="label-show" data-label="${esc(l.label)}"><span class="nm-rtitle">${esc(l.name)}</span><span class="nm-rsub">${esc(this._t("label_count", { n: count }))}</span></button>`
        }
        ${
          canWrite && !editing
            ? `<button type="button" class="nm-btn nm-icon" data-act="label-rename-start" data-label="${esc(l.label)}" title="${esc(this._t("rename"))}" aria-label="${esc(this._t("rename"))}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
               <button type="button" class="nm-btn nm-small ${this._confirm === confirmKey ? "nm-danger" : ""}" data-act="label-delete" data-label="${esc(l.label)}" title="${esc(this._t("label_delete_hint"))}">${esc(this._confirm === confirmKey ? this._t("delete_confirm") : this._t("delete"))}</button>`
            : ""
        }</div>`;
    }
    return html + `</div>`;
  }

  _htmlTrash() {
    const list = [...(this._data.trash || [])].sort((a, b) => String(b.trashed || "").localeCompare(String(a.trashed || "")));
    const canWrite = this._canWrite();
    let html = `<div class="nm-hint"><ha-icon icon="mdi:delete-outline"></ha-icon><span>${esc(this._t("trash_tab_hint"))}</span>${this._exp("trash", "tab")}</div>`;
    if (!list.length) return html + `<div class="nm-empty">${esc(this._t("trash_empty"))}</div>`;
    const { rows, more } = this._limit(list);
    html += `<div class="nm-rows">`;
    for (const n of rows) {
      const isList = n.kind === "list";
      const preview = isList ? n.items.map((i) => (i.checked ? "☑ " : "☐ ") + i.text).join(" · ") : n.text;
      const ck = `delete:${n.note}`;
      html += `<div class="nm-row nm-trashrow" ${this._stripe(n)}>
        <span class="nm-ricon"><ha-icon icon="${isList ? "mdi:format-list-checks" : "mdi:note-text-outline"}" style="color:var(--nm-icon-trash)"></ha-icon></span>
        <span class="nm-rmain"><span class="nm-rtitle">${esc(n.title || this._t("untitled"))}</span>
          ${preview ? `<span class="nm-rsub">${esc(preview.slice(0, 160))}</span>` : ""}
          <span class="nm-rsub">${esc(this._t("trashed_at", { t: this._fmtTime(n.trashed) }))}</span>
          <span class="nm-rpills">${this._labelPills(n)}</span>
          ${
            canWrite
              ? `<span class="nm-btnrow"><button type="button" class="nm-btn nm-small nm-primary" data-act="restore" data-note="${esc(n.note)}"><ha-icon icon="mdi:restore"></ha-icon>${esc(this._t("restore"))}</button>
                 <button type="button" class="nm-btn nm-small nm-danger" data-act="delete-forever" data-note="${esc(n.note)}">${esc(this._confirm === ck ? this._t("delete_forever_confirm") : this._t("delete_forever"))}</button>${this._exp("note_delete", "row-" + n.note)}</span>`
              : ""
          }</span></div>`;
    }
    html += `</div>`;
    return html + (more ? `<div class="nm-more">${esc(this._t("more_rows", { n: more }))}</div>` : "");
  }

  _htmlSettings() {
    const d = this._data;
    const upd = d.update || {};
    const mismatch = d.version !== CARD_VERSION;
    let state = `<span class="nm-muted">${esc(this._t("v_unknown"))}</span>`;
    if (upd.update_available) state = `<span class="nm-warntext">${esc(this._t("v_update", { v: upd.latest }))}</span>`;
    else if (upd.check_failed) state = `<span class="nm-errtext">${esc(this._t("v_failed"))}</span>`;
    else if (upd.latest) state = `<span class="nm-oktext">${esc(this._t("v_current"))}</span>`;
    const releaseUrl = String(upd.release_url || "").startsWith("https://github.com/") ? upd.release_url : RELEASES_URL;
    const version =
      this._line(this._t("v_integration"), esc(d.version)) +
      this._line(this._t("v_card"), esc(CARD_VERSION)) +
      this._line(this._t("v_latest"), esc(upd.latest || "–")) +
      this._line(this._t("v_checked"), esc(this._fmtTime(upd.checked_at))) +
      `<p>${state}</p>` +
      (mismatch ? `<p class="nm-warntext">${esc(this._t("v_mismatch", { c: CARD_VERSION, i: d.version }))}</p>` : "") +
      `<div class="nm-btnrow">${d.can_write ? `<button type="button" class="nm-btn" data-act="check-update">${esc(this._t("v_check"))}</button>` : ""}
       <a class="nm-btn" href="${esc(releaseUrl)}" target="_blank" rel="noopener noreferrer">${esc(this._t("v_release"))}</a></div>`;
    const ok = d.last_update_success !== false && !d.last_error;
    const todo = d.notes.filter((n) => n.todo_entity).length;
    const status =
      this._line(this._t("status"), `<span class="${ok ? "nm-oktext" : "nm-errtext"}">${esc(ok ? this._t("ok") : this._t("error"))}</span>`) +
      this._line(this._t("account"), esc(d.account)) +
      this._line(this._t("last_sync"), esc(this._fmtTime(d.last_sync))) +
      this._line(this._t("interval"), esc(this._t("minutes", { n: d.scan_interval ?? "–" }))) +
      this._line(this._t("todo_lists"), String(todo)) +
      this._line(this._t("mirrors"), String(d.mirrors)) +
      `<div class="nm-line"><span>${esc(this._t("users_check"))}</span><b>${esc(d.can_check && !d.can_write ? this._t("yes") : "–")}</b></div>`;
    const options = `<p>${esc(this._t("options_hint"))}</p>${
      d.can_write ? `<div class="nm-btnrow"><a class="nm-btn" href="/config/integrations/integration/${DOMAIN}">${esc(this._t("open_options"))}</a></div>` : ""
    }`;
    const maint = d.can_write
      ? `<div class="nm-btnrow"><button type="button" class="nm-btn nm-primary" data-act="sync">${esc(this._t("sync_now"))}</button></div>`
      : `<p class="nm-muted">${esc(this._t("read_only_hint"))}</p>`;
    const events = d.events?.length
      ? `<ul class="nm-events">${d.events
          .map((e) => `<li><span class="nm-muted">${esc(this._fmtTime(e.time))}</span> ${esc(this._t(`ev_${e.kind}`, { list: e.list ?? "", item: e.item ?? "", error: e.error ?? "" }))}</li>`)
          .join("")}</ul>`
      : `<p class="nm-muted">${esc(this._t("no_events"))}</p>`;
    return (
      this._acco("version", "mdi:information-outline", this._t("sec_version"), version, { open: true, meta: esc(d.version), variant: upd.update_available || mismatch ? "nm-update" : "" }) +
      this._acco("status", "mdi:cloud-check-outline", this._t("sec_status"), status, { open: true }) +
      this._acco("options", "mdi:tune-variant", this._t("sec_options"), options) +
      this._acco("maintenance", "mdi:wrench-outline", this._t("sec_maintenance"), maint) +
      this._acco("events", "mdi:history", this._t("sec_events"), this._expHint("events", "events") + events, { meta: String(d.events?.length || 0) }) +
      `<div class="nm-msw"></div>`
    );
  }

  /* -- Popup -------------------------------------------------------- */

  _popupHtml() {
    const p = this._popup;
    const canWrite = this._canWrite();
    if (p.create) {
      const kind = this._draft("p:kind", p.kind);
      const labels = this._data.labels || [];
      const chosen = new Set(this._drafts["p:labels"] || []);
      const body =
        this._expHint("note_create", "popup") +
        `<div class="nm-seg">${["note", "list"].map((k) => `<button type="button" class="nm-chip" data-act="p-kind" data-kind="${k}" aria-pressed="${k === kind}">${esc(this._t(k === "note" ? "kind_note" : "kind_list"))}</button>`).join("")}</div>
        <label class="nm-field">${esc(this._t("title"))}<input type="text" data-fk="p:title" value="${esc(this._draft("p:title", ""))}" maxlength="1000"></label>
        ${kind === "note" ? `<label class="nm-field">${esc(this._t("text"))}<textarea rows="6" data-fk="p:text" maxlength="20000">${esc(this._draft("p:text", ""))}</textarea></label>` : ""}
        ${labels.length ? `<div class="nm-chips">${labels.map((l) => `<button type="button" class="nm-chip nm-small" data-act="p-newlabel" data-label="${esc(l.label)}" aria-pressed="${chosen.has(l.label)}"><ha-icon icon="mdi:tag-outline"></ha-icon>${esc(l.name)}</button>`).join("")}</div>` : ""}
        <div class="nm-btnrow"><button type="button" class="nm-btn nm-primary" data-act="p-create">${esc(this._t("create"))}</button></div>`;
      return { title: this._t(p.kind === "list" ? "new_list" : "new_note"), icon: "mdi:plus", body: this._acco("p-create", "mdi:pencil-outline", this._t("sec_content"), body, { open: true }) };
    }
    const n = this._note(p.note);
    if (!n) return null;
    const isList = n.kind === "list";
    const canCheck = this._canCheck();
    const dis = canWrite ? "" : "disabled";
    // Inhalt
    let content = this._expHint("note_edit", "popup");
    content += `<label class="nm-field">${esc(this._t("title"))}<input type="text" data-fk="p:title" value="${esc(this._draft("p:title", n.title))}" maxlength="1000" ${dis}></label>`;
    if (!isList) content += `<label class="nm-field">${esc(this._t("text"))}<textarea rows="8" data-fk="p:text" maxlength="20000" ${dis}>${esc(this._draft("p:text", n.text))}</textarea></label>`;
    if (canWrite) content += `<div class="nm-btnrow"><button type="button" class="nm-btn nm-primary" data-act="p-save" ${this._popupDirty(n) ? "" : "disabled"}>${esc(this._t("save"))}</button></div>`;
    let html = this._acco("p-content", isList ? "mdi:format-title" : "mdi:text", this._t("sec_content"), content, { open: true });
    // Einträge
    if (isList) {
      let items = this._expHint("item_edit", "popup");
      for (const i of n.items) {
        const ck = `item-delete:${i.item}`;
        items += `<div class="nm-itemedit ${i.checked ? "nm-done" : ""}">
          <input type="checkbox" data-act="check" data-note="${esc(n.note)}" data-item="${esc(i.item)}" ${i.checked ? "checked" : ""} ${canCheck ? "" : "disabled"} aria-label="✓">
          <input type="text" data-fk="i:${esc(i.item)}" data-itemedit="${esc(i.item)}" value="${esc(this._draft(`i:${i.item}`, i.text))}" maxlength="1000" ${dis}>
          ${canWrite ? `<button type="button" class="nm-btn nm-small ${this._confirm === ck ? "nm-danger" : "nm-icon"}" data-act="item-delete" data-item="${esc(i.item)}" title="${esc(this._t("delete"))}" aria-label="${esc(this._t("delete"))}">${this._confirm === ck ? esc(this._t("delete_confirm")) : '<ha-icon icon="mdi:close"></ha-icon>'}</button>` : ""}
        </div>`;
      }
      if (canWrite) items += `<div class="nm-addrow"><input type="text" data-fk="add:${esc(n.note)}" data-addnote="${esc(n.note)}" placeholder="${esc(this._t("add_item"))}" value="${esc(this._draft(`add:${n.note}`, ""))}" maxlength="1000"><button type="button" class="nm-btn nm-icon" data-act="add-item" data-note="${esc(n.note)}" aria-label="${esc(this._t("add"))}"><ha-icon icon="mdi:plus"></ha-icon></button></div>`;
      const open = n.items.filter((i) => !i.checked).length;
      html += this._acco("p-items", "mdi:checkbox-marked-outline", this._t("sec_items"), items, { open: true, meta: esc(this._t("open_n", { n: open })) });
    }
    // Tags
    const labels = this._data.labels || [];
    const tagBody =
      this._expHint("label_assign", "popup") +
      (labels.length
        ? `<div class="nm-chips">${labels.map((l) => `<button type="button" class="nm-chip nm-small" data-act="p-label" data-label="${esc(l.label)}" aria-pressed="${n.labels.includes(l.label)}" ${dis}><ha-icon icon="mdi:tag-outline"></ha-icon>${esc(l.name)}</button>`).join("")}</div>`
        : `<p class="nm-muted">${esc(this._t("no_labels"))}</p>`);
    html += this._acco("p-labels", "mdi:tag-multiple-outline", this._t("sec_labels"), tagBody, { meta: String(n.labels.length) });
    // Darstellung
    const swatches = Object.entries(KEEP_COLORS)
      .map(([k, c]) => `<button type="button" class="nm-swatch" data-act="p-color" data-color="${k}" aria-pressed="${n.color === k}" title="${k}" aria-label="${k}" style="background:${c || "var(--card-background-color, #fff)"}" ${dis}></button>`)
      .join("");
    const style =
      this._expHint("note_style", "popup") +
      `<div class="nm-field">${esc(this._t("color"))}<div class="nm-swatches">${swatches}</div></div>
      <div class="nm-btnrow"><button type="button" class="nm-btn" data-act="p-pin" ${dis}><ha-icon icon="${n.pinned ? "mdi:pin-off-outline" : "mdi:pin-outline"}"></ha-icon>${esc(this._t(n.pinned ? "unpin" : "pin"))}</button>
      <button type="button" class="nm-btn" data-act="p-archive" ${dis}><ha-icon icon="${n.archived ? "mdi:archive-arrow-up-outline" : "mdi:archive-outline"}"></ha-icon>${esc(this._t(n.archived ? "unarchive" : "archive"))}</button></div>`;
    html += this._acco("p-style", "mdi:palette-outline", this._t("sec_style"), style);
    // Informationen
    const keepUrl = `https://keep.google.com/#${isList ? "LIST" : "NOTE"}/${encodeURIComponent(n.note)}`;
    const info =
      this._line(this._t("kind"), esc(this._t(isList ? "kind_list" : "kind_note"))) +
      this._line(this._t("edited"), esc(this._fmtTime(n.edited))) +
      (n.pinned ? this._line(this._t("pinned"), esc(this._t("yes"))) : "") +
      (n.archived ? this._line(this._t("archived"), esc(this._t("yes"))) : "") +
      (n.todo_entity ? this._line(this._t("todo_entity"), `<button type="button" class="nm-link" data-act="more-info" data-entity="${esc(n.todo_entity)}">${esc(n.todo_entity)}</button>`) : "") +
      `<div class="nm-btnrow"><a class="nm-btn" href="${esc(keepUrl)}" target="_blank" rel="noopener noreferrer"><ha-icon icon="mdi:open-in-new"></ha-icon>${esc(this._t("open_keep"))}</a></div>`;
    html += this._acco("p-info", "mdi:information-outline", this._t("sec_info"), info);
    if (canWrite) {
      const ck = `trash:${n.note}`;
      const danger =
        this._expHint("note_trash", "popup") +
        `<p class="nm-muted">${esc(this._t("trash_hint"))}</p><div class="nm-btnrow"><button type="button" class="nm-btn nm-danger" data-act="p-trash">${esc(this._confirm === ck ? this._t("trash_confirm") : this._t("trash"))}</button></div>`;
      html += this._acco("p-remove", "mdi:delete-outline", this._t("sec_remove"), danger, { variant: "nm-dangerbox" });
    }
    return { title: n.title || this._t("untitled"), icon: isList ? "mdi:format-list-checks" : "mdi:note-text-outline", body: html };
  }

  _popupDirty(n) {
    if (!n) return false;
    return ("p:title" in this._drafts && this._drafts["p:title"] !== n.title) || ("p:text" in this._drafts && this._drafts["p:text"] !== n.text);
  }

  _updatePopupSave() {
    const btn = this.querySelector('[data-act="p-save"]');
    if (btn && this._popup?.note) btn.disabled = !this._popupDirty(this._note(this._popup.note));
  }

  _renderPopup() {
    const host = this._root.querySelector(".nm-popup-host");
    if (!this._popup || !this._data) {
      if (host.firstChild) host.innerHTML = "";
      this._popupSig = "";
      return;
    }
    const content = this._popupHtml();
    if (!content) {
      // Neu angelegte Notiz: kurz auf den neuen Stand warten statt zu schließen.
      if (this._popup.waitUntil && Date.now() < this._popup.waitUntil) return;
      this._closePopup();
      return;
    }
    const sig = JSON.stringify([content.title, content.body, [...this._given]]);
    if (sig === this._popupSig && host.firstChild) return;
    this._popupSig = sig;
    const active = this.querySelector(":focus");
    const fk = active?.dataset?.fk;
    const sel = fk && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
    const scroll = host.querySelector(".nm-pbody")?.scrollTop || 0;
    host.innerHTML = `<div class="nm-backdrop" data-act="p-close"></div>
      <div class="nm-popup" role="dialog" aria-modal="true" aria-label="${esc(content.title)}">
        <div class="nm-phead"><ha-icon icon="${content.icon}"></ha-icon><span class="nm-grow">${esc(content.title)}</span>
          <button type="button" class="nm-btn nm-icon" data-act="p-close" aria-label="${esc(this._t("close"))}" title="${esc(this._t("close"))}"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="nm-pbody">${content.body}</div></div>`;
    this._fillBadges(host);
    host.querySelector(".nm-pbody").scrollTop = scroll;
    if (fk) {
      const again = host.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
      if (again) {
        again.focus();
        if (sel && again.setSelectionRange) {
          try {
            again.setSelectionRange(sel[0], sel[1]);
          } catch (_e) {
            /* ignorieren */
          }
        }
      }
    }
  }

  _openPopup(state) {
    this._popup = state;
    for (const k of Object.keys(this._drafts)) if (k.startsWith("p:") || k.startsWith("i:")) delete this._drafts[k];
    this._confirm = "";
    this._popupSig = "";
    this._renderPopup();
  }

  _closePopup() {
    this._popup = null;
    for (const k of Object.keys(this._drafts)) if (k.startsWith("p:") || k.startsWith("i:")) delete this._drafts[k];
    this._renderPopup();
  }

  /* -- Bedienung ---------------------------------------------------- */

  _armConfirm(key) {
    if (this._confirm === key) {
      this._confirm = "";
      return true;
    }
    this._confirm = key;
    clearTimeout(this._confirmTimer);
    this._confirmTimer = setTimeout(() => {
      this._confirm = "";
      this._renderContent();
      this._renderPopup();
    }, 4000);
    this._renderContent();
    this._renderPopup();
    return false;
  }

  async _onClick(e) {
    const el = e.target.closest("[data-act]");
    if (!el || !this._root.contains(el) || el.disabled) return;
    const act = el.dataset.act;
    if (act === "check") return; // Kontrollkästchen: siehe change
    const note = el.dataset.note || this._popup?.note;
    switch (act) {
      case "tab":
        this._tab = el.dataset.tab;
        this._statFilter = this._statFilter === "archived" ? "archived" : "";
        this._render();
        break;
      case "goto-settings":
        if (this._tabs().includes("settings")) {
          this._tab = "settings";
          this._render();
        }
        break;
      case "stat": {
        const key = el.dataset.stat;
        if (key === "notes" || key === "lists") {
          if (this._tabs().includes(key)) this._tab = key;
          this._statFilter = "";
        } else {
          this._statFilter = this._statFilter === key ? "" : key;
          if (key === "open" && this._tabs().includes("lists")) this._tab = "lists";
        }
        this._render();
        break;
      }
      case "labelfilter":
        this._labelFilter = this._labelFilter === el.dataset.label ? "" : el.dataset.label;
        this._render();
        break;
      case "label-show":
        this._labelFilter = el.dataset.label;
        this._tab = this._tabs().includes("notes") ? "notes" : this._tabs()[0];
        this._render();
        break;
      case "open":
        this._openPopup({ note: el.dataset.note });
        break;
      case "new":
        this._openPopup({ create: true, kind: el.dataset.kind });
        break;
      case "p-close":
        this._closePopup();
        break;
      case "toggle-done":
        if (this._showDone.has(note)) this._showDone.delete(note);
        else this._showDone.add(note);
        this._renderContent();
        break;
      case "add-item":
        await this._addItem(note);
        break;
      case "item-delete":
        if (this._armConfirm(`item-delete:${el.dataset.item}`)) {
          await this._action("item_delete", { note, item: el.dataset.item });
        }
        break;
      case "p-save": {
        const n = this._note(note);
        const params = { note };
        if ("p:title" in this._drafts && this._drafts["p:title"] !== n.title) params.title = this._drafts["p:title"];
        if ("p:text" in this._drafts && this._drafts["p:text"] !== n.text) params.text = this._drafts["p:text"];
        const res = await this._action("note_update", params, this._t("saved"));
        if (res !== undefined) {
          delete this._drafts["p:title"];
          delete this._drafts["p:text"];
          this._popupSig = "";
          this._renderPopup();
        }
        break;
      }
      case "p-label": {
        const n = this._note(note);
        const id = el.dataset.label;
        const labels = n.labels.includes(id) ? n.labels.filter((l) => l !== id) : [...n.labels, id];
        await this._action("note_labels", { note, labels });
        break;
      }
      case "p-color":
        await this._action("note_color", { note, color: el.dataset.color });
        break;
      case "p-pin":
        await this._action("note_pin", { note, value: !this._note(note).pinned });
        break;
      case "p-archive":
        await this._action("note_archive", { note, value: !this._note(note).archived });
        break;
      case "p-trash":
        if (this._armConfirm(`trash:${note}`)) {
          const res = await this._action("note_trash", { note }, this._t("trashed"));
          if (res !== undefined) this._closePopup();
        }
        break;
      case "p-kind":
        this._drafts["p:kind"] = el.dataset.kind;
        this._popup.kind = el.dataset.kind;
        this._renderPopup();
        break;
      case "p-newlabel": {
        const set = new Set(this._drafts["p:labels"] || []);
        if (set.has(el.dataset.label)) set.delete(el.dataset.label);
        else set.add(el.dataset.label);
        this._drafts["p:labels"] = [...set];
        this._renderPopup();
        break;
      }
      case "p-create": {
        const kind = this._draft("p:kind", this._popup.kind);
        const res = await this._action(
          "note_create",
          { kind, title: this._draft("p:title", ""), text: kind === "note" ? this._draft("p:text", "") : "", labels: this._drafts["p:labels"] || [] },
          this._t("created")
        );
        if (res) this._openPopup({ note: res, waitUntil: Date.now() + 15000 });
        break;
      }
      case "more-info":
        this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.entity } }));
        break;
      case "label-create": {
        const name = (this._drafts.newlabel || "").trim();
        if (!name) break;
        const res = await this._action("label_create", { text: name }, this._t("created"));
        if (res !== undefined) {
          delete this._drafts.newlabel;
          this._renderContent();
        }
        break;
      }
      case "label-rename-start": {
        const id = el.dataset.label;
        this._drafts[`ren:${id}`] = this._labelName(id);
        this._renderContent();
        this.querySelector(`[data-fk="ren:${CSS.escape(id)}"]`)?.focus();
        break;
      }
      case "label-rename-cancel":
        delete this._drafts[`ren:${el.dataset.label}`];
        this._renderContent();
        break;
      case "label-rename": {
        const id = el.dataset.label;
        const name = (this._drafts[`ren:${id}`] || "").trim();
        if (!name) break;
        const res = await this._action("label_rename", { label: id, text: name }, this._t("saved"));
        if (res !== undefined) {
          delete this._drafts[`ren:${id}`];
          this._renderContent();
        }
        break;
      }
      case "label-delete":
        if (this._armConfirm(`label-delete:${el.dataset.label}`)) {
          if (this._labelFilter === el.dataset.label) this._labelFilter = "";
          await this._action("label_delete", { label: el.dataset.label });
        }
        break;
      case "restore":
        await this._action("note_restore", { note: el.dataset.note }, this._t("restored"));
        break;
      case "delete-forever":
        if (this._armConfirm(`delete:${el.dataset.note}`)) {
          await this._action("note_delete", { note: el.dataset.note }, this._t("deleted"));
        }
        break;
      case "sync":
        await this._action("sync_now", {}, this._t("synced"));
        break;
      case "check-update":
        try {
          await this._hass.callWS({ type: `${DOMAIN}/check_update` });
        } catch (err) {
          this._toast(this._t("failed", { error: err?.message || String(err) }), true);
        }
        break;
      default:
        break;
    }
  }

  async _onChange(e) {
    const el = e.target;
    if (el?.dataset?.act !== "check" || el.disabled) return;
    const note = el.dataset.note;
    const checked = el.checked;
    // Sofort sichtbar abhaken, danach kommt der neue Stand von der Integration.
    const n = this._note(note);
    const item = n?.items.find((i) => i.item === el.dataset.item);
    if (item) item.checked = checked;
    this._renderContent();
    this._popupSig = "";
    this._renderPopup();
    await this._action("item_check", { note, item: el.dataset.item, checked });
  }

  async _addItem(note) {
    const key = `add:${note}`;
    const text = (this._drafts[key] || "").trim();
    if (!text) return;
    delete this._drafts[key];
    const res = await this._action("item_add", { note, text });
    if (res === undefined) this._drafts[key] = text;
    this._renderContent();
    this._popupSig = "";
    this._renderPopup();
  }

  async _onKey(e) {
    const el = e.target;
    if (e.key !== "Enter" || e.isComposing) return;
    if (el.dataset?.addnote) {
      e.preventDefault();
      await this._addItem(el.dataset.addnote);
    } else if (el.dataset?.itemedit) {
      e.preventDefault();
      el.blur();
    } else if (el.dataset?.fk === "newlabel") {
      e.preventDefault();
      this.querySelector('[data-act="label-create"]')?.click();
    } else if (el.dataset?.fk?.startsWith("ren:")) {
      e.preventDefault();
      this.querySelector(`[data-act="label-rename"][data-label="${CSS.escape(el.dataset.fk.slice(4))}"]`)?.click();
    }
  }
}

/* Einträge im Popup: Text beim Verlassen des Feldes speichern. */
document.addEventListener(
  "focusout",
  (e) => {
    const el = e.target;
    if (!el?.dataset?.itemedit) return;
    const card = el.closest("notizen-manager-card");
    if (!card || !card._popup?.note) return;
    const key = `i:${el.dataset.itemedit}`;
    const n = card._note(card._popup.note);
    const item = n?.items.find((i) => i.item === el.dataset.itemedit);
    const text = (card._drafts[key] ?? "").trim();
    delete card._drafts[key];
    if (item && text && text !== item.text) {
      item.text = text;
      card._action("item_update", { note: n.note, item: item.item, text }, card._t("saved"));
    }
  },
  true
);

const STYLES = `
notizen-manager-card { display: block; }
.nm-root { container-type: inline-size; container-name: nm; padding: 0 0 12px; position: relative; }
.nm-root [hidden] { display: none !important; }
.nm-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; padding: 16px 16px 4px;
  font-family: var(--ha-card-header-font-family, inherit); font-size: var(--ha-card-header-font-size, 24px); color: var(--ha-card-header-color, var(--primary-text-color)); }
.nm-logo { width: 28px; height: 28px; object-fit: contain; }
.nm-title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nm-ver { font-size: 12px; color: var(--secondary-text-color); }
.nm-banner { margin: 8px 16px 0; padding: 8px 12px; border-radius: 8px; background: var(--nm-color-error); color: #fff; font-size: 14px; }
.nm-tabs { display: flex; gap: 4px; padding: 8px 16px 4px; flex-wrap: wrap; }
.nm-tab { display: inline-flex; align-items: center; gap: 6px; border: none; border-bottom: 2px solid transparent; background: none; color: var(--secondary-text-color);
  cursor: pointer; font: inherit; font-size: 14px; padding: 6px 10px 8px; }
.nm-tab ha-icon { --mdc-icon-size: 18px; }
.nm-tab[aria-selected="true"] { color: var(--nm-color-tab-active); border-bottom-color: var(--nm-color-tab-active); }
.nm-count { font-size: 11px; border-radius: 99px; padding: 0 6px; border: 1px solid var(--nm-color-warning); color: var(--nm-color-warning); }
.nm-warnbg { background: var(--nm-color-warning); color: #1a231c; }
.nm-count.nm-muted-count { border-color: var(--divider-color, #ccc); color: var(--secondary-text-color); }
.nm-trashrow { cursor: default; }
.nm-trashrow .nm-btnrow { margin-top: 6px; }
@container nm (max-width: 480px) { .nm-tab span:not(.nm-count) { display: none; } }
.nm-stats, .nm-filters { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 16px 0; align-items: center; }
.nm-chip { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--divider-color, #ccc); border-radius: 16px; background: none; color: inherit;
  cursor: pointer; padding: 4px 10px; font: inherit; font-size: 13px; line-height: 1.4; }
.nm-chip ha-icon { --mdc-icon-size: 16px; }
.nm-chip[aria-pressed="true"] { border-color: var(--nm-color-tab-active); color: var(--nm-color-tab-active); }
.nm-chip.nm-c-warn b { color: var(--nm-color-warning); }
.nm-chip:disabled { opacity: .5; cursor: default; }
.nm-small { font-size: 12px; padding: 2px 8px; }
.nm-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 16px 0; }
.nm-search { flex: 1 1 160px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--divider-color, #ccc); border-radius: 16px; padding: 3px 10px; min-width: 0; }
.nm-search ha-icon { --mdc-icon-size: 18px; opacity: .7; }
.nm-search input { border: none; background: none; color: inherit; font: inherit; font-size: 14px; width: 100%; min-width: 0; outline: none; }
.nm-sort { border: 1px solid var(--divider-color, #ccc); border-radius: 16px; background: none; color: inherit; font: inherit; font-size: 13px; padding: 4px 8px; max-width: 100%; }
.nm-sort option { color: initial; }
.nm-newwrap { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.nm-content { padding: 8px 16px 0; }
.nm-empty, .nm-more { padding: 16px 0; color: var(--secondary-text-color); text-align: center; }
.nm-hint, .nm-exp-line, .nm-filternote { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 13px; color: var(--secondary-text-color); padding: 2px 0 8px; }
.nm-hint ha-icon { --mdc-icon-size: 18px; }
.nm-rows { display: flex; flex-direction: column; }
.nm-row { display: flex; align-items: flex-start; gap: 10px; width: 100%; text-align: left; border: none; border-bottom: 1px solid var(--divider-color, #e0e0e0);
  border-left: 4px solid var(--nm-keep, transparent); background: none; color: inherit; font: inherit; padding: 10px 6px; cursor: pointer; box-sizing: border-box; }
.nm-labelrow { cursor: default; align-items: center; }
.nm-row:hover, .nm-list-head:hover, .nm-linkrow:hover { background: var(--secondary-background-color, rgba(127,127,127,.08)); }
.nm-ricon ha-icon { --mdc-icon-size: 22px; }
.nm-rmain { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.nm-linkrow { border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; padding: 0; }
.nm-rtitle { font-weight: 600; overflow-wrap: anywhere; }
.nm-rsub { font-size: 13px; color: var(--secondary-text-color); white-space: pre-line; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.nm-rpills { display: flex; flex-wrap: wrap; gap: 4px; }
.nm-pin { --mdc-icon-size: 16px; color: var(--secondary-text-color); }
.nm-pill { display: inline-block; border: 1px solid var(--divider-color, #ccc); border-radius: 10px; padding: 0 8px; font-size: 12px; white-space: nowrap; background: none; color: inherit; font-family: inherit; }
.nm-pill-warn { border-color: var(--nm-color-warning); color: var(--nm-color-warning); }
.nm-pill-ok { border-color: var(--nm-color-success); color: var(--nm-color-success); }
.nm-warn { border-color: var(--nm-color-warning); color: var(--nm-color-warning); cursor: pointer; font-size: 12px; }
.nm-list { border: 1px solid var(--divider-color, #e0e0e0); border-left: 4px solid var(--nm-keep, var(--divider-color, #e0e0e0)); border-radius: 8px; margin: 0 0 10px; overflow: hidden; }
.nm-list-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; width: 100%; border: none; background: none; color: inherit; font: inherit; text-align: left; padding: 10px 12px; cursor: pointer; }
.nm-grow { flex: 1 1 auto; min-width: 0; }
.nm-items { display: flex; flex-direction: column; padding: 0 12px; }
.nm-item { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; border-top: 1px solid var(--divider-color, #eee); cursor: pointer; overflow-wrap: anywhere; }
.nm-item input, .nm-itemedit input[type="checkbox"] { width: 20px; height: 20px; margin: 0; flex: 0 0 auto; accent-color: var(--nm-color-tab-active); cursor: pointer; }
.nm-done > span, .nm-done input[type="text"] { text-decoration: line-through; color: var(--secondary-text-color); }
.nm-donebtn { margin: 4px 12px 6px; }
.nm-addrow { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 6px 12px 10px; }
.nm-content > .nm-addrow { padding: 0 0 10px; }
.nm-addrow input, .nm-field input, .nm-field textarea, .nm-itemedit input[type="text"] { flex: 1 1 140px; min-width: 0; box-sizing: border-box; border: 1px solid var(--divider-color, #ccc); border-radius: 6px;
  background: var(--card-background-color, transparent); color: inherit; font: inherit; font-size: 14px; padding: 6px 8px; }
.nm-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 1px solid var(--divider-color, #ccc); border-radius: 6px; background: none; color: inherit;
  font: inherit; font-size: 14px; padding: 6px 12px; cursor: pointer; text-decoration: none; }
.nm-btn ha-icon { --mdc-icon-size: 18px; }
.nm-btn:disabled { opacity: .5; cursor: default; }
.nm-btn.nm-primary { background: var(--nm-color-tab-active); border-color: var(--nm-color-tab-active); color: var(--text-primary-color, #fff); }
.nm-btn.nm-danger { border-color: var(--nm-color-error); color: var(--nm-color-error); }
.nm-btn.nm-icon { padding: 4px; width: 32px; height: 32px; }
.nm-btn.nm-small { font-size: 12px; padding: 3px 8px; }
.nm-link { border: none; background: none; color: var(--nm-color-tab-active); font: inherit; font-size: 13px; cursor: pointer; padding: 0; text-decoration: underline; }
.nm-btnrow { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.nm-acc { border: 1px solid var(--divider-color, #ccc); border-radius: 8px; margin: 0 0 8px; }
.nm-acc.nm-update { border-color: var(--nm-color-warning); }
.nm-acc.nm-dangerbox { border-color: var(--nm-color-error); }
.nm-acc-sum { display: flex; align-items: center; gap: 8px; padding: 10px 12px; cursor: pointer; list-style: none; font-weight: 600; }
.nm-acc-sum::-webkit-details-marker { display: none; }
.nm-acc-sum::after { content: ""; width: 7px; height: 7px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); transition: transform .2s; margin: 0 4px 4px 0; }
.nm-acc[open] > .nm-acc-sum::after { transform: rotate(-135deg); margin: 4px 4px 0 0; }
.nm-acc-sum ha-icon { --mdc-icon-size: 20px; color: var(--nm-icon-settings); }
.nm-meta { font-weight: 400; font-size: 13px; color: var(--secondary-text-color); }
.nm-acc-body { padding: 0 12px 12px; }
.nm-line { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; font-size: 14px; }
.nm-line > span { color: var(--secondary-text-color); }
.nm-line > b { text-align: right; overflow-wrap: anywhere; }
.nm-muted { color: var(--secondary-text-color); }
.nm-oktext { color: var(--nm-color-success); }
.nm-warntext { color: var(--nm-color-warning); }
.nm-errtext { color: var(--nm-color-error); }
.nm-events { margin: 0; padding-left: 18px; font-size: 13px; }
.nm-events li { padding: 2px 0; overflow-wrap: anywhere; }
.nm-msw { margin-top: 4px; }
.nm-field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--secondary-text-color); margin: 0 0 10px; }
.nm-field input, .nm-field textarea { color: var(--primary-text-color); width: 100%; flex: none; }
.nm-pbody .nm-addrow { padding: 6px 0 0; }
.nm-field textarea { resize: vertical; min-height: 90px; }
.nm-chips, .nm-seg, .nm-swatches { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.nm-swatch { width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--divider-color, #ccc); cursor: pointer; padding: 0; }
.nm-swatch[aria-pressed="true"] { outline: 3px solid var(--nm-color-tab-active); outline-offset: 1px; }
.nm-itemedit { display: flex; align-items: center; gap: 8px; padding: 4px 0; }
.nm-itemedit .nm-btn { flex: 0 0 auto; }
.nm-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 8; }
.nm-popup { position: fixed; z-index: 9; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(440px, 94vw); max-height: 86vh; display: flex; flex-direction: column;
  background: var(--card-background-color, #fff); color: var(--primary-text-color); border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,.3); }
.nm-phead { display: flex; align-items: center; gap: 8px; padding: 12px 12px 8px 16px; font-weight: 600; font-size: 16px; border-bottom: 1px solid var(--divider-color, #e0e0e0); }
.nm-phead .nm-grow { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nm-pbody { overflow-y: auto; padding: 12px; }
.nm-toast { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); z-index: 10; background: var(--primary-text-color, #222); color: var(--card-background-color, #fff);
  padding: 8px 14px; border-radius: 8px; font-size: 14px; max-width: 90%; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
.nm-toast.nm-toast-err { background: var(--nm-color-error); color: #fff; }
`;

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */
class NotizenManagerCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._loadInfo();
    if (this._form) this._form.hass = hass;
  }

  async _loadInfo() {
    try {
      this._info = await this._hass.callWS({ type: `${DOMAIN}/info` });
    } catch (_e) {
      this._info = null;
    }
    this._render();
  }

  _changed(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _schema() {
    const tabOpts = TAB_ORDER.map((k) => ({ value: k, label: I18N.de[TAB_META[k].label] }));
    const entries = this._info?.entries || [];
    return [
      { name: "title", selector: { text: {} } },
      ...(entries.length > 1 ? [{ name: "entry_id", selector: { select: { mode: "dropdown", options: entries.map((e) => ({ value: e.entry_id, label: e.title })) } } }] : []),
      {
        type: "expandable", name: "", title: "Kategorien", flatten: true, expanded: true,
        schema: [
          { name: "show_notes", selector: { boolean: {} } },
          { name: "show_lists", selector: { boolean: {} } },
          { name: "show_labels", selector: { boolean: {} } },
          { name: "show_trash", selector: { boolean: {} } },
          { name: "show_settings", selector: { boolean: {} } },
          { name: "default_tab", selector: { select: { mode: "dropdown", options: tabOpts } } },
        ],
      },
      {
        type: "expandable", name: "", title: "Darstellung", flatten: true,
        schema: [
          { name: "show_title", selector: { boolean: {} } },
          { name: "show_icon", selector: { boolean: {} } },
          { name: "show_stats", selector: { boolean: {} } },
          { name: "show_search", selector: { boolean: {} } },
          { name: "show_filter_bar", selector: { boolean: {} } },
          { name: "default_sort", selector: { select: { mode: "dropdown", options: [{ value: "edited", label: "Zuletzt geändert" }, { value: "title", label: "Titel A–Z" }, { value: "open", label: "Meiste offene Einträge" }] } } },
          { name: "max_rows", selector: { number: { min: 0, max: 500, mode: "box" } } },
          { name: "zoom", selector: { number: { min: 50, max: 200, step: 5, mode: "slider", unit_of_measurement: "%" } } },
          {
            type: "expandable", name: "", title: "Spalten und Inhalte", flatten: true,
            schema: [
              { name: "show_preview", selector: { boolean: {} } },
              { name: "show_checked", selector: { boolean: {} } },
              { name: "show_archived", selector: { boolean: {} } },
            ],
          },
        ],
      },
      { type: "expandable", name: "", title: "Bearbeiten", flatten: true, schema: [{ name: "read_only", selector: { boolean: {} } }] },
    ];
  }

  _label(schema) {
    const labels = {
      title: "Titel (leer = keine Überschrift)", entry_id: "Konto", show_notes: "Kategorie „Notizen“ anzeigen", show_lists: "Kategorie „Listen“ anzeigen",
      show_labels: "Kategorie „Tags“ anzeigen", show_trash: "Kategorie „Papierkorb“ anzeigen", show_settings: "Kategorie „Einstellungen“ anzeigen", default_tab: "Start-Kategorie",
      show_title: "Kopfzeile anzeigen", show_icon: "Logo anzeigen", show_stats: "Status-Chips anzeigen", show_search: "Suchfeld anzeigen",
      show_filter_bar: "Tag-Filter anzeigen", default_sort: "Sortierung", max_rows: "Höchstens so viele Zeilen (0 = alle)", zoom: "Zoom",
      show_preview: "Textvorschau bei Notizen", show_checked: "Erledigte Einträge einblendbar", show_archived: "Archivierte immer zeigen", read_only: "Nur lesen (keine Bedienelemente zum Ändern)",
    };
    return labels[schema.name] || schema.name;
  }

  _render() {
    if (!this._config) return;
    if (!this._built) {
      this._built = true;
      this.innerHTML = `<style>
        .nme-info { padding: 8px 12px; border-radius: 8px; border: 1px solid var(--divider-color, #ccc); margin-bottom: 12px; font-size: 14px; }
        .nme-info.nme-warn { border-color: var(--warning-color, #ff9800); }
        .nme-colors { margin-top: 12px; border: 1px solid var(--divider-color, #ccc); border-radius: 8px; padding: 8px 12px; }
        .nme-colors summary { cursor: pointer; font-weight: 600; }
        .nme-row { display: flex; align-items: center; gap: 8px; margin: 6px 0; }
        .nme-row span { flex: 1 1 auto; font-size: 14px; }
        .nme-row input[type="text"] { width: 130px; font: inherit; padding: 4px 6px; }
      </style><div class="nme-info"></div><div class="nme-form"></div><details class="nme-colors"><summary>Farben</summary><div class="nme-colorrows"></div>
      <button type="button" class="nme-reset">Alle Farben zurücksetzen</button></details>`;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => this._label(s);
      this._form.addEventListener("value-changed", (e) => {
        const value = { ...e.detail.value };
        if (value.title === undefined) value.title = ""; // bewusst leerer Titel bleibt leer
        this._changed({ ...this._config, ...value });
      });
      this.querySelector(".nme-form").appendChild(this._form);
      this.querySelector(".nme-reset").addEventListener("click", () => {
        const config = { ...this._config };
        for (const k of Object.keys(config)) if (k.startsWith("color_")) delete config[k];
        this._changed(config);
        this._renderColors();
      });
    }
    const info = this.querySelector(".nme-info");
    const upd = this._info?.update;
    const mismatch = this._info && this._info.version !== CARD_VERSION;
    info.classList.toggle("nme-warn", !!(upd?.update_available || mismatch));
    info.textContent =
      `Karte ${CARD_VERSION} · Integration ${this._info?.version || "–"}` +
      (upd?.update_available ? ` · Neue Version ${upd.latest} verfügbar (HACS)` : "") +
      (mismatch ? " · Versionen passen nicht zusammen, Browser neu laden (Strg+F5)" : "") +
      (upd?.check_failed ? " · Prüfung nicht möglich" : "");
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = { ...CONFIG_DEFAULTS, ...this._config };
    this._renderColors();
  }

  _renderColors() {
    const host = this.querySelector(".nme-colorrows");
    const keys = [...Object.keys(COLOR_CONFIG_KEYS).map((k) => `color_${k}`), ...Object.values(CATEGORY_ICON_COLOR_KEYS)];
    host.innerHTML = keys
      .map((k) => {
        const v = sanitizeColor(this._config[k]);
        const hex = /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000";
        return `<div class="nme-row"><span>${esc(k)}</span><input type="color" data-k="${k}" value="${hex}"><input type="text" data-k="${k}" value="${esc(v)}" placeholder="Theme"></div>`;
      })
      .join("");
    host.querySelectorAll("input").forEach((input) =>
      input.addEventListener("change", () => {
        const config = { ...this._config };
        const value = sanitizeColor(input.value);
        if (value) config[input.dataset.k] = value;
        else delete config[input.dataset.k];
        this._changed(config);
        this._renderColors();
      })
    );
  }
}

if (!customElements.get("notizen-manager-card")) customElements.define("notizen-manager-card", NotizenManagerCard);
if (!customElements.get("notizen-manager-card-editor")) customElements.define("notizen-manager-card-editor", NotizenManagerCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "notizen-manager-card")) {
  window.customCards.push({
    type: "notizen-manager-card",
    name: "Notizen Manager",
    description: "Notizen, Listen und Tags aus Google Notizen ansehen, bearbeiten und abhaken.",
    preview: false,
    documentationURL: "https://github.com/Meine-smarte-Welt/notizen_manager",
  });
}
console.info(`%c NOTIZEN-MANAGER-CARD %c ${CARD_VERSION} `, "color:#fff;background:#3b6642;font-weight:700", "color:#3b6642;background:#fff");
