// mock/server
(() => {
'use strict';
const SS = (window.SS ||= {});
// In-browser stand-in for the PHP API. Routes here ARE the proposed contract (see API.md).
const { seed, DEMO } = SS['mock/seed'];
const { ApiError } = SS['core/api'];

const DB_KEY = 'ss-mock-db-v2', SESSION = 'ss-mock-uid', SECRETS = 'ss-mock-secrets';
// Password hashes of demo registrations live in sessionStorage only, never in localStorage.
const secrets = () => JSON.parse(sessionStorage.getItem(SECRETS) || '{}');
const setSecret = (id, hash) => sessionStorage.setItem(SECRETS, JSON.stringify({ ...secrets(), [id]: hash }));
const checkPassword = async (u, value) => { const h = secrets()[u.id]; return h ? h === await digest(value) : DEMO[u.role]?.email === u.email && DEMO[u.role].password === value; };
const log = (text, userId) => { db.activity.unshift({ id: uid('ev'), text, userId, date: new Date().toISOString() }); db.activity.length = Math.min(db.activity.length, 50); };
const LEVELS = ['No Knowledge', 'Beginner', 'Intermediate', 'Advanced'];
const MIN_SCORE = { Beginner: 40, Intermediate: 70, Advanced: 85 }; // assumption, to be confirmed by the team
let db;
const load = () => { try { db = JSON.parse(localStorage.getItem(DB_KEY)) || seed(); } catch { db = seed(); }
  const known = new Set(db.skills.map((s) => s.id));
  for (const u of db.users) {
    u.levels = Object.fromEntries(Object.entries(u.levels).filter(([id]) => known.has(id)));
    if (u.wants) u.wants = u.wants.filter((id) => known.has(id));
  }
};
const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
const fail = (status, message, fields) => { throw new ApiError(status, message, fields); };
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const byId = (list, id) => list.find((x) => x.id === id) || fail(404, 'Not found.');
const band = (pct) => pct < 40 ? 'Needs more practice' : pct < 70 ? 'Developing' : 'Good foundation';
const digest = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const me = () => db.users.find((u) => u.id === sessionStorage.getItem(SESSION));
const pub = (u) => u && { id: u.id, name: u.name, email: u.email, role: u.role, university: u.university };
const skillName = (id) => db.skills.find((s) => s.id === id)?.name || 'Unknown';
const require_ = (role) => {
  const u = me();
  if (!u || !u.active) fail(401, 'Please sign in.');
  if (u.role !== role) fail(403, 'You do not have access to this area.');
  return u;
};
const need = (body, keys) => {
  const fields = Object.fromEntries(keys.filter((k) => !String(body?.[k] ?? '').trim()).map((k) => [k, 'Required.']));
  if (Object.keys(fields).length) fail(422, 'Check the highlighted fields.', fields);
};

function gaps(u) {
  const path = db.paths.find((p) => p.id === u.pathId);
  if (!path) return [];
  return Object.entries(path.targets).map(([skillId, target]) => {
    const last = db.attempts.filter((a) => a.userId === u.id && a.skillId === skillId).at(-1);
    const self = u.levels[skillId] || LEVELS[0];
    const levelGap = Math.max(0, LEVELS.indexOf(target) - LEVELS.indexOf(self));
    const status = !last ? 'not-assessed' : last.percentage >= MIN_SCORE[target] ? 'met' : 'practice';
    const reason = !last ? `No quiz attempt yet for this ${path.title} skill.` : `Latest quiz: ${last.percentage}%. The ${target} target needs ${MIN_SCORE[target]}%.`;
    const action = status === 'not-assessed' ? 'Take the quiz to get evidence.' : status === 'practice' ? 'Work through the guide topic, then retake the quiz.'
      : levelGap ? 'Your quiz meets the target. Review your self-rating.' : 'Keep practising.';
    return { skillId, skill: skillName(skillId), target, self, levelGap, score: last?.percentage ?? null, needed: MIN_SCORE[target], status, reason, action };
  });
}
function guide(u) {
  const g = gaps(u);
  return db.guideItems.filter((i) => g.some((x) => x.skillId === i.skillId)).map((i) => {
    const p = { started: false, topicDone: false, taskDone: false, ...u.progress[i.id] };
    const state = p.topicDone && p.taskDone ? 'completed' : p.started || p.topicDone || p.taskDone ? 'ongoing' : 'upcoming';
    const gap = g.find((x) => x.skillId === i.skillId);
    return { ...gap, ...i, ...p, state,
      resources: db.resources.filter((r) => (i.resourceIds || []).includes(r.id)).map((r) => ({ ...r, bookmarked: u.bookmarks.includes(r.id) })) };
  }).sort((a, b) => (a.status === 'met') - (b.status === 'met') || a.sequence - b.sequence);
}
const completion = (u) => { const items = guide(u); return items.length ? Math.round(items.reduce((n, i) => n + i.topicDone + i.taskDone, 0) / (items.length * 2) * 100) : 0; };
function suggestions(u) {
  const w = db.rules;
  if (!w.enabled || !u.prefs.optIn || !u.prefs.visible) return [];
  const strong = (x) => Object.keys(x.levels).filter((k) => LEVELS.indexOf(x.levels[k]) >= 2);
  const mine = strong(u);
  return db.users.filter((p) => p.role === 'student' && p.id !== u.id && p.active && p.prefs.optIn && p.prefs.visible).map((p) => {
    const reasons = []; let score = 0;
    const add = (weight, text) => { if (weight) { score += +weight; reasons.push(text); } };
    if (p.pathId && p.pathId === u.pathId) add(w.pathAlignment, 'Same learning path');
    const extra = strong(p).filter((k) => !mine.includes(k));
    if (extra.length) add(w.complementary, `Can contribute ${extra.map(skillName).join(', ')}`);
    const both = strong(p).filter((k) => mine.includes(k));
    if (both.length) add(w.skillOverlap, `You both practise ${both.map(skillName).join(', ')}`);
    const tags = p.tags.filter((t) => u.tags.includes(t)).map((t) => db.tags.find((x) => x.id === t)?.name).filter(Boolean);
    if (tags.length) add(w.sharedInterest, `Shared interest: ${tags.join(', ')}`);
    return { id: p.id, name: p.name, path: db.paths.find((x) => x.id === p.pathId)?.title || 'No path yet', university: p.university, contributes: strong(p).map(skillName), interests: p.tags.map((t) => db.tags.find((x) => x.id === t)?.name).filter(Boolean), reasons, score };
  }).filter((p) => p.score >= Math.max(1, w.minScore || 1)).sort((a, b) => b.score - a.score);
}
const attemptView = (a, detail) => ({ difficulty: a.difficulty, id: a.id, skillId: a.skillId, skill: skillName(a.skillId), correct: a.correct, total: a.total, percentage: a.percentage, band: band(a.percentage), date: a.date, ...(detail && { review: a.review }) });

const ADMIN = {
  paths: { table: 'paths', required: ['title', 'description', 'duration', 'difficulty'] },
  skills: { table: 'skills', required: ['name', 'category'] },
  questions: { table: 'questions', required: ['skillId', 'prompt', 'explanation', 'difficulty'] },
  resources: { table: 'resources', required: ['skillId', 'title', 'url', 'type', 'description', 'difficulty'] },
  'guide-items': { table: 'guideItems', required: ['skillId', 'topic', 'summary', 'task', 'exercise'] },
  tags: { table: 'tags', required: ['name'] },
};

function admin(method, [res, id], body) {
  require_('admin');
  const students = db.users.filter((u) => u.role === 'student');
  const record = (u) => ({ ...pub(u), active: u.active, department: u.department, year: u.year, joinedAt: u.joinedAt, pathId: u.pathId,
    path: db.paths.find((p) => p.id === u.pathId)?.title || 'Not selected', progress: completion(u), optIn: u.prefs.optIn, visible: u.prefs.visible,
    skills: Object.entries(u.levels).map(([id, level]) => ({ name: skillName(id), level })), gaps: gaps(u),
    attempts: db.attempts.filter((a) => a.userId === u.id).map((a) => attemptView(a)) });
  if (res === 'stats') {
    const count = (name, n) => ({ name, count: n });
    const allGaps = students.flatMap(gaps);
    const months = [...new Set(students.map((u) => u.joinedAt.slice(0, 7)))].sort();
    return { students: students.length, active: students.filter((u) => u.active).length, paths: db.paths.length, skills: db.skills.length,
      questions: db.questions.length, resources: db.resources.length, attempts: db.attempts.length,
      participants: new Set(db.attempts.map((a) => a.userId)).size, requests: db.requests.length, optedIn: students.filter((u) => u.prefs.optIn).length,
      completion: students.length ? Math.round(students.reduce((n, u) => n + completion(u), 0) / students.length) : 0,
      activity: db.activity.slice(0, 8).map((e) => ({ ...e, who: db.users.find((u) => u.id === e.userId)?.name || 'Someone' })),
      registrations: months.map((m) => count(m, students.filter((u) => u.joinedAt.startsWith(m)).length)),
      byPath: [...db.paths.map((p) => count(p.title, students.filter((u) => u.pathId === p.id).length)), count('Not selected', students.filter((u) => !u.pathId).length)],
      gapStatus: [count('Target met', allGaps.filter((g) => g.status === 'met').length), count('Needs practice', allGaps.filter((g) => g.status === 'practice').length), count('Not assessed', allGaps.filter((g) => g.status === 'not-assessed').length)],
      bySkill: db.skills.map((k) => count(k.name, db.attempts.filter((a) => a.skillId === k.id).length)),
      completionBy: students.map((u) => count(u.name, completion(u))),
      matching: ['Pending', 'Accepted', 'Declined', 'Cancelled'].map((st) => count(st, db.requests.filter((r) => r.status === st).length)) };
  }
  if (res === 'users') {
    if (method === 'PATCH') { const u = byId(db.users, id); if (u.role !== 'student') fail(403, 'Admin accounts cannot be changed here.'); u.active = !!body.active; log(`Account ${u.active ? 'reactivated' : 'deactivated'}`, u.id); save(); return { ok: true }; }
    return { items: students.map(record) };
  }
  if (res === 'matching-rules') {
    if (method === 'PUT') { db.rules = { enabled: !!body.enabled, ...Object.fromEntries(['pathAlignment', 'complementary', 'skillOverlap', 'sharedInterest'].map((k) => [k, Math.min(3, Math.max(0, Number(body[k]) || 0))])), minScore: Math.min(6, Math.max(1, Number(body.minScore) || 1)) }; save(); }
    return db.rules;
  }
  if (res === 'reset' && method === 'POST') { db = seed(); save(); return { ok: true }; }
  const spec = ADMIN[res] || fail(404, 'Unknown route.');
  const list = db[spec.table];
  if (method === 'GET') return { items: list };
  if (method === 'DELETE') {
    byId(list, id);
    if (res === 'skills' && (db.questions.some((x) => x.skillId === id) || db.paths.some((p) => id in p.targets) || db.resources.some((x) => x.skillId === id) || db.guideItems.some((x) => x.skillId === id)
      || db.users.some((u) => id in u.levels || (u.wants || []).includes(id)) || db.attempts.some((x) => x.skillId === id)))
      fail(409, 'This skill is still used by a path, question, resource, guide item or student.');
    if (res === 'paths' && db.users.some((u) => u.pathId === id)) fail(409, 'Students are following this path.');
    db[spec.table] = list.filter((x) => x.id !== id);
    if (res === 'resources') db.guideItems.forEach((g) => { g.resourceIds = (g.resourceIds || []).filter((r) => r !== id); });
    save(); return { ok: true };
  }
  need(body, spec.required);
  if (res === 'resources' && !/^https:\/\//i.test(body.url)) fail(422, 'Check the highlighted fields.', { url: 'Use an https:// address.' });
  if (res === 'questions' && (!Array.isArray(body.options) || body.options.length !== 4 || body.options.some((o) => !String(o).trim()))) fail(422, 'Give all four options.');
  if (res === 'paths' && !Object.keys(body.targets || {}).length) fail(422, 'Set a target level for at least one skill.');
  const { pathTargets, ...fields } = body;
  const newId = method === 'PUT' ? id : uid(res[0]);
  if (method === 'PUT') Object.assign(byId(list, id), fields, { id }); else list.push({ ...fields, id: newId });
  if (res === 'skills' && pathTargets) for (const p of db.paths) {
    const t = pathTargets[p.id];
    if (t) p.targets[newId] = t; else if (Object.keys(p.targets).length > 1) delete p.targets[newId];
  }
  save(); return { ok: true, id: newId };
}

async function route(method, path, body = {}) {
  const parts = path.split('/').filter(Boolean);
  const [a, b, c] = parts;
  if (a === 'auth') {
    if (b === 'me') return { user: pub(me()?.active ? me() : null), csrfToken: 'mock-csrf' };
    if (b === 'logout') { sessionStorage.removeItem(SESSION); return { ok: true }; }
    if (b === 'login') {
      need(body, ['email', 'password']);
      const u = db.users.find((x) => x.email === body.email.trim().toLowerCase() && x.role === body.role);
      if (u?.registered && !secrets()[u.id]) fail(401, 'This account’s password was kept only in the tab that created it. Use “Create account” with the same email to set a new one; your saved progress is kept.');
      const ok = u && await checkPassword(u, body.password);
      if (!ok) fail(401, 'Email or password is incorrect.');
      if (!u.active) fail(403, 'This account is deactivated.');
      sessionStorage.setItem(SESSION, u.id); return { user: pub(u) };
    }
    if (b === 'register') {
      need(body, ['name', 'email', 'password']);
      const email = body.email.trim().toLowerCase();
      const old = db.users.find((x) => x.email === email);
      if (old && !(old.registered && old.active && !secrets()[old.id])) fail(422, 'Check the highlighted fields.', { email: 'This email is already registered.' });
      if (body.password.length < 8) fail(422, 'Check the highlighted fields.', { password: 'Use at least 8 characters.' });
      if (old) {
        setSecret(old.id, await digest(body.password));
        old.name = body.name.trim(); old.university = String(body.university || '').trim() || old.university;
        save(); return { ok: true };
      }
      const id = uid('u'); setSecret(id, await digest(body.password));
      db.users.push({ id, name: body.name.trim(), email, role: 'student', registered: true, active: true, university: String(body.university || '').trim(), department: '', year: '', joinedAt: new Date().toISOString().slice(0, 10), wants: [], pathId: null, levels: {}, tags: [], favorites: [], bookmarks: [], progress: {}, prefs: { optIn: false, visible: false, emailNotices: false, requestAlerts: true } });
      log('Registered a preview account', id); save(); return { ok: true };
    }
    if (b === 'password') {
      const u = me() || fail(401, 'Please sign in.'); need(body, ['current', 'next']);
      const ok = await checkPassword(u, body.current);
      if (!ok) fail(422, 'Check the highlighted fields.', { current: 'Current password is incorrect.' });
      if (body.next.length < 8) fail(422, 'Check the highlighted fields.', { next: 'Use at least 8 characters.' });
      setSecret(u.id, await digest(body.next)); return { ok: true };
    }
  }
  if (a === 'admin') return admin(method, parts.slice(1), body);

  const u = require_('student');
  if (a === 'profile') {
    if (method === 'PUT') {
      need(body, ['name']);
      for (const k of ['name', 'university', 'department', 'year']) if (k in body) u[k] = String(body[k]).trim();
      for (const k of ['tags', 'wants']) if (Array.isArray(body[k])) u[k] = body[k];
      save();
    }
    return { ...pub(u), department: u.department, year: u.year, tags: u.tags, wants: u.wants || [], prefs: u.prefs, path: db.paths.find((p) => p.id === u.pathId)?.title || null, skills: Object.entries(u.levels).map(([id, level]) => ({ id, name: skillName(id), level })) };
  }
  if (a === 'preferences') { for (const k of Object.keys(u.prefs)) if (k in body) u.prefs[k] = !!body[k]; save(); return u.prefs; }
  if (a === 'tags') return { items: db.tags };
  if (a === 'paths') return { items: db.paths.map((p) => ({ ...p, skills: Object.keys(p.targets).map(skillName), selected: u.pathId === p.id, favorite: u.favorites.includes(p.id) })) };
  if (a === 'goal') { const chosen = byId(db.paths, body.pathId); u.pathId = body.pathId; log(`Selected the ${chosen.title} path`, u.id); save(); return { ok: true }; }
  if (a === 'favorites' || a === 'bookmarks') {
    byId(a === 'favorites' ? db.paths : db.resources, c);
    u[a] = u[a].filter((x) => x !== c); if (body.on) u[a].push(c); save(); return { ok: true };
  }
  if (a === 'skills') {
    if (method === 'PUT') {
      const next = {};
      for (const [k, v] of Object.entries(body.levels || {})) { byId(db.skills, k); if (!LEVELS.includes(v)) fail(422, 'Unknown level.'); next[k] = v; }
      u.levels = next; log('Updated skill levels', u.id); save();
    }
    const targets = db.paths.find((p) => p.id === u.pathId)?.targets || {};
    return { levels: LEVELS, items: db.skills.map((s) => ({ ...s, level: u.levels[s.id] || null, target: targets[s.id] || null })) };
  }
  if (a === 'assessments') {
    if (!b) return { items: db.skills.map((s) => ({ skillId: s.id, skill: s.name, category: s.category, onPath: !!db.paths.find((p) => p.id === u.pathId)?.targets[s.id], count: db.questions.filter((x) => x.skillId === s.id).length, last: db.attempts.filter((x) => x.userId === u.id && x.skillId === s.id).at(-1)?.percentage ?? null })).filter((s) => s.count) };
    const qs = db.questions.filter((x) => x.skillId === b);
    if (!qs.length) fail(404, 'No questions for this skill yet.');
    if (method === 'GET') return { skill: skillName(b), questions: qs.map(({ id, prompt, options, difficulty }) => ({ id, prompt, options, difficulty })) };
    const answers = body.answers || {};
    if (qs.some((x) => !Number.isInteger(answers[x.id]))) fail(422, 'Answer every question before submitting.');
    const review = qs.map((x) => ({ difficulty: x.difficulty, prompt: x.prompt, chosen: x.options[answers[x.id]], answer: x.options[x.correct], ok: answers[x.id] === x.correct, explanation: x.explanation }));
    const correct = review.filter((r) => r.ok).length;
    const attempt = { id: uid('at'), userId: u.id, skillId: b, correct, total: qs.length, percentage: Math.round(correct / qs.length * 100), date: new Date().toISOString(), review };
    db.attempts.push(attempt); log(`Completed the ${skillName(b)} quiz (${attempt.percentage}%)`, u.id); save(); return attemptView(attempt, true);
  }
  if (a === 'attempts') {
    const mine = db.attempts.filter((x) => x.userId === u.id);
    return b ? attemptView(byId(mine, b), true) : { items: mine.map((x) => attemptView(x)).reverse() };
  }
  if (a === 'gaps') return { items: gaps(u) };
  if (a === 'guide') {
    if (method === 'PUT') {
      const item = byId(db.guideItems, b), p = { started: false, topicDone: false, taskDone: false, ...u.progress[b] };
      for (const k of Object.keys(p)) if (k in body) p[k] = !!body[k];
      u.progress[b] = p;
      if (p.topicDone && p.taskDone) log(`Completed the topic “${item.topic}”`, u.id);
      save();
    }
    return { path: db.paths.find((p) => p.id === u.pathId)?.title || null, items: guide(u) };
  }
  if (a === 'matching') {
    if (b === 'requests') {
      if (method === 'POST') {
        if (!suggestions(u).some((p) => p.id === body.toId)) fail(422, 'This student is not available for requests.');
        if (db.requests.some((r) => r.status === 'Pending' && [r.fromId, r.toId].includes(u.id) && [r.fromId, r.toId].includes(body.toId))) fail(409, 'A request is already pending.');
        db.requests.push({ id: uid('m'), fromId: u.id, toId: body.toId, status: 'Pending', date: new Date().toISOString() });
        log('Sent a collaboration request', u.id);
      } else {
        const r = byId(db.requests, c);
        const allowed = r.status === 'Pending' && (r.toId === u.id ? ['Accepted', 'Declined'] : r.fromId === u.id ? ['Cancelled'] : []).includes(body.status);
        if (!allowed) fail(403, 'That action is not allowed.');
        r.status = body.status; log(`${body.status} a collaboration request`, u.id);
      }
      save(); return { ok: true };
    }
    const name = (id) => db.users.find((x) => x.id === id)?.name || 'Student';
    return { prefs: u.prefs, enabled: db.rules.enabled, suggestions: suggestions(u).map(({ score, ...p }) => ({ ...p, pending: db.requests.some((r) => r.status === 'Pending' && [r.fromId, r.toId].includes(p.id) && [r.fromId, r.toId].includes(u.id)) })),
      incoming: db.requests.filter((r) => r.toId === u.id && r.status !== 'Cancelled').map((r) => ({ ...r, name: name(r.fromId) })),
      sent: db.requests.filter((r) => r.fromId === u.id).map((r) => ({ ...r, name: name(r.toId) })) };
  }
  fail(404, 'Unknown route.');
}

async function handle(method, path, body) {
  await new Promise((r) => setTimeout(r, path === '/auth/me' ? 30 : 350));
  load();
  return structuredClone(await route(method, path, body && structuredClone(body)));
}
SS['mock/server'] = { LEVELS, handle };
})();
