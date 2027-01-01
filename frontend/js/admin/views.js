// admin/views
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $, $$, formData } = SS['core/dom'];
const { api } = SS['core/api'];
const { toast } = SS['core/toast'];
const { onSubmit } = SS['core/forms'];
const { openDialog } = SS['core/dialog'];
const { head, stat, meter, chartCard, drawChart, icon } = SS['core/parts'];
const { holdToConfirm } = SS['ui/hold-to-confirm'];
const { runButton } = SS['ui/button-progress'];
const { tabs } = SS['ui/tab-pill'];
const { toggle, bindToggles } = SS['ui/toggle-squash'];
const { originMenu } = SS['ui/origin-menu'];
const { crudPanel } = SS['admin/crud'];

const overview = {
  load: () => api.get('/admin/stats'),
  view(host, s, { refresh }) {
    const quick = [['students', 'Manage Students', 'users'], ['paths', 'Manage Learning Paths', 'route'], ['skills', 'Manage Skills', 'star'], ['questions', 'Manage Questions', 'question'], ['resources', 'Manage Resources', 'folder'], ['reports', 'View Reports', 'chart']];
    render(host, html`${head('Platform management', 'Overview', 'All figures come from sample data stored in this browser, not real production data.')}
      <div class="row g-3 mb-3">${stat('Sample students', s.students, '#/students', `${s.active} active`)}${stat('Learning paths', s.paths, '#/paths')}${stat('Skills', s.skills, '#/skills')}${stat('Assessment participation', s.participants, '#/reports', `${s.attempts} attempts`)}${stat('Learning completion', `${s.completion}%`, '#/reports', 'average')}${stat('Matching activity', s.requests, '#/reports', `${s.optedIn} opted in`)}${stat('Questions', s.questions, '#/questions')}${stat('Resources', s.resources, '#/resources')}</div>
      <div class="row g-3"><div class="col-lg-6"><section class="card-s"><h2>Quick actions</h2><div class="row g-2">${quick.map(([k, label, ic]) => html`<div class="col-sm-6"><a class="btn-s soft w-100 justify-content-start quick" href="#/${k}">${label}</a></div>`)}</div></section></div>
      <div class="col-lg-6"><section class="card-s"><h2>Recent platform activity</h2>${s.activity.length ? s.activity.map((e) => html`<div class="list-row"><span><strong>${e.who}</strong> · ${e.text}</span><span class="muted small-text">${new Date(e.date).toLocaleString()}</span></div>`) : html`<p class="muted mb-0">No activity yet. Actions in this preview appear here.</p>`}</section></div></div>
      <section class="card-s mt-3 d-flex flex-wrap justify-content-between align-items-center gap-2"><div><h2 class="mb-1">Sample data</h2><span class="muted">Restore the starting sample.</span></div><button type="button" class="btn-s danger" id="reset">Hold to reset sample data</button></section>`);
    holdToConfirm($('#reset', host), { title: 'Reset sample data?', message: 'All changes in this browser will be lost.', onConfirm: async (b) => {
      try { await runButton(b, () => api.send('POST', '/admin/reset'), { success: 'Reset' }); refresh(); } catch (err) { toast(err.message, true); }
    } });
  },
};

const skillSummary = (u) => u.skills.length ? ['Advanced', 'Intermediate', 'Beginner'].map((l) => [l, u.skills.filter((s) => s.level === l).length]).filter(([, n]) => n).map(([l, n]) => `${n} ${l}`).join(', ') || 'No Knowledge only' : 'No skills yet';

function details(u, initial) {
  const d = openDialog(html`<div class="card-head"><h2>${u.name}</h2><button type="button" class="btn-s ghost sm" data-close>Close</button></div><div id="tabs"></div>`);
  $('[data-close]', d).addEventListener('click', () => d.close());
  tabs($('#tabs', d), { id: 'student', initial, label: 'Student record', items: [{ key: 'details', label: 'Details' }, { key: 'progress', label: 'Progress' }, { key: 'skills', label: 'Skills' }], onSelect(key, panel) {
    render(panel, key === 'details' ? html`<dl class="kv"><dt>Email</dt><dd>${u.email}</dd><dt>University</dt><dd>${u.university || 'Not added'}</dd><dt>Department</dt><dd>${u.department || 'Not added'}</dd><dt>Year</dt><dd>${u.year || 'Not added'}</dd><dt>Joined</dt><dd>${u.joinedAt}</dd><dt>Learning path</dt><dd>${u.path}</dd><dt>Matching</dt><dd>${u.optIn ? 'Opted in' : 'Opted out'}</dd><dt>Status</dt><dd>${u.active ? 'Active' : 'Deactivated'}</dd></dl>`
      : key === 'progress' ? html`<p>Guide completion: <strong>${u.progress}%</strong></p>${meter(u.progress, 'Guide completion')}<h3 class="mt-3">Quiz attempts</h3>${u.attempts.length ? html`<ul>${u.attempts.map((a) => html`<li>${a.skill}: ${a.percentage}% (${a.band})</li>`)}</ul>` : html`<p class="muted">No attempts yet.</p>`}`
      : u.skills.length ? html`<ul>${u.skills.map((s) => html`<li>${s.name}: ${s.level}</li>`)}</ul>` : html`<p class="muted">No skills selected yet.</p>`);
  } });
}

const students = {
  load: () => api.get('/admin/users'),
  view(host, data, { refresh }) {
    const paths = [...new Set(data.items.map((u) => u.path))];
    const select = (id, label, options) => html`<select class="form-select" id="${id}" aria-label="${label}"><option value="">${label}: all</option>${options.map((o) => html`<option>${o}</option>`)}</select>`;
    render(host, html`${head('Accounts', 'Manage Students', 'Deactivating blocks sign-in and removes the student from matching. Nothing is deleted.')}
      <div class="filters"><input class="form-control" id="q" aria-label="Search students" placeholder="Search name, email or university">${select('f-path', 'Path', paths)}${select('f-status', 'Status', ['Active', 'Deactivated'])}${select('f-match', 'Matching', ['Opted in', 'Opted out'])}</div>
      <p class="muted small-text" id="count" aria-live="polite"></p>
      <div class="table-card stack"><table class="table"><thead><tr><th>Student</th><th>University</th><th>Learning path</th><th>Skill level summary</th><th>Progress</th><th>Matching</th><th>Actions</th></tr></thead><tbody>${data.items.map((u) => html`<tr data-row="${u.id}"><td><strong>${u.name}</strong><div class="muted small-text">${u.email}</div><span class="chip ${u.active ? 'ok' : 'off'}">${u.active ? 'Active' : 'Deactivated'}</span></td><td data-label="University">${u.university || '—'}</td><td data-label="Learning path">${u.path}</td><td data-label="Skills">${skillSummary(u)}</td><td data-label="Progress" style="min-width:110px">${u.progress}%${meter(u.progress, `${u.name} progress`)}</td><td data-label="Matching"><span class="chip ${u.optIn ? '' : 'off'}">${u.optIn ? 'Opted in' : 'Opted out'}</span></td>
        <td><div class="d-flex flex-column gap-1"><button type="button" class="btn-s soft sm" data-more="${u.id}" aria-label="View options for ${u.name}">View ▾</button>${u.active ? html`<button type="button" class="btn-s danger sm" data-off="${u.id}">Hold to deactivate</button>` : html`<button type="button" class="btn-s sm" data-on="${u.id}">Activate</button>`}</div></td></tr>`)}</tbody></table></div>
      <div class="empty mt-3" id="none" hidden>No students match.</div>`);
    const setActive = async (b, id, active) => {
      try { await runButton(b, () => api.send('PATCH', `/admin/users/${id}`, { active }), { success: 'Saved' }); refresh(); } catch (err) { toast(err.message, true); }
    };
    for (const u of data.items) {
      const off = $(`[data-off="${u.id}"]`, host), on = $(`[data-on="${u.id}"]`, host);
      if (off) holdToConfirm(off, { title: `Deactivate ${u.name}?`, message: 'They cannot sign in until activated again.', onConfirm: (b) => setActive(b, u.id, false) });
      on?.addEventListener('click', () => setActive(on, u.id, true));
      originMenu($(`[data-more="${u.id}"]`, host), () => [
        { label: 'View Student Details', action: () => details(u, 'details') },
        { label: 'View Student Progress', action: () => details(u, 'progress') },
        { label: 'View Selected Skills', action: () => details(u, 'skills') },
      ]);
    }
    const apply = () => {
      const term = $('#q', host).value.trim().toLowerCase(), path = $('#f-path', host).value, status = $('#f-status', host).value, match = $('#f-match', host).value;
      let shown = 0;
      for (const u of data.items) {
        const ok = `${u.name} ${u.email} ${u.university}`.toLowerCase().includes(term) && (!path || u.path === path) && (!status || (status === 'Active') === u.active) && (!match || (match === 'Opted in') === u.optIn);
        $(`[data-row="${u.id}"]`, host).hidden = !ok; shown += ok;
      }
      $('#none', host).hidden = shown > 0; $('#count', host).textContent = `${shown} of ${data.items.length} students`;
    };
    $$('.filters > *', host).forEach((el) => el.addEventListener('input', apply));
    apply();
  },
};

const RULES = {
  pathAlignment: ['Learning path alignment', 'Adds points when both students follow the same path.'],
  complementary: ['Complementary skill preference', 'Adds points when the other student has a skill you have not reached yet.'],
  sharedInterest: ['Shared interests', 'Adds points when you share at least one interest tag.'],
  skillOverlap: ['Skill overlap', 'Adds points when both of you already practise the same skill.'],
};

const matching = {
  load: () => api.get('/admin/matching-rules'),
  view(host, rules, { param }) {
    render(host, html`${head('Teammate recommendations', 'Matching Settings', 'Fixed rules add points; students see the reasons, never the points or private details.')}<div id="tabs"></div>`);
    tabs($('#tabs', host), { id: 'matching', initial: param, label: 'Matching sections', items: [{ key: 'rules', label: 'Rules' }, { key: 'tags', label: 'Interest tags' }], onSelect(key, panel) {
      if (key === 'tags') return crudPanel(panel, 'tags');
      render(panel, html`<div class="card-s mb-3">${toggle('enabled', 'Teammate matching', rules.enabled, 'Eligibility: only active students who opted in and are visible are ever considered.')}</div>
        <form class="card-s"><div class="row g-3">${Object.entries(RULES).map(([k, [label, help]]) => html`<div class="col-md-6"><label class="form-label" for="${k}">${label}</label><select class="form-select" id="${k}" name="${k}">${[0, 1, 2, 3].map((v) => html`<option value="${v}" ${v === rules[k] ? 'selected' : ''}>${v === 0 ? '0 (off)' : v}</option>`)}</select><div class="muted small-text">${help}</div></div>`)}
        <div class="col-md-6"><label class="form-label" for="minScore">Matching eligibility: minimum points</label><select class="form-select" id="minScore" name="minScore">${[1, 2, 3, 4, 5, 6].map((v) => html`<option ${v === rules.minScore ? 'selected' : ''}>${v}</option>`)}</select><div class="muted small-text">Suggestions below this total are hidden. Higher means fewer, closer matches.</div></div></div><button class="btn-s mt-3" type="submit" data-magnetic>Save rules</button></form>`);
      bindToggles(panel, async (name, on) => { rules = await api.send('PUT', '/admin/matching-rules', { ...rules, enabled: on }); });
      const form = $('form', panel);
      onSubmit(form, async () => { rules = await api.send('PUT', '/admin/matching-rules', { enabled: rules.enabled, ...formData(form) }); });
    } });
  },
};

const REPORTS = [
  ['registrations', 'Student registrations by month', 'bar'], ['byPath', 'Learning path distribution', 'doughnut'],
  ['gapStatus', 'Skill gap distribution', 'doughnut'], ['bySkill', 'Assessment participation by skill', 'bar'],
  ['completionBy', 'Learning completion rate by student (%)', 'bar'], ['matching', 'Collaboration requests by status', 'bar'],
];
const reports = {
  load: () => api.get('/admin/stats'),
  view(host, s) {
    render(host, html`${head('Participation and usage', 'Reports & Statistics', 'Sample data only. These are not real production users.', html`<button type="button" class="btn-s ghost" id="print">Print report</button>`)}
      <div class="row g-3">${REPORTS.map(([k, title]) => html`<div class="col-lg-6">${chartCard(title, `r-${k}`, s[k])}</div>`)}</div>`);
    for (const [k, title, type] of REPORTS) drawChart($(`#r-${k}`, host), s[k], { type, label: title });
    $('#print', host).addEventListener('click', () => { $$('details', host).forEach((d) => { d.open = true; }); print(); });
  },
};
SS['admin/views'] = { overview, students, matching, reports };
})();
