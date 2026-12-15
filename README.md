| 🇩🇪<br>**Deutsch** | [🇬🇧<br>**English**](README.en.md) | [🇳🇱<br>**Nederlands**](README.nl.md) |
|:-:|:-:|:-:|

[![YouTube abonnieren](https://img.shields.io/badge/YouTube-Abonnieren-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1)
[![Facebook](https://img.shields.io/badge/Facebook-Folgen-1877F2?logo=facebook&logoColor=white)](https://www.facebook.com/meinesmartewelt)
[![Instagram](https://img.shields.io/badge/Instagram-Folgen-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/meinesmartewelt)
[![TikTok](https://img.shields.io/badge/TikTok-Folgen-000000?logo=tiktok&logoColor=white)](https://www.tiktok.com/@meinesmartewelt)
[![Blog](https://img.shields.io/badge/Blog-Lesen-3b6642)](https://meinesmartewelt.de)
[![Unterstützen](https://img.shields.io/badge/Unterst%C3%BCtzen-Linktree-ed8c2a)](https://meinesmartewelt.de/linktree)

<img src="custom_components/notizen_manager/brand/logo.png" alt="Notizen Manager" height="80">

# Notizen Manager

📖 Blogbeitrag folgt auf [meinesmartewelt.de](https://meinesmartewelt.de).

Bringt deine **Google Notizen** (Google Keep) nach Home Assistant: Listen als **Todo-Listen** in beide Richtungen und dazu eine **eigene Karte**, in der du Notizen, Listen und **Tags** ansiehst, bearbeitest und Einträge mit einem Fingertipp abhakst.

<p>
  <a href="https://my.home-assistant.io/redirect/hacs_repository/?owner=Meine-smarte-Welt&amp;repository=notizen_manager&amp;category=integration"><img src="https://my.home-assistant.io/badges/hacs_repository.svg" alt="Repository in Home Assistant öffnen" height="32"></a>
</p>

![Version](https://img.shields.io/badge/Version-1.1.0-blue)
![HACS](https://img.shields.io/badge/HACS-Custom-orange)

> ⚠️ **Wichtig vorab:** Google bietet für private Konten **keine offizielle Schnittstelle** zu Google Notizen. Diese Integration nutzt die inoffizielle Schnittstelle der Android-App über die Bibliothek [gkeepapi](https://github.com/kiwiz/gkeepapi). Das funktioniert seit Jahren, Google kann es aber jederzeit ändern.

> ℹ️ **Nachfolger von „Google Notizen Sync“ 1.0.0.** Die Domain heißt jetzt `notizen_manager`. Home Assistant sieht das als **neue Integration**: Google Notizen Sync entfernen, Notizen Manager installieren und neu einrichten (neuer Token). Entitäts-IDs, Ereignisnamen (`notizen_manager_…`) und Aktionen (`notizen_manager.sync_now`) ändern sich, Automationen bitte anpassen.

---

## Funktionsumfang

- **Eigene Karte** mit den Kategorien Notizen, Listen, Tags, Papierkorb und Einstellungen.
  - **Abhaken** per Fingertipp direkt in der Liste, erledigte Einträge ein- und ausblendbar.
  - **Bearbeiten:** Titel und Text von Notizen, Einträge hinzufügen, umbenennen und löschen.
  - **Tags (Labels) aus Google Notizen:** als Filter, je Notiz zuweisen und entfernen, Tags anlegen, umbenennen und löschen.
  - Farbe, Anheften und Archivieren wie in Google Notizen, Notiz oder Liste neu anlegen, Notiz in den Papierkorb.
  - **Papierkorb:** gelöschte Notizen und Listen ansehen, wiederherstellen oder endgültig löschen.
  - Suche, Sortierung, Status-Chips (Notizen, Listen, offene Einträge, angeheftet, archiviert).
- Jede ausgewählte Liste wird eine **Todo-Entität** (`todo.einkauf` …) mit Attribut `labels`. Funktioniert mit der normalen Todo-Karte, Assist und den `todo.*`-Aktionen.
- **Home Assistant → Google Notizen:** Änderungen gehen sofort zu Google. **Google Notizen → Home Assistant:** im eingestellten Abstand (Standard 5 Minuten, 1–60) oder sofort mit `notizen_manager.sync_now`.
- **Kopplung mit vorhandenen Todo-Listen** (z. B. der HA-Einkaufsliste), Liste anlegen, Ereignisse, Sensoren, anonymisierte Diagnose, mehrere Konten.

**Geprüft:** Anmeldung mit OAuth-Token und Abgleich der Listen als Todo-Listen (bestätigt am 15.12.2026), Hinweis auf neue Version und Abhaken für Nicht-Administratoren (Rückmeldung „funktioniert“ zu 1.0.0). **Alles andere ist experimentell** und in der Karte orange gekennzeichnet, siehe [EXPERIMENTELL.md](EXPERIMENTELL.md). Funktioniert etwas bei dir? Fahr in der Karte über „Experimentell“ (am Handy antippen) und gib mit ✓ oder ✕ Rückmeldung.

## Neu in 1.1.0

- **Kategorie Papierkorb** in der Karte: gelöschte Notizen und Listen ansehen, wiederherstellen oder endgültig löschen (zwei Klicks). Experimentell.
- **Neues Logo** im grünen Stil von „Meine smarte Welt“.
- Hinweis auf neue Version und Abhaken für Nicht-Administratoren sind jetzt **geprüft**, die Experimentell-Kennzeichnung entfällt.

Was 1.0.0 gebracht hat, steht in der [Versionshistorie](#versionshistorie).

## Bilder

Screenshots zeigen 1.1.0 mit **Testdaten** im Browser (ohne Home-Assistant-Symbole, in Home Assistant erscheinen dort die Icons).

<img src="docs/images/karte-listen.webp" alt="Karte, Kategorie Listen mit Kontrollkästchen" width="420"> <img src="docs/images/karte-popup.webp" alt="Bearbeiten einer Liste im Fenster" width="420">

## Voraussetzungen

- Home Assistant 2025.6 oder neuer
- Ein Google-Konto mit Google Notizen
- Ein Token (siehe [Token erzeugen](#token-erzeugen)), **kein** Passwort, **kein** App-Passwort

## Installation

**HACS:** Knopf oben „Repository in Home Assistant öffnen“ oder in HACS → ⋮ → Benutzerdefinierte Repositories → `https://github.com/Meine-smarte-Welt/notizen_manager`, Typ „Integration“. Installieren, Home Assistant neu starten.

**Manuell:** Ordner `custom_components/notizen_manager` nach `config/custom_components/` kopieren, neu starten.

Die Karte wird automatisch als Dashboard-Ressource eingetragen (`/notizen_manager_files/notizen-manager-card.js`). Im YAML-Modus der Dashboards trägst du sie selbst als Modul ein.

## Token erzeugen

Google lässt eine Anmeldung mit Passwort für diese Schnittstelle nicht mehr zu. Du brauchst einen **OAuth-Token**, den die Integration einmalig in einen dauerhaften Master-Token tauscht. Das geht am Computer mit einem normalen Browser, ohne Docker:

1. Am besten ein **privates Fenster** öffnen (Chrome, Edge oder Firefox).
2. `https://accounts.google.com/EmbeddedSetup` aufrufen und mit dem Google-Konto anmelden, dessen Notizen du synchronisieren willst.
3. Den Nutzungsbedingungen mit **„Ich stimme zu“** zustimmen. Danach dreht sich die Seite oft endlos oder bleibt leer – **das ist normal**.
4. Entwicklertools öffnen (**F12**) → Reiter **Anwendung** (Chrome/Edge) bzw. **Web-Speicher** (Firefox) → **Cookies** → `https://accounts.google.com`.
5. Das Cookie **`oauth_token`** suchen und den Wert kopieren. Er beginnt mit `oauth2_4/`.
6. **Innerhalb weniger Minuten** in Home Assistant bei der Einrichtung in das Feld „Token“ einfügen. Der Token ist nur kurz gültig und nur einmal verwendbar. Klappt es nicht, Schritte 1–6 wiederholen.

Hast du bereits einen **Master-Token** (beginnt mit `aas_et/`, z. B. aus einem anderen Werkzeug), kannst du den direkt einfügen.

> 🔐 Der Master-Token gibt vollen Zugriff auf dein Google-Konto. Er wird nur in Home Assistant gespeichert (`.storage/core.config_entries`) und nicht weitergegeben. Gib ihn niemandem und lade keine Backups mit ihm öffentlich hoch. Hast du 2‑Faktor-Anmeldung aktiv, funktioniert das Verfahren trotzdem.

## Einrichtung

1. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Notizen Manager**.
2. E-Mail-Adresse und Token eingeben.
3. Listen wählen, die als Todo-Liste erscheinen sollen. In der Karte siehst du unabhängig davon alle Notizen und Listen.

## Einstellungen (Optionen)

Einstellungen → Geräte & Dienste → Notizen Manager → **Konfigurieren**. Oben stehen Version und Update-Hinweis.

| Option | Bedeutung |
|---|---|
| Listen als Todo-Liste | Welche Listen als Todo-Entität erscheinen |
| Abfrage alle … min | Wie oft Änderungen aus der App geholt werden (1–60, Standard 5) |
| Neue Einträge oben einfügen | Sonst unten (gilt auch für die Karte) |
| Abhaken in der Karte auch für Nicht-Administratoren | Standard aus. Alles andere bleibt Administratoren vorbehalten (experimentell) |
| Neue Liste anlegen | Titel eingeben → leere Liste in Google Notizen (experimentell) |
| Kopplung (2. Seite) | Je Liste optional eine vorhandene HA-Todo-Liste (experimentell) |

Neu anmelden: ⋮ → **Neu konfigurieren**. Lehnt Google den Token ab, fragt Home Assistant von selbst nach einem neuen.

**Kopplung mit vorhandenen Todo-Listen:** Verglichen wird über den Text (Groß-/Kleinschreibung egal). Neu, gelöscht und abgehakt wird auf die andere Seite übertragen. Beim ersten Abgleich wird nur ergänzt, nichts gelöscht. Ändern beide Seiten denselben Eintrag zwischen zwei Abfragen, gewinnt Google Notizen.

## Die Karte

Dashboard bearbeiten → Karte hinzufügen → **Notizen Manager**. Oder per YAML:

```yaml
type: custom:notizen-manager-card
title: Notizen Manager
default_tab: lists
show_archived: false
```

Aufbau: Kopf (Logo, Name, Version, Update-Hinweis) · Status-Chips · Reiter **Notizen**, **Listen**, **Tags**, **Papierkorb**, **Einstellungen** · Suche, Sortierung und Tag-Filter. Ein Tipp auf eine Notiz oder einen Listentitel öffnet das Fenster mit den Bereichen Inhalt, Einträge, Tags, Darstellung, Informationen und Entfernen. Einträge speichern beim Verlassen des Feldes oder mit Enter; Titel und Text mit „Speichern“. Löschen, Papierkorb und endgültiges Löschen brauchen einen zweiten Klick. Im Reiter Papierkorb holst du Notizen mit „Wiederherstellen“ zurück; Google Notizen leert den Papierkorb nach 7 Tagen von selbst.

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `entry_id` | erstes Konto | Bei mehreren Google-Konten |
| `title`, `show_title`, `show_icon` | `Notizen Manager`, an, an | Kopfzeile (leerer Titel = keine Überschrift) |
| `show_notes`, `show_lists`, `show_labels`, `show_trash`, `show_settings` | an | Kategorien einzeln ein/aus (eine bleibt immer sichtbar) |
| `default_tab` | `notes` | Start-Kategorie (`notes`, `lists`, `labels`, `trash`, `settings`) |
| `show_stats`, `show_search`, `show_filter_bar` | an | Status-Chips, Suche, Tag-Filter |
| `default_sort` | `edited` | `edited`, `title`, `open` |
| `show_preview`, `show_checked`, `show_archived` | an, an, aus | Textvorschau, erledigte Einträge einblendbar, Archiv immer zeigen |
| `max_rows` | `0` | Höchstens so viele Notizen/Listen (0 = alle) |
| `zoom` | `100` | Skalierung in Prozent (50–200) |
| `read_only` | aus | Blendet alle Bedienelemente zum Ändern aus |

### Farben

Alle Farben sind je Karte einstellbar (Editor → „Farben“), leer = Theme. Erlaubt sind Hex, `rgb()`, `hsl()` und `var(--…)`.

| Schlüssel | Wirkung |
|---|---|
| `color_tab_active` | Aktiver Reiter, Hauptknöpfe, Kontrollkästchen |
| `color_success`, `color_warning`, `color_error`, `color_info` | Statusfarben |
| `color_row_icon` | Alle Zeilensymbole (überschreibt die Kategorie-Farben) |
| `color_live_banner` | Reserviert für Hinweise |
| `color_icon_notes`, `color_icon_lists`, `color_icon_labels`, `color_icon_trash`, `color_icon_settings` | Symbolfarbe je Kategorie |

Die Farben aus Google Notizen erscheinen als farbiger Streifen links an Notiz bzw. Liste.

## Aktionen (Services)

| Aktion | Wirkung |
|---|---|
| `notizen_manager.sync_now` | Sofort abgleichen (optional `entry_id`) |
| `notizen_manager.create_list` | Neue Liste anlegen (`title`, optional `entry_id`), experimentell |
| `todo.add_item`, `todo.update_item`, `todo.remove_item`, `todo.get_items` | Wie bei jeder Todo-Liste |

Die Karte spricht über die WebSocket-Befehle `notizen_manager/subscribe`, `notizen_manager/action`, `notizen_manager/check_update` und `notizen_manager/info` mit der Integration.

## Ereignisse

| Ereignis | Daten |
|---|---|
| `notizen_manager_item_added` | `list`, `list_id`, `item`: neuer, offener Eintrag |
| `notizen_manager_item_completed` | `list`, `list_id`, `item`: Eintrag wurde abgehakt |

Gilt für die als Todo-Liste gewählten Listen. Beim Start werden keine Ereignisse ausgelöst. Die Karte zeigt unter Einstellungen → Ereignisse zusätzlich ein Protokoll seit dem Start. Beispiele: [examples/automationen.yaml](examples/automationen.yaml).

## Sensoren

| Sensor | Inhalt |
|---|---|
| Offene Einträge | Summe offener Einträge der gewählten Listen; Attribute: je Liste, Kopplungen, Anzahl Notizen, Tags, Version, experimentelle Funktionen |
| Letzter Abgleich | Zeitpunkt des letzten erfolgreichen Abgleichs (Diagnose) |

Todo-Entitäten haben die Attribute `keep_list_id` und `labels` (Namen der Tags).

## Versionsanzeige und Update-Hinweis

Die Integration fragt beim Start und alle 12 Stunden `api.github.com` nach dem neuesten Release. Die Version steht in der Karte (Kopf und Einstellungen → App-Version, mit „Jetzt prüfen“ und „Release ansehen“), oben im Karten-Editor und im Optionen-Dialog. Gibt es eine neue Version oder passen Karte und Integration nicht zusammen (alter Browser-Cache), wird das orange hervorgehoben.

## Sicherheit und Datenschutz

- Verbindungen gehen zu Google (Anmeldung und Notizen) und zu `api.github.com` (Versionsprüfung, ohne Daten von dir). Der Token bleibt in Home Assistant.
- **Ändern in der Karte nur für Administratoren.** Abhaken kann per Option für alle freigegeben werden. Eingaben werden in der Integration geprüft (Länge, Farbe, Aktion), alle Texte in der Karte maskiert.
- Im Speicher `.storage/notizen_manager.<id>` liegt ein Zwischenstand deiner Notizen. Er wird beim Entfernen der Integration gelöscht.
- Die Diagnose enthält keine Texte, Titel, Adressen oder Tokens.
- Rückmeldungen: Das grüne ✓, das rote ✕ und „Rückmeldung geben“ / „Wunsch vorschlagen“ senden erst nach deinem Klick auf „Senden“. Das Fenster lädt die Seite `feedback.meinesmartewelt.de` erst nach einem Klick. Es werden nur Projekt, Version, Funktion und Home-Assistant-Version übertragen, keine Namen, Entitäten oder Notizen. Persönliche Hilfe: [meine Tickets](https://meinesmartewelt.de/meine-tickets).

## Bekannte Einschränkungen

- **Keine offizielle Schnittstelle:** Google kann sie jederzeit ändern oder sperren.
- **Nicht sofort aus der App:** Änderungen aus der App kommen mit der nächsten Abfrage.
- **Ungeprüft:** Karte, Bearbeiten, Tags, Farbe, Anheften, Archivieren, Papierkorb (Kategorie, Wiederherstellen, endgültig Löschen) und alles in [EXPERIMENTELL.md](EXPERIMENTELL.md) wurde nur gegen eine simulierte Schnittstelle und im Browser mit Testdaten geprüft, nicht mit einem echten Google-Konto.
- Bilder, Zeichnungen, Erinnerungen, Mitbearbeiter und Untereinträge (eingerückt) werden nicht bearbeitet; Untereinträge erscheinen flach.
- „In Google Notizen öffnen“ springt nur in der Web-App direkt zur Notiz.
- Rückmeldung mit ✕ blendet das Badge nicht aus, weil die Feedback-Seite das Absenden nicht an die Karte meldet. Nach ✓ verschwindet es (je Benutzer und Version).
- Konflikte zwischen zwei Abfragen können eine Änderung verlieren. Doppelte Texte gelten bei der Kopplung als ein Eintrag.
- Übersetzungen Englisch und Niederländisch nicht von Muttersprachlern geprüft; README auf Englisch und Niederländisch gekürzt.

## Fehlerbehebung

- *„Google hat das Token abgelehnt“* → neuen OAuth-Token holen (nur wenige Minuten und einmal gültig).
- *Karte nicht gefunden* → Browser neu laden (Strg+F5); im YAML-Modus Ressource `/notizen_manager_files/notizen-manager-card.js?v=1.1.0` (Modul) eintragen.
- *Knöpfe fehlen in der Karte* → Du bist kein Administrator oder `read_only` ist an.
- Debug-Protokoll:

```yaml
logger:
  logs:
    custom_components.notizen_manager: debug
    gkeepapi: info
```

## Meine smarte Welt

[YouTube](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1) · [Facebook](https://www.facebook.com/meinesmartewelt) · [Instagram](https://www.instagram.com/meinesmartewelt) · [TikTok](https://www.tiktok.com/@meinesmartewelt) · [GitHub](https://github.com/Meine-smarte-Welt) · [Blog](https://meinesmartewelt.de) · [Ticketsystem](https://meinesmartewelt.de/meine-tickets) · [Unterstützen](https://meinesmartewelt.de/linktree)

Folgen unterstützt meine Arbeit. Alle Funktionen bleiben ohne Abo, Folgen oder Spende nutzbar. Rückmeldung oder Wunsch: [feedback.meinesmartewelt.de](https://feedback.meinesmartewelt.de/).

## Versionshistorie

| Version | Änderungen |
|---|---|
| **1.1.0** | Kategorie Papierkorb (ansehen, wiederherstellen, endgültig löschen), neues grünes Logo, Versionshinweis und Abhaken für Nicht-Administratoren geprüft |
| 1.0.0 | Notizen Manager: neue Domain `notizen_manager`, eigene Karte (Notizen, Listen, Tags, Einstellungen), Bearbeiten und Abhaken in der Karte, Tags aus Google Notizen, Update-Hinweis, Niederländisch |
| 1.0.0 (Google Notizen Sync) | Vorgänger: Listen als Todo-Listen in beide Richtungen, Kopplung, Liste anlegen, Ereignisse, Sensoren, Diagnose |

## Datei-Integrität

Jede `.py`-, `.js`- und `.yaml`-Datei trägt in Zeile 1 die SHA256-Prüfsumme ihres restlichen Inhalts (`tail -n +2 datei.py | sha256sum`). JSON-Dateien (gesamte Datei):

| Datei | SHA256 |
|---|---|
| `custom_components/notizen_manager/icons.json` | `453bf0caade4543f20c85d8f704632694b469167f58ead259f6609cfbe10c492` |
| `custom_components/notizen_manager/manifest.json` | `2adedfd66445b18ce42375373a6b2dcbe3c8c000c469c2ed643b3145059ebaf5` |
| `custom_components/notizen_manager/strings.json` | `9c475d7bb9f478b1a8480ac7e3ce760390a5536370ecaf1a24dc8b095e02262a` |
| `custom_components/notizen_manager/translations/de.json` | `9c475d7bb9f478b1a8480ac7e3ce760390a5536370ecaf1a24dc8b095e02262a` |
| `custom_components/notizen_manager/translations/en.json` | `0663fa9cc4746f1bd571c51806224d957886db2609f04a58ffdfe6c85614ff20` |
| `custom_components/notizen_manager/translations/nl.json` | `8af6e1e54bfea35141ce5e48b0144737b5c201495e51816082f20f38e9695456` |

## Lizenz

MIT, siehe [LICENSE](LICENSE). Google Notizen und Google Keep sind Marken von Google LLC. Diese Integration ist kein Produkt von Google.
