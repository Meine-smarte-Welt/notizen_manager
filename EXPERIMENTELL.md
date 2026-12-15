# Experimentelle Funktionen – Notizen Manager

Stand: 15.12.2026 · Version: 1.1.0

Diese Funktionen sind **noch nicht bestätigt**. Sie sind aktiv und in der Karte mit dem Badge „Experimentell“ gekennzeichnet (Einstellungen → Experimentelle Funktionen listet alle).
Funktioniert eine davon bei dir (oder nicht)? Fahr in der Karte über „Experimentell“ (am Handy antippen) und wähle ✓ oder ✕, öffne ein Issue: https://github.com/Meine-smarte-Welt/notizen_manager/issues oder schreib an https://feedback.meinesmartewelt.de/

## Offen (noch zu prüfen)

| Funktion | Schlüssel | Seit | Warum experimentell | Was zu prüfen ist | Community-Rückmeldungen | Status |
|---|---|---|---|---|---|---|
| Eigene Karte | `card` | 1.0.0 | neu, nur im Browser mit Testdaten geprüft | 1. Karte hinzufügen, alle vier Reiter öffnen. 2. Hell und dunkel, am Handy (360 px) ohne seitliches Scrollen. 3. Editor: Kategorien ein/aus, Start-Reiter, Farben. | – | offen |
| Einträge in der Karte abhaken | `item_check` | 1.0.0 | neu, nur simuliert | 1. Reiter Listen, Eintrag antippen. 2. In der Google-Notizen-App ist er abgehakt. 3. „erledigte anzeigen“, wieder abwählen → App zeigt ihn offen. | – | offen |
| Einträge hinzufügen, ändern, löschen | `item_edit` | 1.0.0 | neu, nur simuliert | 1. Unter einer Liste Text eingeben, Enter. 2. Im Fenster Eintrag umbenennen (Enter). 3. ✕ zweimal → gelöscht. Jeweils in der App prüfen. | – | offen |
| Titel und Text bearbeiten | `note_edit` | 1.0.0 | neu, nur simuliert | Notiz öffnen, Titel und Text ändern, „Speichern“ → App zeigt neuen Text, Umlaute und Zeilenumbrüche korrekt | – | offen |
| Notiz oder Liste anlegen | `note_create` | 1.0.0 | neu, nur simuliert | „Neue Notiz“ bzw. „Neue Liste“ mit Tag anlegen → erscheint in der App mit Tag | – | offen |
| Farbe, Anheften, Archivieren | `note_style` | 1.0.0 | neu, nur simuliert | Farbe wählen, anheften, archivieren und zurückholen → App zeigt dasselbe | – | offen |
| Kategorie Papierkorb | `trash` | 1.1.0 | neu, nur simuliert | 1. In der App eine Notiz löschen, „Jetzt abgleichen“. 2. Reiter Papierkorb zeigt sie mit Datum. 3. „Wiederherstellen“ → Notiz ist in App und Karte wieder da. | – | offen |
| Endgültig löschen | `note_delete` | 1.1.0 | neu, nur simuliert | Im Papierkorb „Endgültig löschen“ zweimal klicken → Notiz ist auch im Papierkorb der App verschwunden | – | offen |
| In den Papierkorb | `note_trash` | 1.0.0 | neu, nur simuliert | Entfernen → zweimal klicken → Notiz liegt in der App im Papierkorb und lässt sich dort wiederherstellen | – | offen |
| Tags übernehmen und filtern | `labels` | 1.0.0 | neu, nicht mit echtem Konto gelesen | 1. Reiter Tags zeigt die Labels aus der App mit Anzahl. 2. Filter zeigt die richtigen Notizen. 3. Todo-Entität hat Attribut `labels`. | – | offen |
| Tags zuweisen | `label_assign` | 1.0.0 | neu, nur simuliert | Im Fenster Tag an- und abwählen → App zeigt die Änderung | – | offen |
| Tags verwalten | `label_manage` | 1.0.0 | neu, nur simuliert | Tag anlegen, umbenennen, löschen (zwei Klicks) → App zeigt dasselbe, Notizen bleiben erhalten | – | offen |
| Einträge verschieben | `move_items` | 1.0.0 (Google Notizen Sync) | Sortierlogik nur simuliert | In der HA-Todo-Karte einen Eintrag nach oben ziehen → Reihenfolge in der App gleich | – | offen |
| Kopplung mit vorhandener Todo-Liste | `mirror` | 1.0.0 (Google Notizen Sync) | nur gegen die HA-Einkaufsliste im Test | 1. Liste mit `todo.shopping_list` koppeln. 2. Erster Abgleich ergänzt nur. 3. Abhaken und Löschen kommt jeweils an. 4. Kein Hin-und-her-Springen. | – | offen |
| Neue Liste anlegen (Optionen, Aktion) | `create_list` | 1.0.0 (Google Notizen Sync) | nicht gegen echtes Konto getestet | In den Optionen Titel eingeben → Liste in der App und als Todo-Liste | – | offen |
| Ereignisse | `events` | 1.0.0 (Google Notizen Sync) | nur simuliert | Automation auf `notizen_manager_item_added` → Eintrag in der App anlegen → Automation läuft innerhalb des Abfrageintervalls | – | offen |

## Geprüft (Historie)

| Funktion | Geprüft am | In Version | Bestätigt von |
|---|---|---|---|
| Anmeldung mit OAuth-Token (`oauth_exchange`) | 15.12.2026 | Google Notizen Sync 1.0.0, Logik übernommen | Thorsten („Anmeldung läuft sehr gut“) |
| Listen als Todo-Listen und Abgleich (`todo_lists`) | 15.12.2026 | Google Notizen Sync 1.0.0, Logik übernommen | Thorsten („Synchronisierung läuft sehr gut“) |
| Hinweis auf neue Version (`update_check`) | 15.12.2026 | 1.0.0 | Rückmeldung „funktioniert“ aus der Karte (Home Assistant 2026.12.2) |
| Abhaken für Nicht-Administratoren (`user_check`) | 15.12.2026 | 1.0.0 | Rückmeldung „funktioniert“ aus der Karte (Home Assistant 2026.12.2) |
