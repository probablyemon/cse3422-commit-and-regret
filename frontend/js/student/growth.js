// student/growth
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $, $$, safeUrl } = SS['core/dom'];
const { api } = SS['core/api'];
const { toast } = SS['core/toast'];
const { openDialog } = SS['core/dialog'];
const { head, stat, meter, chartCard, drawChart } = SS['core/parts'];
const { runButton } = SS['ui/button-progress'];
const { tabs } = SS['ui/tab-pill'];
const { heart, bindHearts } = SS['ui/liquid-heart'];
const { toggle, bindToggles } = SS['ui/toggle-squash'];
const { pct, saveHeart, STATUS } = SS['student/home'];
const { attemptTable } = SS['student/quiz'];

const STATE = { completed: ['ok', 'Completed'], ongoing: ['gold', 'Ongoing'], upcoming: ['off', 'Upcoming'] };

const guide = {
  load: () => api.get('/guide'),
  view(host, data, { refresh }) {
    render(host, html`${head('Personalised roadmap', 'Learning Guide', data.path ? `For ${data.path}. Skills still below target come first.` : 'Your guide starts with a learning path.', html`<a class="btn-s ghost" href="#/progress">View Learning Progress</a>`)}<div id="tabs"></div>`);
    if (!data.path) return render($('#tabs', host), html`<div class="empty"><a class="btn-s" href="#/paths">Choose a path</a></div>`);
    const items = data.items;
    const save = async (button, id, body, success) => {
      try { await runButton(button, () => api.send('PUT', `/guide/${id}`, body), { success }); refresh(); } catch (err) { toast(err.message, true); }
    };
    tabs($('#tabs', host), { id: 'guide', label: 'Filter topics', items: [{ key: 'all', label: 'All' }, { key: 'ongoing', label: 'Ongoing' }, { key: 'upcoming', label: 'Upcoming' }, { key: 'completed', label: 'Completed' }, { key: 'saved', label: 'Bookmarked' }], onSelect(key, panel) {
      const shown = items.filter((i) => key === 'all' || (key === 'saved' ? i.resources.some((r) => r.bookmarked) : i.state === key));
      render(panel, shown.length ? shown.map((i) => html`<article class="card-s mb-3" id="topic-${i.id}" tabindex="-1">
        <div class="card-head"><div><p class="eyebrow">${items.indexOf(i) + 1}. ${i.skill} · target ${i.target} · about ${i.minutes} min</p><h2>${i.topic}</h2></div><span class="chip ${STATE[i.state][0]}">${STATE[i.state][1]}</span></div>
        <p>${i.summary}</p><p class="muted small-text">Why this: ${i.reason} <span class="chip ${STATUS[i.status][0]}">${STATUS[i.status][1]}</span></p>
        <div class="row g-3"><div class="col-md-6"><h3>Learning objectives</h3><ul>${i.objectives.map((o) => html`<li>${o}</li>`)}</ul><h3>Recommended resources</h3>${i.resources.length ? i.resources.map((r) => html`<div class="d-flex align-items-center gap-2">${heart('bookmarks', r.id, r.bookmarked, `Bookmark ${r.title}`)}<a href="${safeUrl(r.url)}" target="_blank" rel="noopener noreferrer">${r.title} ↗</a></div>`) : html`<p class="muted">No resource yet.</p>`}</div>
        <div class="col-md-6"><h3>Practice task</h3><p>${i.task}</p><h3>Mini-exercise</h3><p>${i.exercise}</p></div></div>
        <div class="actions mt-2">${i.state === 'upcoming' && html`<button type="button" class="btn-s" data-magnetic data-act="start" data-id="${i.id}">Start Practice</button>`}
          <button type="button" class="btn-s ${i.topicDone ? 'soft' : 'ghost'}" data-act="topic" data-id="${i.id}">${i.topicDone ? '✓ Topic completed (undo)' : 'Complete Topic'}</button>
          <button type="button" class="btn-s ${i.taskDone ? 'soft' : 'ghost'}" data-act="task" data-id="${i.id}">${i.taskDone ? '✓ Practice done (undo)' : 'Mark Practice Complete'}</button>
          <button type="button" class="btn-s ghost" data-next="${i.id}">Next Topic →</button></div></article>`) : html`<div class="empty">Nothing here yet.</div>`);
      bindHearts(panel, async (kind, id, on) => { await saveHeart(kind, id, on); items.forEach((i) => i.resources.forEach((r) => { if (r.id === id) r.bookmarked = on; })); });
      $$('[data-act]', panel).forEach((b) => b.addEventListener('click', () => {
        const i = items.find((x) => x.id === b.dataset.id);
        const body = { start: { started: true }, topic: { topicDone: !i.topicDone }, task: { taskDone: !i.taskDone } }[b.dataset.act];
        save(b, i.id, body, b.dataset.act === 'start' ? 'Started' : 'Saved');
      }));
      $$('[data-next]', panel).forEach((b) => b.addEventListener('click', () => {
        const at = shown.findIndex((x) => x.id === b.dataset.next), next = shown[(at + 1) % shown.length];
        const el = $(`#topic-${next.id}`, panel); el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.focus({ preventScroll: true });
      }));
    } });
  },
};

const progress = {
  load: () => Promise.all([api.get('/guide'), api.get('/gaps'), api.get('/attempts')]),
  view(host, [g, gaps, attempts]) {
    const done = g.items.filter((i) => i.state === 'completed'), pending = g.items.filter((i) => i.state !== 'completed'), overall = pct(g.items);
    const bySkill = gaps.items.map((x) => ({ name: x.skill, count: pct(g.items.filter((i) => i.skillId === x.skillId)) }));
    const history = [...attempts.items].reverse().map((a, n) => ({ name: `${n + 1}. ${a.skill}`, count: a.percentage }));
    render(host, html`${head('Your improvement', 'My Progress', 'Built only from what you have done in this preview workspace (sample data).')}
      <div class="row g-3 mb-3">${stat('Overall completion', `${overall}%`)}${stat('Completed topics', done.length)}${stat('Pending activities', pending.length)}${stat('Quiz attempts', attempts.items.length)}</div>
      <div class="row g-3 mb-3"><div class="col-lg-6">${bySkill.length ? chartCard('Skill-wise guide progress (%)', 'by-skill', bySkill, 'Percent') : html`<div class="empty">Choose a path to see skill progress.</div>`}</div>
      <div class="col-lg-6">${history.length ? chartCard('Assessment performance history (%)', 'history', history, 'Score') : html`<div class="empty">Take a quiz to start your performance history.</div>`}</div></div>
      <div class="row g-3 mb-3"><div class="col-md-6"><section class="card-s"><h2>Completed topics</h2>${done.length ? done.map((i) => html`<div class="list-row"><span>${i.topic}</span><span class="chip ok">Done</span></div>`) : html`<p class="muted mb-0">None yet.</p>`}</section></div>
      <div class="col-md-6"><section class="card-s"><h2>Pending activities</h2>${pending.length ? pending.map((i) => html`<div class="list-row"><span>${i.topic}<br><span class="muted small-text">${[!i.topicDone && 'topic', !i.taskDone && 'practice task'].filter(Boolean).join(' and ')} left</span></span><a class="btn-s soft sm" href="#/guide">Open</a></div>`) : html`<p class="muted mb-0">Nothing pending.</p>`}</section></div></div>
      <h2>Assessment history</h2>${attempts.items.length ? attemptTable(attempts.items) : html`<div class="empty">No quiz attempts yet.</div>`}`);
    drawChart($('#by-skill', host), bySkill, { label: 'Guide steps completed (%)', max: 100 });
    drawChart($('#history', host), history, { label: 'Quiz score (%)', type: 'line', max: 100 });
  },
};

const teammates = {
  load: () => Promise.all([api.get('/matching'), api.get('/profile'), api.get('/tags'), api.get('/skills')]),
  view(host, [data, me, tags, skills], { refresh }) {
    const waiting = data.incoming.filter((r) => r.status === 'Pending').length;
    render(host, html`${head('Rule-based peer matching', 'Find Teammates', 'Each suggestion shows its reasons. It does not predict how well you will work together.')}<div id="tabs"></div>`);
    async function act(button, method, path, body, success) {
      try { await runButton(button, () => api.send(method, path, body), { success }); refresh(); } catch (err) { toast(err.message, true); }
    }
    const tone = { Accepted: 'ok', Pending: 'warn', Declined: 'off', Cancelled: 'off' };
    tabs($('#tabs', host), { id: 'team', label: 'Teammate sections', items: [{ key: 'suggestions', label: 'Suggestions' }, { key: 'requests', label: `Requests${waiting ? ` (${waiting})` : ''}` }, { key: 'prefs', label: 'My matching' }], onSelect(key, panel) {
      if (key === 'suggestions') {
        render(panel, !data.enabled ? html`<div class="empty">Matching is turned off by the administrator.</div>` : !(data.prefs.optIn && data.prefs.visible) ? html`<div class="empty">Turn on matching and visibility in “My matching” to see suggestions.</div>`
          : data.suggestions.length ? html`<div class="row g-3">${data.suggestions.map((p) => html`<div class="col-md-6 col-xl-4"><article class="card-s tilt d-flex flex-column"><div class="d-flex gap-3 align-items-center mb-2"><span class="avatar">${p.name[0]}</span><div><h2 class="mb-0">${p.name}</h2><span class="muted small-text">${p.path}</span></div></div><h3>Why recommended</h3><ul>${p.reasons.map((r) => html`<li>${r}</li>`)}</ul>
            <div class="actions mt-auto"><button type="button" class="btn-s ghost sm" data-details="${p.id}">View Match Details</button>${p.pending ? html`<span class="chip gold align-self-center">Request pending</span>` : html`<button type="button" class="btn-s sm" data-magnetic data-send="${p.id}">Send Request</button>`}</div></article></div>`)}</div>`
          : html`<div class="empty">No suggestions yet. Add skills and interests to your profile.</div>`);
        $$('[data-send]', panel).forEach((b) => b.addEventListener('click', () => act(b, 'POST', '/matching/requests', { toId: b.dataset.send }, 'Sent')));
        $$('[data-details]', panel).forEach((b) => b.addEventListener('click', () => {
          const p = data.suggestions.find((x) => x.id === b.dataset.details);
          const d = openDialog(html`<h2>${p.name}</h2><dl class="kv"><dt>Learning path</dt><dd>${p.path}</dd><dt>University</dt><dd>${p.university || 'Not shared'}</dd><dt>Can contribute</dt><dd>${p.contributes.join(', ') || 'Not stated'}</dd><dt>Interests</dt><dd>${p.interests.join(', ') || 'Not stated'}</dd></dl><h3 class="mt-3">Matching reasons</h3><ul>${p.reasons.map((r) => html`<li>${r}</li>`)}</ul><form method="dialog" class="text-end"><button class="btn-s">Close</button></form>`);
          d.setAttribute('aria-label', `Match details for ${p.name}`);
        }));
      } else if (key === 'requests') {
        const row = (r, incoming) => html`<div class="list-row"><span><strong>${r.name}</strong><br><span class="muted small-text">${r.date ? new Date(r.date).toLocaleDateString() : ''}</span></span><span class="actions align-items-center"><span class="chip ${tone[r.status]}">${r.status}</span>${r.status === 'Pending' && (incoming ? html`<button type="button" class="btn-s sm" data-id="${r.id}" data-status="Accepted">Accept</button><button type="button" class="btn-s ghost sm" data-id="${r.id}" data-status="Declined">Decline</button>` : html`<button type="button" class="btn-s ghost sm" data-id="${r.id}" data-status="Cancelled">Cancel request</button>`)}</span></div>`;
        render(panel, html`<div class="row g-3"><div class="col-lg-6"><section class="card-s"><h2>Incoming requests</h2>${data.incoming.length ? data.incoming.map((r) => row(r, true)) : html`<p class="muted">None yet.</p>`}</section></div><div class="col-lg-6"><section class="card-s"><h2>Sent requests</h2>${data.sent.length ? data.sent.map((r) => row(r, false)) : html`<p class="muted">None yet.</p>`}</section></div></div>`);
        $$('[data-status]', panel).forEach((b) => b.addEventListener('click', () => act(b, 'PATCH', `/matching/requests/${b.dataset.id}`, { status: b.dataset.status }, b.dataset.status)));
      } else {
        const strong = me.skills.filter((s) => ['Intermediate', 'Advanced'].includes(s.level)).map((s) => s.name);
        const check = (name, list, chosen) => list.map((x) => html`<label class="me-3 mb-1 d-inline-block"><input type="checkbox" class="form-check-input" name="${name}" value="${x.id}" ${chosen.includes(x.id) ? 'checked' : ''}> ${x.name}</label>`);
        render(panel, html`<div class="card-s mb-3">${toggle('optIn', 'Enable matching', data.prefs.optIn, 'Turn off at any time.')}${toggle('visible', 'Show my profile to other students', data.prefs.visible, 'Name, path, university and skills only. Never your email.')}</div>
          <dl class="card-s kv mb-3"><dt>My learning path</dt><dd>${me.path || 'Not selected'} · <a href="#/paths">Change</a></dd><dt>Skills I can offer</dt><dd>${strong.join(', ') || 'Rate a skill Intermediate or above'} · <a href="#/skills">Manage</a></dd></dl>
          <form class="card-s"><fieldset><legend class="form-label fs-6">My interests</legend>${check('tags', tags.items, me.tags)}</fieldset><fieldset class="mt-2"><legend class="form-label fs-6">Skills I want to learn</legend>${check('wants', skills.items, me.wants)}</fieldset><button class="btn-s mt-3" type="submit">Save preferences</button></form>`);
        bindToggles(panel, async (name, on) => { await api.send('PUT', '/preferences', { [name]: on }); data = await api.get('/matching'); });
        const form = $('form', panel);
        form.addEventListener('submit', (e) => {
          e.preventDefault(); const all = new FormData(form);
          act($('[type=submit]', form), 'PUT', '/profile', { name: me.name, tags: all.getAll('tags'), wants: all.getAll('wants') }, 'Saved');
        });
      }
    } });
  },
};
SS['student/growth'] = { guide, progress, teammates };
})();
