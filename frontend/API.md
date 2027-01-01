# API contract (proposed)

**No backend implements this yet.** The frontend currently uses the in-browser mock (`USE_MOCK = true` in `js/config.js`). PHP and MySQL integration is pending.

Base path `/api`, same origin as the pages. JSON in and out. The working reference is `js/mock/server.js`.

- Session cookie: HttpOnly, SameSite, Secure in production; regenerate the ID on login.
- `GET /auth/me` returns `{user, csrfToken}`; every non-GET request sends `X-CSRF-Token`.
- Errors: `{"error": {"message": "...", "fields": {"email": "..."}}}` with 401, 403, 404, 409 or 422.
- Role and record ownership are checked on the server for every route.

## Auth
| Method | Path | Body / result |
|---|---|---|
| POST | /auth/register | name, email, password, university (optional) |
| POST | /auth/login | email, password, role → user |
| POST | /auth/logout | |
| POST | /auth/password | current, next |

## Student
| Method | Path | Body / result |
|---|---|---|
| GET, PUT | /profile | name, university, department, year, tags[], wants[] (skill ids); GET adds path, skills[], prefs |
| PUT | /preferences | any of optIn, visible, emailNotices, requestAlerts |
| GET | /tags, /paths | paths include difficulty, duration, objectives[], targets, skills[], selected, favorite |
| PUT | /goal | pathId |
| PUT | /favorites/x/{pathId}, /bookmarks/x/{resourceId} | on |
| GET, PUT | /skills, /skills/mine | PUT replaces the whole map levels {skillId: level} |
| GET | /assessments, /assessments/{skillId} | questions WITHOUT answers |
| POST | /assessments/{skillId}/attempts | answers {questionId: index} → score, band, review |
| GET | /attempts, /attempts/{id} | own attempts only |
| GET | /gaps | skill, target, self, levelGap, score, needed, status, reason, action |
| GET, PUT | /guide, /guide/{itemId} | started, topicDone, taskDone; items add summary, objectives, minutes, resources, state |
| GET | /matching | prefs, suggestions with reasons (no email), incoming, sent |
| POST | /matching/requests | toId |
| PATCH | /matching/requests/{id} | status: Accepted, Declined (recipient), Cancelled (sender) |

## Admin
| Method | Path | Body / result |
|---|---|---|
| GET | /admin/stats | counts, completion, activity[], registrations[], byPath[], gapStatus[], bySkill[], completionBy[], matching[] |
| GET, PATCH | /admin/users, /admin/users/{id} | active |
| GET, POST, PUT, DELETE | /admin/{paths,skills,questions,resources,guide-items,tags}[/{id}] | 409 when in use (a skill is in use if a path, question, resource, guide item, student selection, wanted list or attempt refers to it) |
| GET, PUT | /admin/matching-rules | enabled, weights 0–3, minScore 1–6; skills accept pathTargets {pathId: level} |
| POST | /admin/reset | demo only; do not build in PHP |
