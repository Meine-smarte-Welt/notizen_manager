| [🇩🇪<br>**Deutsch**](README.md) | 🇬🇧<br>**English** | [🇳🇱<br>**Nederlands**](README.nl.md) |
|:-:|:-:|:-:|

[![Subscribe on YouTube](https://img.shields.io/badge/YouTube-Subscribe-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1)
[![Facebook](https://img.shields.io/badge/Facebook-Follow-1877F2?logo=facebook&logoColor=white)](https://www.facebook.com/meinesmartewelt)
[![Instagram](https://img.shields.io/badge/Instagram-Follow-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/meinesmartewelt)
[![TikTok](https://img.shields.io/badge/TikTok-Follow-000000?logo=tiktok&logoColor=white)](https://www.tiktok.com/@meinesmartewelt)
[![Blog](https://img.shields.io/badge/Blog-Read-3b6642)](https://meinesmartewelt.de)
[![Support](https://img.shields.io/badge/Support-Linktree-ed8c2a)](https://meinesmartewelt.de/linktree)

<img src="custom_components/notizen_manager/brand/logo.png" alt="Notizen Manager" height="80">

# Notizen Manager (Google Keep for Home Assistant)

> This is a shortened English version. The complete documentation is the [German README](README.md).

📖 Blog post coming on [meinesmartewelt.de](https://meinesmartewelt.de).

Brings your **Google Keep** notes into Home Assistant: lists as **to-do lists** in both directions, plus an **own card** to view and edit notes, lists and **tags** and to check items with one tap.

> ⚠️ Google offers **no official Keep API for personal accounts**. This integration uses the unofficial API of the Android app via [gkeepapi](https://github.com/kiwiz/gkeepapi). Google can change it at any time.

> ℹ️ **Successor of “Google Notizen Sync” 1.0.0.** The domain is now `notizen_manager`, which Home Assistant treats as a **new integration**: remove Google Notizen Sync, install Notizen Manager and set it up again (new token). Entity IDs, event names and actions change.

## Features

- **Own card** with the categories Notes, Lists, Tags, Trash and Settings: check items with a tap, edit titles, texts and items, assign tags, create/rename/delete tags, color, pin, archive, create notes and lists, move to trash, restore or delete forever from the trash. Search, sort, tag filter, status chips.
- Every selected list becomes a **to-do entity** with attribute `labels`.
- Changes from Home Assistant are sent immediately; changes from the app are polled (default 5 minutes, 1–60) or fetched with `notizen_manager.sync_now`.
- Linking with existing to-do lists, create list, events `notizen_manager_item_added` / `notizen_manager_item_completed`, sensors, diagnostics, several accounts.
- **Confirmed:** sign-in with OAuth token, list sync, version notice and checking for non-administrators. **Everything else is experimental**, marked orange in the card, see [EXPERIMENTELL.md](EXPERIMENTELL.md) (German). Hover (or tap) “Experimental” and send ✓ or ✕.

<img src="docs/images/karte-listen.webp" alt="Card, lists category with checkboxes (test data)" width="420">

## Installation and setup

Home Assistant 2025.6+. HACS → custom repository `https://github.com/Meine-smarte-Welt/notizen_manager` (type Integration), or copy `custom_components/notizen_manager` manually. Restart, then Settings → Devices & services → Add integration → **Notizen Manager**. The card resource is registered automatically (YAML dashboards: add `/notizen_manager_files/notizen-manager-card.js?v=1.1.0` as module).

**Token:** open a private window, go to `https://accounts.google.com/EmbeddedSetup`, sign in and click **I agree** (the page may spin forever). Press **F12** → Application/Storage → Cookies → `https://accounts.google.com`, copy the value of **`oauth_token`** (starts with `oauth2_4/`) and paste it within a few minutes. A master token (`aas_et/…`) can be entered directly. It grants full access to your Google account and is only stored in Home Assistant.

## Card

```yaml
type: custom:notizen-manager-card
default_tab: lists
```

Options: `entry_id`, `title`, `show_title`, `show_icon`, `show_notes`, `show_lists`, `show_labels`, `show_trash`, `show_settings`, `default_tab`, `show_stats`, `show_search`, `show_filter_bar`, `default_sort` (`edited`, `title`, `open`), `show_preview`, `show_checked`, `show_archived`, `max_rows`, `zoom`, `read_only`, colors `color_*` (see German README).

Only administrators can make changes. The option “Allow non-administrators to check items” lets everyone check items.

## Privacy

Connections go to Google and to `api.github.com` (version check every 12 hours). Feedback buttons send only project, version, feature and Home Assistant version, and only after you click “Send”. The feedback page loads only after a click.

## Known limitations

No official API · app changes arrive with the next poll · card, editing, tags and trash are only tested against a simulated API and in a browser with test data · images, reminders, collaborators and sub-items are not edited · ✕ feedback does not hide the badge · English and Dutch texts not checked by native speakers.

## Meine smarte Welt

[YouTube](https://www.youtube.com/@meinesmartewelt?sub_confirmation=1) · [Facebook](https://www.facebook.com/meinesmartewelt) · [Instagram](https://www.instagram.com/meinesmartewelt) · [TikTok](https://www.tiktok.com/@meinesmartewelt) · [GitHub](https://github.com/Meine-smarte-Welt) · [Blog](https://meinesmartewelt.de) · [Tickets](https://meinesmartewelt.de/meine-tickets) · [Support](https://meinesmartewelt.de/linktree) · Feedback: [feedback.meinesmartewelt.de](https://feedback.meinesmartewelt.de/). All features work without subscribing, following or donating.

## Version history

| Version | Changes |
|---|---|
| **1.1.0** | Trash category (view, restore, delete forever), new green logo, version notice and checking for non-administrators confirmed |
| 1.0.0 | Notizen Manager: new domain, own card, editing and checking in the card, Google Keep tags, update notice, Dutch |

File checksums: see the [German README](README.md#datei-integrität).

## License

MIT. Google Keep is a trademark of Google LLC. This integration is not a Google product.
