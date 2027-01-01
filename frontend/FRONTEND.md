# Sikkha-Setu frontend

HTML5, CSS3, Bootstrap 5 (CSS only), vanilla JavaScript, Chart.js. No build step.

## Current status

This is a frontend demonstration, **not production ready**.
- All data comes from a mock API in the browser with sample data.
- Sign-in is a demonstration, not production authentication.
- The frontend is not connected to the backend yet. Phase 1 of the PHP backend (accounts and roles) is in `backend/`.
- Bootstrap, Chart.js and Google Fonts load from CDNs and need internet access.
- Firefox, Safari, physical touch devices and screen readers are unverified.

Test evidence and known issues are in `VERIFICATION.md`.

## Run

Double-click `index.html`, or serve the folder over HTTP (needed later for the PHP API). From the repository root:

    php -S localhost:8000 -t frontend

Open http://localhost:8000/. Sample logins are in `js/mock/seed.js`; the sign-in page has a "Fill sample login" button.

The scripts are plain `<script defer>` files, not ES modules, because browsers block modules on `file://` and the pages came up blank. Each file registers itself as `SS['folder/name']`. When you add a file, add its tag to every HTML page that needs it, after the files it depends on.

## Mock and real API

`js/config.js`: `USE_MOCK = true` runs `js/mock/server.js` in the browser. Set it to `false` once the PHP API in `API.md` exists. The mock is not secure and holds answer keys in the browser; it is for development only.

## Layout

    js/core    router and guard (shell.js), API client, safe HTML templates, forms, dialog, toast, logo and chart parts (parts.js)
    js/ui      the ten interaction modules
    js/student, js/admin, js/pages    screens
    css        base.css, app.css, interactions.css

Use the `html` template tag for all markup: it escapes every value. Use `String(flag)` for ARIA true/false values (a bare `false` renders as empty).

## Signature interaction keywords

| # | Keyword | Module | Used in |
|---|---|---|---|
| 01 | Search Expand | ui/search-expand.js | Top bar of both workspaces; `/`, Ctrl/Cmd+K, arrows, Enter, Escape |
| 02 | Skeleton Handoff | ui/skeleton.js | Every workspace route; skipped when data arrives within 120 ms |
| 03 | Tab Pill Glide | ui/tab-pill.js | My Skills, assessments, guide, teammates, profile, student record, matching settings, resources |
| 04 | Toggle Squash | ui/toggle-squash.js | Notification preferences, matching opt-in and visibility, admin matching switch |
| 05 | Origin-Aware Menu | ui/origin-menu.js | Account menu, student row actions |
| 06 | Magnetic Button | ui/magnetic-button.js | `data-magnetic` primary buttons; mouse only |
| 07 | Button to Progress | ui/button-progress.js | Sign-in, saves, quiz submit, requests, admin actions |
| 08 | Velocity Tilt | ui/velocity-tilt.js | Learning, assessment, teammate and stat cards; off below 768 px |
| 09 | Hold to Confirm | ui/hold-to-confirm.js | Admin delete, deactivate, reset; keyboard opens a dialog |
| 10 | Liquid Heart | ui/liquid-heart.js | Favourite paths, bookmark resources |

Button to Progress shows an indeterminate bar, because a normal request reports no percentage. `setProgress(0..1)` is available for tasks that can measure it; none do yet.

## Decisions to confirm

- Minimum quiz score per target: Beginner 40, Intermediate 70, Advanced 85 (`MIN_SCORE`). AGENTS.md does not define this.
- Favourites, bookmarks and notification preferences are new; they need database tables.
- Colours are the six approved tokens plus a deeper navy (#0F2A4A), a pale gold, red (#A8321F) for errors and green (#1E6B45) for success.
- Fonts (Nunito Sans, Source Sans 3) load from Google Fonts.
- The logo file is unchanged; CSS only frames out its empty margins (`.logo` in css/base.css).

## Not done

- No automated tests in the repository.
- Registrations and password changes work only in the tab that made them: password hashes are kept in sessionStorage, never localStorage. After the tab closes, a registered user creates the account again with the same email; saved progress is kept.
- Bootstrap, Chart.js and fonts load from a CDN without integrity hashes; copy them locally before an offline demo.
- Not checked: Firefox, Safari, a physical touch device, a screen reader, Lighthouse.
