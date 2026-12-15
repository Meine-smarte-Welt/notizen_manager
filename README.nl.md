| [🇩🇪<br>**Deutsch**](README.md) | [🇬🇧<br>**English**](README.en.md) | 🇳🇱<br>**Nederlands** |
|:-:|:-:|:-:|

[![Abonneren op YouTube](https://img.shields.io/badge/YouTube-Abonneren-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1)
[![Facebook](https://img.shields.io/badge/Facebook-Volgen-1877F2?logo=facebook&logoColor=white)](https://www.facebook.com/meinesmartewelt)
[![Instagram](https://img.shields.io/badge/Instagram-Volgen-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/meinesmartewelt)
[![TikTok](https://img.shields.io/badge/TikTok-Volgen-000000?logo=tiktok&logoColor=white)](https://www.tiktok.com/@meinesmartewelt)
[![Blog](https://img.shields.io/badge/Blog-Lezen-3b6642)](https://meinesmartewelt.de)
[![Steunen](https://img.shields.io/badge/Steunen-Linktree-ed8c2a)](https://meinesmartewelt.de/linktree)

<img src="custom_components/notizen_manager/brand/logo.png" alt="Notizen Manager" height="80">

# Notizen Manager (Google Keep voor Home Assistant)

> Dit is een verkorte Nederlandse versie. De volledige documentatie staat in de [Duitse README](README.md).

📖 Blogbericht volgt op [meinesmartewelt.de](https://meinesmartewelt.de).

Brengt je **Google Keep**-notities naar Home Assistant: lijsten als **takenlijsten** in twee richtingen en een **eigen kaart** om notities, lijsten en **labels** te bekijken en te bewerken en items met één tik af te vinken.

> ⚠️ Google biedt **geen officiële Keep-API voor privéaccounts**. Deze integratie gebruikt de onofficiële API van de Android-app via [gkeepapi](https://github.com/kiwiz/gkeepapi). Google kan die op elk moment wijzigen.

> ℹ️ **Opvolger van “Google Notizen Sync” 1.0.0.** Het domein is nu `notizen_manager`; Home Assistant ziet dat als **nieuwe integratie**: Google Notizen Sync verwijderen, Notizen Manager installeren en opnieuw instellen (nieuw token). Entiteits-ID’s, gebeurtenissen en acties veranderen.

## Functies

- **Eigen kaart** met Notities, Lijsten, Labels, Prullenbak en Instellingen: afvinken met een tik, titels, teksten en items bewerken, labels toewijzen, labels aanmaken/hernoemen/verwijderen, kleur, vastmaken, archiveren, notities en lijsten aanmaken, naar prullenbak, terugzetten of definitief verwijderen uit de prullenbak. Zoeken, sorteren, labelfilter, statuschips.
- Elke gekozen lijst wordt een **taken-entiteit** met attribuut `labels`.
- Wijzigingen uit Home Assistant gaan direct naar Google; wijzigingen uit de app worden opgevraagd (standaard 5 minuten, 1–60) of met `notizen_manager.sync_now`.
- Koppeling met bestaande takenlijsten, lijst aanmaken, gebeurtenissen `notizen_manager_item_added` / `notizen_manager_item_completed`, sensoren, diagnose, meerdere accounts.
- **Bevestigd:** aanmelden met OAuth-token, synchronisatie van lijsten, versiemelding en afvinken voor niet-beheerders. **Al het andere is experimenteel** en oranje gemarkeerd in de kaart, zie [EXPERIMENTELL.md](EXPERIMENTELL.md) (Duits). Ga met de muis over “Experimenteel” (of tik) en geef ✓ of ✕.

<img src="docs/images/karte-listen.webp" alt="Kaart, categorie lijsten met selectievakjes (testgegevens)" width="420">

## Installatie en instellen

Home Assistant 2025.6+. HACS → aangepaste repository `https://github.com/Meine-smarte-Welt/notizen_manager` (type Integratie), of kopieer `custom_components/notizen_manager` handmatig. Herstart, daarna Instellingen → Apparaten & diensten → Integratie toevoegen → **Notizen Manager**. De kaart wordt automatisch als resource toegevoegd (YAML-dashboards: `/notizen_manager_files/notizen-manager-card.js?v=1.1.0` als module toevoegen).

**Token:** open een privévenster, ga naar `https://accounts.google.com/EmbeddedSetup`, meld je aan en klik op **Ik ga akkoord** (de pagina kan blijven laden). Druk op **F12** → Toepassing/Opslag → Cookies → `https://accounts.google.com`, kopieer de waarde van **`oauth_token`** (begint met `oauth2_4/`) en plak die binnen enkele minuten. Een master-token (`aas_et/…`) kan direct worden ingevoerd. Het geeft volledige toegang tot je Google-account en wordt alleen in Home Assistant opgeslagen.

## Kaart

```yaml
type: custom:notizen-manager-card
default_tab: lists
```

Opties: `entry_id`, `title`, `show_title`, `show_icon`, `show_notes`, `show_lists`, `show_labels`, `show_trash`, `show_settings`, `default_tab`, `show_stats`, `show_search`, `show_filter_bar`, `default_sort` (`edited`, `title`, `open`), `show_preview`, `show_checked`, `show_archived`, `max_rows`, `zoom`, `read_only`, kleuren `color_*` (zie Duitse README).

Alleen beheerders kunnen wijzigen. Met de optie “Afvinken in de kaart ook voor niet-beheerders” kan iedereen afvinken.

## Privacy

Verbindingen gaan naar Google en naar `api.github.com` (versiecontrole elke 12 uur). Feedbackknoppen sturen alleen project, versie, functie en Home Assistant-versie, en pas na een klik op “Verzenden”. De feedbackpagina laadt pas na een klik.

## Bekende beperkingen

Geen officiële API · wijzigingen uit de app komen bij de volgende opvraging · kaart, bewerken, labels en prullenbak alleen getest met een gesimuleerde API en testgegevens in de browser · afbeeldingen, herinneringen, medewerkers en subitems worden niet bewerkt · ✕-feedback verbergt de badge niet · Nederlandse teksten niet door moedertaalsprekers gecontroleerd.

## Meine smarte Welt

[YouTube](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1) · [Facebook](https://www.facebook.com/meinesmartewelt) · [Instagram](https://www.instagram.com/meinesmartewelt) · [TikTok](https://www.tiktok.com/@meinesmartewelt) · [GitHub](https://github.com/Meine-smarte-Welt) · [Blog](https://meinesmartewelt.de) · [Tickets](https://meinesmartewelt.de/meine-tickets) · [Steunen](https://meinesmartewelt.de/linktree) · Feedback: [feedback.meinesmartewelt.de](https://feedback.meinesmartewelt.de/). Alle functies werken zonder abonnement, volgen of donatie.

## Versiegeschiedenis

| Versie | Wijzigingen |
|---|---|
| **1.1.0** | Categorie prullenbak (bekijken, terugzetten, definitief verwijderen), nieuw groen logo, versiemelding en afvinken voor niet-beheerders bevestigd |
| 1.0.0 | Notizen Manager: nieuw domein, eigen kaart, bewerken en afvinken in de kaart, labels uit Google Keep, updatemelding, Nederlands |

Controlesommen: zie de [Duitse README](README.md#datei-integrität).

## Licentie

MIT. Google Keep is een handelsmerk van Google LLC. Deze integratie is geen product van Google.
