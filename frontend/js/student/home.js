// student/home
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $, $$, formData } = SS['core/dom'];
const { api } = SS['core/api'];
const { onSubmit } = SS['core/forms'];
const { toast } = SS['core/toast'];
const { openDialog } = SS['core/dialog'];
const { head, stat, meter } = SS['core/parts'];
const { runButton } = SS['ui/button-progress'];
const { heart, bindHearts } = SS['ui/liquid-heart'];
const { tabs } = SS['ui/tab-pill'];
const { toggle, bindToggles } = SS['ui/toggle-squash'];

const saveHeart = (kind, id, on) => api.send('PUT', `/${kind}/x/${id}`, { on });
const pct = (items) => items.length ? Math.round(items.reduce((n, i) => n + i.topicDone + i.taskDone, 0) / (items.length * 2) * 100) : 0;
const STATUS = { practice: ['warn', 'Needs more practice'], 'not-assessed': ['off', 'Not assessed'], met: ['ok', 'Target met'] };
const LEVELS = ['No Knowledge', 'Beginner', 'Intermediate', 'Advanced'];

const overview = {
  load: () => Promise.all([api.get('/guide'), api.get('/gaps'), api.get('/attempts'), api.get('/matching'), api.get('/profile')]),
  view(host, [guide, gaps, attempts, matching, me]) {
    const done = guide.items.filter((i) => i.state === 'completed'), open = guide.items.filter((i) => i.state !== 'completed');
    const next = gaps.items.find((g) => g.status !== 'met'), progress = pct(guide.items);
    const levels = LEVELS.map((l) => [l, me.skills.filter((s) => s.level === l).length]);
    const pending = matching.incoming.filter((r) => r.status === 'Pending').length;
    const step = !guide.path ? { title: 'Choose your learning path', text: 'Your guide and skill targets depend on it.', href: '#/paths', cta: 'Explore paths' }
      : next?.status === 'not-assessed' ? { title: `Check your ${next.skill} skill`, text: next.reason, href: `#/quiz/${next.skillId}`, cta: 'Take the quiz' }
      : next ? { title: `Practise ${next.skill}`, text: next.reason, href: '#/guide', cta: 'Open the guide' }
      : { title: 'Your path targets are met', text: 'Keep practising or explore another path.', href: '#/paths', cta: 'View paths' };
    render(host, html`<section class="banner"><span class="avatar lg" aria-hidden="true">${me.name[0]}</span>
        <div class="grow"><p class="mb-0">Welcome back,</p><h1>${me.name}</h1><p class="mb-2">${guide.path ? `Learning path: ${guide.path}` : 'No learning path selected yet'}</p>
        <div class="actions"><a class="btn-s gold" data-magnetic href="${guide.path ? '#/guide' : '#/paths'}">Continue Learning</a><a class="btn-s ghost" href="#/profile">Edit Profile</a></div></div>
        <div class="ring" style="--p:${progress}" role="img" aria-label="Overall learning progress ${progress} percent"><b>${progress}%</b></div></section>
      <div class="row g-3 mb-3">${stat('Completed activities', done.length, '#/progress', 'guide topics')}${stat('Pending activities', open.length, '#/guide', 'guide topics')}${stat('Quiz attempts', attempts.items.length, '#/assessments')}${stat('Requests waiting', pending, '#/teammates')}</div>
      <div class="row g-3 mb-3">
        <div class="col-lg-7"><section class="card-s"><p class="eyebrow">Recommended next action</p><h2>${step.title}</h2><p>${step.text}</p><a class="btn-s" data-magnetic href="${step.href}">${step.cta} →</a></section></div>
        <div class="col-lg-5"><section class="card-s"><h2>Skill level summary</h2><p class="muted small-text">Your own ratings (${me.skills.length} skill${me.skills.length === 1 ? '' : 's'})</p>${levels.map(([l, n]) => html`<div class="d-flex justify-content-between small-text"><span>${l}</span><strong>${n}</strong></div>${meter(me.skills.length ? Math.round(n / me.skills.length * 100) : 0, `${l} skills`)}`)}<div class="actions mt-3"><a class="btn-s soft sm" href="#/skills">View My Skills</a><a class="btn-s soft sm" href="#/skills/gap">Skill gaps</a></div></section></div>
      </div>
      <div class="row g-3">
        <div class="col-lg-7"><section class="card-s"><h2>Recent assessment results</h2>${attempts.items.length ? attempts.items.slice(0, 3).map((a) => html`<div class="list-row"><span><strong>${a.skill}</strong> · ${new Date(a.date).toLocaleDateString()}</span><span><span class="chip">${a.percentage}% · ${a.band}</span> <a href="#/result/${a.id}">Review</a></span></div>`) : html`<p class="muted">No attempts yet.</p>`}<div class="actions mt-3"><a class="btn-s soft sm" href="#/assessments">Start Assessment</a><a class="btn-s soft sm" href="#/progress">View Progress</a></div></section></div>
        <div class="col-lg-5"><section class="card-s"><h2>Pending activities</h2>${open.length ? open.slice(0, 4).map((i) => html`<div class="list-row"><span>${i.topic}</span><span class="chip ${i.state === 'ongoing' ? 'gold' : 'off'}">${i.state}</span></div>`) : html`<p class="muted">${guide.path ? 'All topics are complete.' : 'Choose a path to see activities.'}</p>`}<a class="btn-s soft sm mt-3" href="#/guide">Open Learning Guide</a></section></div>
      </div>`);
  },
};

const paths = {
  load: () => Promise.all([api.get('/paths'), api.get('/skills')]),
  view(host, [data, skills], { refresh }) {
    const skillName = Object.fromEntries(skills.items.map((s) => [s.id, s.name]));
    const current = data.items.find((p) => p.selected);
    render(host, html`${head('Explore', 'Learning Paths', 'Your path sets the target skill levels. Changing it keeps the progress you already recorded.')}
      <div class="row g-3">${data.items.map((p) => html`<div class="col-md-6 col-xl-4"><article class="card-s tilt d-flex flex-column">
        <div class="card-head"><div><span class="chip">${p.difficulty}</span> <span class="chip off">${p.duration}</span></div>${heart('favorites', p.id, p.favorite, `Favourite ${p.title}`)}</div>
        <h2 class="mt-2">${p.title}</h2><p class="muted">${p.description}</p><div class="chips mb-3">${p.skills.map((s) => html`<span class="chip">${s}</span>`)}</div>
        <div class="mt-auto d-grid gap-2"><button type="button" class="btn-s ghost" data-view="${p.id}">View Path Details</button>
        ${p.selected ? html`<span class="chip gold text-center py-2">✓ Current path</span>` : html`<button type="button" class="btn-s" data-magnetic data-pick="${p.id}">${current ? 'Change to this path' : 'Select Learning Path'}</button>`}</div></article></div>`)}</div>`);
    bindHearts(host, saveHeart);
    const choose = async (button) => {
      try { await runButton(button, () => api.send('PUT', '/goal', { pathId: button.dataset.pick }), { success: 'Selected' }); toast('Learning path updated.'); refresh(); }
      catch (err) { toast(err.message, true); }
    };
    $$('[data-pick]', host).forEach((b) => b.addEventListener('click', () => choose(b)));
    $$('[data-view]', host).forEach((b) => b.addEventListener('click', () => {
      const p = data.items.find((x) => x.id === b.dataset.view);
      const d = openDialog(html`<h2>${p.title}</h2><p>${p.description}</p><dl class="kv mb-3"><dt>Difficulty</dt><dd>${p.difficulty}</dd><dt>Estimated duration</dt><dd>${p.duration}</dd></dl>
        <h3>Learning objectives</h3><ul>${p.objectives.map((o) => html`<li>${o}</li>`)}</ul><h3>Required skills and targets</h3><ul>${Object.entries(p.targets).map(([id, level]) => html`<li>${skillName[id]}: ${level}</li>`)}</ul>
        <div class="actions justify-content-end"><button type="button" class="btn-s ghost" data-close>Close</button><a class="btn-s soft" href="#/skills/required">Explore Required Skills</a>${!p.selected && html`<button type="button" class="btn-s" data-pick="${p.id}">Select Learning Path</button>`}</div>`);
      $('[data-close]', d).addEventListener('click', () => d.close());
      $('[data-pick]', d)?.addEventListener('click', (e) => choose(e.currentTarget));
    }));
  },
};

const skills = {
  load: () => Promise.all([api.get('/skills'), api.get('/gaps')]),
  view(host, [data, gaps], { param, refresh }) {
    render(host, html`${head('Self-assessment', 'My Skills', 'A self-rating is your own estimate. It is not a verified assessment result; quizzes are kept separately.')}<div id="tabs"></div>`);
    const mine = () => data.items.filter((s) => s.level);
    const levels = () => Object.fromEntries(mine().map((s) => [s.id, s.level]));
    tabs($('#tabs', host), { id: 'skills', initial: param, label: 'Skill views', items: [{ key: 'mine', label: 'My skills' }, { key: 'required', label: 'Required skills' }, { key: 'gap', label: 'Skill gap' }], onSelect(key, panel) {
      if (key === 'mine') {
        const others = data.items.filter((s) => !s.level);
        render(panel, html`<form class="card-s mb-3 d-flex flex-wrap gap-2 align-items-end" data-add><div class="flex-grow-1"><label class="form-label" for="add">Add a skill</label><select class="form-select" id="add" name="skill" ${others.length ? '' : 'disabled'}>${others.map((s) => html`<option value="${s.id}">${s.name} (${s.category})</option>`)}</select></div><button type="submit" class="btn-s" ${others.length ? '' : 'disabled'}>Add Skill</button></form>
          ${mine().length ? html`<form data-save>${[...new Set(mine().map((s) => s.category))].map((c) => html`<section class="card-s mb-3"><h2>${c}</h2>${mine().filter((s) => s.category === c).map((s) => html`<div class="list-row"><label class="flex-grow-1" for="lv-${s.id}"><strong>${s.name}</strong><br><span class="muted small-text">Target: ${s.target || 'not required by your path'}</span></label><select class="form-select w-auto" id="lv-${s.id}" data-skill="${s.id}">${data.levels.map((l) => html`<option ${l === s.level ? 'selected' : ''}>${l}</option>`)}</select><button type="button" class="btn-s ghost sm" data-remove="${s.id}">Remove</button></div>`)}</section>`)}<button class="btn-s" type="submit" data-magnetic>Save Changes</button> <span class="muted small-text" id="unsaved" hidden>Unsaved changes</span></form>`
            : html`<div class="empty">No skills added yet. Add one above.</div>`}`);
        $('[data-add]', panel).addEventListener('submit', async (e) => {
          e.preventDefault(); const id = e.target.elements.skill.value;
          try { await runButton($('[type=submit]', e.target), () => api.send('PUT', '/skills/mine', { levels: { ...levels(), [id]: 'Beginner' } }), { success: 'Added' }); refresh(); } catch (err) { toast(err.message, true); }
        });
        $$('[data-remove]', panel).forEach((b) => b.addEventListener('click', async () => {
          const next = levels(); delete next[b.dataset.remove];
          try { await runButton(b, () => api.send('PUT', '/skills/mine', { levels: next }), { success: 'Removed' }); refresh(); } catch (err) { toast(err.message, true); }
        }));
        const form = $('[data-save]', panel);
        if (form) {
          form.addEventListener('change', () => { $('#unsaved', form).hidden = false; });
          onSubmit(form, async () => { await api.send('PUT', '/skills/mine', { levels: Object.fromEntries($$('[data-skill]', form).map((s) => [s.dataset.skill, s.value])) }); }, { after: refresh });
        }
      } else if (key === 'required') {
        const needed = data.items.filter((s) => s.target);
        render(panel, needed.length ? html`<div class="table-card"><table class="table"><thead><tr><th>Skill</th><th>Category</th><th>Your rating</th><th>Target</th></tr></thead><tbody>${needed.map((s) => html`<tr><td><strong>${s.name}</strong></td><td>${s.category}</td><td>${s.level || 'Not added'}</td><td><span class="chip gold">${s.target}</span></td></tr>`)}</tbody></table></div>` : html`<div class="empty"><p>Choose a path to see its required skills.</p><a class="btn-s" href="#/paths">Choose a path</a></div>`);
      } else {
        render(panel, gaps.items.length ? html`<p class="muted">Rule: target level minus your rating, checked against your latest quiz score. No AI is involved.</p><div class="row g-3">${gaps.items.map((g) => html`<div class="col-md-6"><article class="card-s"><div class="card-head"><h2>${g.skill}</h2><span class="chip ${STATUS[g.status][0]}">${STATUS[g.status][1]}</span></div>
          <dl class="kv"><dt>Current level</dt><dd>${g.self}</dd><dt>Target level</dt><dd>${g.target}</dd><dt>Gap</dt><dd>${g.levelGap ? `${g.levelGap} proficiency level${g.levelGap > 1 ? 's' : ''}` : 'No level gap'}</dd><dt>Quiz performance</dt><dd>${g.score === null ? 'Not assessed' : `${g.score}% (needs ${g.needed}%)`}</dd><dt>Recommended action</dt><dd>${g.action}</dd></dl>
          <div class="actions mt-3"><a class="btn-s sm" href="#/quiz/${g.skillId}">${g.score === null ? 'Start Assessment' : 'Retake quiz'}</a><a class="btn-s ghost sm" href="#/guide">Open guide</a></div></article></div>`)}</div>` : html`<div class="empty"><p>Choose a path to analyse your gaps.</p><a class="btn-s" href="#/paths">Choose a path</a></div>`);
      }
    } });
  },
};

const profile = {
  load: () => Promise.all([api.get('/profile'), api.get('/tags'), api.get('/skills')]),
  view(host, [me, tags, skillData], { refresh }) {
    render(host, html`${head('Account', 'Profile & Settings', 'Your email is never shown to other students.')}<div id="tabs"></div>`);
    const names = (ids, list) => list.filter((x) => ids.includes(x.id)).map((x) => x.name).join(', ') || 'None yet';
    const checks = (name, list, chosen) => list.map((x) => html`<label class="me-3 mb-1 d-inline-block"><input type="checkbox" class="form-check-input" name="${name}" value="${x.id}" ${chosen.includes(x.id) ? 'checked' : ''}> ${x.name}</label>`);
    const field = (name, label, value) => html`<div class="col-md-6"><label class="form-label" for="${name}">${label}</label><input class="form-control" id="${name}" name="${name}" value="${value}" ${name === 'name' ? 'required' : ''}></div>`;
    tabs($('#tabs', host), { id: 'profile', label: 'Profile sections', items: [{ key: 'details', label: 'Profile' }, { key: 'settings', label: 'Settings' }, { key: 'security', label: 'Security' }], onSelect(key, panel) {
      if (key === 'details') {
        const read = () => {
          render(panel, html`<section class="card-s"><div class="d-flex align-items-center gap-3 mb-3"><span class="avatar lg">${me.name[0]}</span><div><h2 class="mb-0">${me.name}</h2><span class="muted">${me.email}</span></div></div>
            <dl class="kv"><dt>University</dt><dd>${me.university || 'Not added'}</dd><dt>Department</dt><dd>${me.department || 'Not added'}</dd><dt>Academic year</dt><dd>${me.year || 'Not added'}</dd><dt>Learning path</dt><dd>${me.path || 'Not selected'} · <a href="#/paths">Change</a></dd><dt>Interests</dt><dd>${names(me.tags, tags.items)}</dd><dt>Selected skills</dt><dd>${me.skills.map((s) => `${s.name} (${s.level})`).join(', ') || 'None yet'} · <a href="#/skills">Manage</a></dd><dt>Wants to learn</dt><dd>${names(me.wants, skillData.items)}</dd><dt>Matching</dt><dd>${me.prefs.optIn ? 'Opted in' : 'Opted out'}, ${me.prefs.visible ? 'visible' : 'hidden'}</dd></dl>
            <button type="button" class="btn-s mt-3" data-edit>Edit Profile</button></section>`);
          $('[data-edit]', panel).addEventListener('click', edit);
        };
        const edit = () => {
          render(panel, html`<form class="card-s"><p class="alert-s error" data-form-error hidden></p><div class="row g-3">${field('name', 'Full name', me.name)}<div class="col-md-6"><label class="form-label" for="email">Email (cannot be changed)</label><input class="form-control" id="email" value="${me.email}" disabled></div>${field('university', 'University', me.university)}${field('department', 'Department', me.department)}${field('year', 'Academic year', me.year)}</div>
            <fieldset class="mt-3"><legend class="form-label fs-6">Learning interests</legend>${checks('tags', tags.items, me.tags)}</fieldset><fieldset class="mt-2"><legend class="form-label fs-6">Skills I want to learn</legend>${checks('wants', skillData.items, me.wants)}</fieldset>
            <div class="actions mt-3"><button class="btn-s" type="submit" data-magnetic>Save Changes</button><button type="button" class="btn-s ghost" data-cancel>Cancel</button></div></form>`);
          const form = $('form', panel);
          $('[data-cancel]', form).addEventListener('click', read);
          form.elements.name.focus();
          onSubmit(form, async () => { const all = new FormData(form); me = await api.send('PUT', '/profile', { ...formData(form), tags: all.getAll('tags'), wants: all.getAll('wants') }); }, { after: () => { toast('Profile saved.'); refresh(); } });
        };
        read();
      } else if (key === 'settings') {
        render(panel, html`<div class="card-s">${toggle('optIn', 'Opt in to teammate matching', me.prefs.optIn)}${toggle('visible', 'Show my profile to other students', me.prefs.visible)}${toggle('requestAlerts', 'Collaboration request alerts', me.prefs.requestAlerts)}${toggle('emailNotices', 'Email notifications', me.prefs.emailNotices, 'Saved as a preference only; no email is sent.')}</div>`);
        bindToggles(panel, async (name, on) => { me.prefs = await api.send('PUT', '/preferences', { [name]: on }); });
      } else {
        render(panel, html`<form class="card-s" style="max-width:480px"><p class="alert-s error" data-form-error hidden></p>
          <label class="form-label" for="current">Current password</label><input class="form-control mb-3" id="current" name="current" type="password" autocomplete="current-password" required>
          <label class="form-label" for="next">New password</label><input class="form-control mb-3" id="next" name="next" type="password" autocomplete="new-password" minlength="8" required>
          <button class="btn-s" type="submit">Change password</button></form>`);
        const form = $('form', panel);
        onSubmit(form, () => api.send('POST', '/auth/password', formData(form)), { success: 'Password changed', after: () => { form.reset(); toast('Password changed for this preview tab.'); } });
      }
    } });
  },
};
SS['student/home'] = { saveHeart, pct, STATUS, overview, paths, skills, profile };
})();
