# Dashboard verification report

Demo frontend with mock data. Student workspace: `student-dashboard.html`. Admin workspace: `admin-dashboard.html`.

## Latest end-to-end run
Headless Microsoft Edge with real mouse clicks, 1366 px desktop and emulated 375 px mobile. 68 of 68 checks passed with no script errors, both opened from disk (`file://`) and served by `python -m http.server`.

Covered: both login forms, wrong-role credentials refused, registration, all sidebar sections, refresh keeps the session, the other dashboard refused, logout and blocked return, the main actions of every section, Hold to Confirm with a held mouse button (delete, deactivate, reset), and mobile width.

Fixed in this round: the login form was blank when a page was opened from disk, because the browser blocked the JavaScript modules.

## Student sections
| Section | Route | Purpose | Actions |
|---|---|---|---|
| Overview | `#/overview` | Welcome, path, progress, skill summary, results, next step | Continue Learning, View My Skills, Start Assessment, Open Learning Guide, View Progress, Edit Profile |
| Learning Paths | `#/paths` | Five career paths | View Path Details, Explore Required Skills, Select, Change, favourite |
| My Skills | `#/skills`, `/required`, `/gap` | Self-rating, required skills, gap rules | Add Skill, Remove, update level, Save Changes |
| Assessments | `#/assessments`, `#/quiz/:skill`, `#/result/:id` | Quizzes, history, review | Navigate questions, submit with confirmation, Retake |
| Learning Guide | `#/guide` | Topics in gap order | Start Practice, Complete Topic, Mark Practice Complete, Next Topic, open and bookmark resources |
| My Progress | `#/progress` | Completion, charts, history | Open pending topic, review or retake |
| Find Teammates | `#/teammates` | Opt-in, suggestions with reasons, requests | Enable/disable, View Match Details, Send, Cancel, Accept, Decline |
| Profile & Settings | `#/profile` | Details, interests, visibility, password | Edit, Save, Cancel, change password |

## Admin sections
| Section | Route | Purpose | Actions |
|---|---|---|---|
| Overview | `#/overview` | Totals and recent activity | Six quick actions, reset demo data |
| Manage Students | `#/students` | Accounts | Search, three filters, details, progress, skills, activate, deactivate |
| Learning Paths | `#/paths` | Path content and targets | Add, view, edit, delete |
| Skills | `#/skills` | Skills, categories, path targets | Add, view, edit, delete |
| Assessment Questions | `#/questions` | MCQs | Add, edit, delete, preview question and assessment |
| Learning Resources | `#/resources` | Resources and learning topics | Add, edit, delete, preview, assign to topics |
| Matching Settings | `#/matching` | Rules, eligibility, interest tags | Toggle, weights, minimum points, tag editing |
| Reports & Statistics | `#/reports` | Six charts with data tables | Print report |

Public routes: `index.html`, `login.html`, `register.html`, `admin-login.html`, `404.html`. Logout is in the sidebar; Back appears on every page except Overview.

## Interaction keywords
| Keyword | Where | Result of test |
|---|---|---|
| Search Expand | Top bar | `/` opens, results filter, Escape closes |
| Skeleton Handoff | Route changes | Shown on first load, not on a cached revisit |
| Tab Pill Glide | Section tabs | Click and arrow key |
| Toggle Squash | Matching and settings switches | State changes and saves |
| Origin-Aware Menu | Account, student row | Opens below trigger inside viewport; Escape and outside click close |
| Magnetic Button | Primary buttons | Moves with mouse, resets on leaving |
| Button to Progress | Forms and actions | Saves and errors; success follows the mock response |
| Velocity Tilt | Cards | Tilts with mouse |
| Hold to Confirm | Admin delete, deactivate | Held mouse button runs; Enter opens dialog, Escape cancels |
| Liquid Heart | Paths, resources | State kept after leaving the page |

## Not tested
- Firefox, Safari, a physical phone or touch screen, a screen reader, Lighthouse.
- Reduced motion with the system setting on (the CSS rule is present).
- The interaction results in the table above for search, skeleton, tabs, menu, magnetic and tilt come from the earlier run in the desktop app's built-in browser, before the script loading change.

## Incomplete or limited
- No backend: data is in this browser, and authentication is a demonstration only.
- Proficiency levels are a fixed four-step scale; admins set targets but cannot define new levels.
- Registrations and changed passwords last only for the browser tab.
- Email notifications are a saved preference; nothing is sent.
- Project recommendations and mentor feedback (stretch scope) are not built.
- Bootstrap, Chart.js and fonts need an internet connection.
