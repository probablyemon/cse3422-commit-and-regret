# Frontend verification report

**Status: a frontend demonstration, not production ready.** It runs on mock API data held in the browser. Authentication is a demonstration only. It is not connected to the PHP backend or MySQL yet; backend tests are described in `backend/README.md`.

Student workspace: `student-dashboard.html`. Admin workspace: `admin-dashboard.html`.

## 1. Tests executed after the two bug fixes
Run on the fixed code (`js/mock/server.js` and `js/pages/auth.js` changed on top of commit 1646fef), with the same browser and setup as described below.

| Set | `file://` | HTTP | Script errors |
|---|---|---|---|
| Bug fix checks | 11/11 | 11/11 | none |
| Student and admin journeys | 72/72 | 72/72 | none |
| Interaction checks | 15/15 | 15/15 | none |

The bug fix checks call the mock API inside the browser: selected and wanted skills cannot be deleted; an unused skill can; stored data that already had a deleted skill is repaired; a registered account explains itself after its tab closes and can be set up again with the same email, keeping its record and learning path; a duplicate email in the same tab, a sample profile's email and a deactivated account are still refused.

## Earlier run on commit 68f2890
Headless Microsoft Edge driven over the DevTools protocol, 1366 px desktop and emulated 375 px mobile. The same sets were run opened from disk (`file://`) and served by `python -m http.server`. The test scripts are local tools and are **not in the repository**, so these results cannot be re-run from a clone.

| Set | `file://` | HTTP | Script errors |
|---|---|---|---|
| Student and admin journeys | 72/72 | 72/72 | none |
| Interaction checks | 15/15 | 15/15 | none |

The journey total includes two screenshot steps that always pass, so 70 are real assertions. They cover: both sign-in forms, wrong-role credentials refused, registration, all sidebar sections, refresh keeps the session, the other dashboard refused, logout and blocked return, the main actions of each section, Hold to Confirm with a held mouse button, the "Preview Mode" wording, and no sideways scrolling at 375 px.

The 15 interaction checks are two sign-in form checks and these:

| Keyword | Checked |
|---|---|
| Search Expand | `/` opens and shows results; Escape closes |
| Skeleton Handoff | Appears on an unloaded page, then is replaced |
| Tab Pill Glide | Arrow key moves the selection |
| Toggle Squash | Switch changes state |
| Origin-Aware Menu | Opens below the trigger inside the viewport; Escape closes |
| Magnetic Button | Follows the mouse |
| Velocity Tilt | Card tilts |
| Button to Progress | Button changes state while saving |
| Liquid Heart | State kept after leaving the page |
| Hold to Confirm | Short click does not delete; full hold does |

Also run: every local `href` and `src` in the HTML files resolves (125 references), and `node --check` passes on all 29 scripts.

## 2. Documented from earlier runs (not repeated on this commit)
Done in the desktop app's built-in browser on earlier builds; the code has changed since.
- Search: Ctrl+K, arrow keys, clear button.
- Menu: closes on outside click, flips upward near the bottom edge.
- Magnetic Button resets when the pointer leaves.
- Hold to Confirm: Enter opens a dialog, Escape cancels.
- An earlier journey run scored 68/68, before the "Preview Mode" wording checks were added.

## 3. Checked by code inspection only
- Reduced motion: CSS and JavaScript checks are present; not viewed with the system setting on.
- Text is escaped by the `html` template tag, and resource links are limited to `https://`.

## 4. Not tested
- Firefox, Safari, Chrome itself, a physical phone or touch device, a screen reader, Lighthouse, a contrast audit.
- Any PHP backend or MySQL database.

## Fixed issues
Both were reproduced on commit 68f2890.
1. **Deleting a skill that students use** left "Unknown" in their profile and blocked saving. Such a skill can no longer be deleted (409), and already affected stored data is cleaned on load.
2. **A registered account was stuck after its tab closed.** Passwords are still never written to permanent storage, so the old password cannot be checked in a new tab. The sign-in page now says so, and "Create account" with the same email sets a new password and keeps the saved profile and progress.

Because of this rule, anyone using the same browser can set a new password for a preview account whose tab is closed. This is acceptable only for the mock; the PHP backend must use stored password hashes and a proper reset flow. Accounts registered before this fix are not recognised: reset the sample data to free their email.

## Limitations
- Quiz answers and sample passwords are in the browser code. The PHP backend must score quizzes on the server.
- Proficiency levels are a fixed four-step scale; admins set targets but cannot define new levels.
- An unfinished quiz draft is kept per tab and skill, not per user.
- Email notifications are a saved preference; nothing is sent.
- Project recommendations and mentor feedback (stretch scope) are not built.
- Bootstrap, Chart.js and fonts load from CDNs and need internet access. Without it, styling is degraded and charts do not draw.

## Student sections
| Section | Route | Actions |
|---|---|---|
| Overview | `#/overview` | Continue Learning, View My Skills, Start Assessment, Open Learning Guide, View Progress, Edit Profile |
| Learning Paths | `#/paths` | View details, select or change, favourite |
| My Skills | `#/skills`, `/required`, `/gap` | Add, remove, update level, save |
| Assessments | `#/assessments`, `#/quiz/:skill`, `#/result/:id` | Navigate, submit with confirmation, retake |
| Learning Guide | `#/guide` | Start, complete topic and practice, next topic, bookmark |
| My Progress | `#/progress` | Charts, history, pending topics |
| Find Teammates | `#/teammates` | Opt in or out, match details, send, cancel, accept, decline |
| Profile & Settings | `#/profile` | Edit, save, cancel, preferences, password |

## Admin sections
| Section | Route | Actions |
|---|---|---|
| Overview | `#/overview` | Quick actions, reset sample data |
| Manage Students | `#/students` | Search, filters, details, activate, deactivate |
| Learning Paths, Skills | `#/paths`, `#/skills` | Add, view, edit, delete |
| Assessment Questions | `#/questions` | Add, edit, delete, preview |
| Learning Resources | `#/resources` | Resources and topics: add, edit, delete, assign |
| Matching Settings | `#/matching` | Rules, eligibility, interest tags |
| Reports & Statistics | `#/reports` | Charts, data tables, print |

Public pages: `index.html`, `login.html`, `register.html`, `admin-login.html`, `404.html`.
