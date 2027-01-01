// admin/crud
(() => {
'use strict';
const SS = (window.SS ||= {});
// One list + dialog editor, configured per content type.
const { html, render, $, $$, formData, safeUrl } = SS['core/dom'];
const { api } = SS['core/api'];
const { toast } = SS['core/toast'];
const { onSubmit } = SS['core/forms'];
const { openDialog } = SS['core/dialog'];
const { head } = SS['core/parts'];
const { tabs } = SS['ui/tab-pill'];
const { holdToConfirm } = SS['ui/hold-to-confirm'];
const { runButton } = SS['ui/button-progress'];

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const text = (name, label, type = 'text') => ({ name, label, type });
const pick = (name, label, options) => ({ name, label, type: 'select', options });
const skill = { name: 'skillId', label: 'Skill tag', type: 'skill' };
const difficulty = pick('difficulty', 'Difficulty level', LEVELS);
const TYPES = {
  paths: { title: 'Learning Paths', one: 'learning path', main: 'title', intro: 'Career paths with objectives, required skills and target levels.', sub: (x, c) => `${x.difficulty} · ${x.duration} · ${Object.entries(x.targets).map(([id, l]) => `${c.skill[id]}: ${l}`).join(', ')}`,
    fields: [text('title', 'Title'), text('description', 'Description', 'area'), difficulty, text('duration', 'Estimated duration'), text('objectives', 'Learning objectives (one per line)', 'lines'), { name: 'targets', label: 'Required skills and target levels', type: 'targets' }] },
  skills: { title: 'Skills', one: 'skill', main: 'name', intro: 'Scale used everywhere: No Knowledge, Beginner, Intermediate, Advanced.', sub: (x, c) => `${x.category} · used in ${c.paths.filter((p) => x.id in p.targets).length} path(s)`,
    fields: [text('name', 'Name'), text('category', 'Category'), { name: 'description', label: 'What this skill covers', type: 'area', optional: true }, { name: 'pathTargets', label: 'Paths that require it, with target level', type: 'pathTargets' }] },
  questions: { title: 'Assessment Questions', one: 'question', main: 'prompt', intro: 'Correct answers stay hidden from students until they submit.', sub: (x, c) => `${c.skill[x.skillId]} · ${x.difficulty}`,
    fields: [skill, difficulty, text('prompt', 'Question', 'area'), { name: 'options', label: 'Options (select the correct one)', type: 'options' }, text('explanation', 'Explanation shown after submission', 'area')] },
  resources: { title: 'Learning Resources', one: 'resource', main: 'title', intro: 'Material linked from the learning guide.', sub: (x, c) => `${c.skill[x.skillId]} · ${x.type} · ${x.difficulty}`,
    fields: [skill, text('title', 'Title'), text('description', 'Description', 'area'), text('url', 'URL (https)', 'url'), pick('type', 'Resource type', ['Documentation', 'Guide', 'Video', 'Practice']), difficulty] },
  'guide-items': { title: 'Learning topics', one: 'topic', main: 'topic', intro: '', sub: (x, c) => `${c.skill[x.skillId]} · step ${x.sequence} · ${x.minutes} min · ${(x.resourceIds || []).length} resource(s)`,
    fields: [skill, text('topic', 'Topic title'), text('summary', 'Short explanation', 'area'), text('objectives', 'Learning objectives (one per line)', 'lines'), text('task', 'Practice task', 'area'), text('exercise', 'Mini-exercise', 'area'), text('minutes', 'Estimated study time (minutes)', 'number'), text('sequence', 'Order', 'number'), { name: 'resourceIds', label: 'Assigned resources', type: 'resources' }] },
  tags: { title: 'Interest tags', one: 'tag', main: 'name', intro: '', sub: () => '', fields: [text('name', 'Name')] },
};
const option = (v, label, sel) => html`<option value="${v}" ${sel ? 'selected' : ''}>${label}</option>`;

function control(f, item, ctx) {
  const id = `f-${f.name}`, value = item?.[f.name] ?? (f.type === 'number' ? 1 : '');
  if (f.type === 'targets' || f.type === 'pathTargets') {
    const rows = f.type === 'targets' ? ctx.skills.map((s) => [s.id, s.name, value?.[s.id]]) : ctx.paths.map((p) => [p.id, p.title, item ? p.targets[item.id] : '']);
    return html`<fieldset class="mb-3"><legend class="form-label fs-6">${f.label}</legend><div class="row g-2">${rows.map(([k, name, sel]) => html`<div class="col-sm-6"><label class="small-text" for="${f.name}-${k}">${name}</label><select class="form-select" id="${f.name}-${k}" name="${f.name}:${k}">${option('', 'Not required', !sel)}${LEVELS.map((l) => option(l, l, sel === l))}</select></div>`)}</div></fieldset>`;
  }
  if (f.type === 'resources') return html`<fieldset class="mb-3"><legend class="form-label fs-6">${f.label}</legend>${ctx.resources.map((r) => html`<label class="d-block"><input type="checkbox" class="form-check-input" name="resourceIds" value="${r.id}" ${(item?.resourceIds || []).includes(r.id) ? 'checked' : ''}> ${r.title} <span class="muted small-text">(${ctx.skill[r.skillId]})</span></label>`)}</fieldset>`;
  if (f.type === 'options') return html`<fieldset class="mb-3"><legend class="form-label fs-6">${f.label}</legend>${[0, 1, 2, 3].map((i) => html`<div class="d-flex gap-2 align-items-center mb-2"><input type="radio" class="form-check-input" name="correct" value="${i}" aria-label="Option ${i + 1} is correct" ${(item?.correct ?? 0) === i ? 'checked' : ''}><input class="form-control" name="option${i}" aria-label="Option ${i + 1}" value="${value[i] ?? ''}" required></div>`)}</fieldset>`;
  const req = f.optional ? '' : 'required';
  const input = f.type === 'area' || f.type === 'lines' ? html`<textarea class="form-control" id="${id}" name="${f.name}" rows="${f.type === 'lines' ? 3 : 2}" ${req}>${Array.isArray(value) ? value.join('\n') : value}</textarea>`
    : f.type === 'skill' ? html`<select class="form-select" id="${id}" name="${f.name}">${ctx.skills.map((s) => option(s.id, s.name, s.id === value))}</select>`
    : f.type === 'select' ? html`<select class="form-select" id="${id}" name="${f.name}">${f.options.map((o) => option(o, o, o === value))}</select>`
    : html`<input class="form-control" id="${id}" name="${f.name}" type="${f.type}" value="${value}" ${f.type === 'number' ? 'min="1"' : ''} ${req}>`;
  return html`<div class="mb-3"><label class="form-label" for="${id}">${f.label}</label>${input}</div>`;
}

function payload(form, type) {
  const raw = formData(form), body = {};
  for (const f of type.fields) {
    if (f.type === 'targets' || f.type === 'pathTargets') body[f.name] = Object.fromEntries(Object.entries(raw).filter(([k, v]) => k.startsWith(`${f.name}:`) && v).map(([k, v]) => [k.slice(f.name.length + 1), v]));
    else if (f.type === 'options') { body.options = [0, 1, 2, 3].map((i) => raw[`option${i}`].trim()); body.correct = Number(raw.correct); }
    else if (f.type === 'resources') body.resourceIds = new FormData(form).getAll('resourceIds');
    else if (f.type === 'lines') body[f.name] = raw[f.name].split('\n').map((s) => s.trim()).filter(Boolean);
    else body[f.name] = f.type === 'number' ? Number(raw[f.name]) : raw[f.name].trim();
  }
  return body;
}

function preview(key, x, ctx) {
  const body = key === 'questions' ? html`<p class="eyebrow">Student view · ${ctx.skill[x.skillId]} · ${x.difficulty}</p><h3>${x.prompt}</h3><div class="d-grid gap-2">${x.options.map((o) => html`<label class="quiz-option"><input type="radio" name="preview"><span>${o}</span></label>`)}</div><p class="muted small-text mt-2">The correct answer is not sent to students before submission.</p>`
    : key === 'resources' ? html`<h3>${x.title}</h3><p>${x.description}</p><p><a class="btn-s soft" href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">Open resource ↗</a></p>`
    : key === 'paths' ? html`<h3>${x.title}</h3><p>${x.description}</p><ul>${x.objectives.map((o) => html`<li>${o}</li>`)}</ul><ul>${Object.entries(x.targets).map(([id, l]) => html`<li>${ctx.skill[id]}: ${l}</li>`)}</ul>`
    : key === 'skills' ? html`<h3>${x.name}</h3><p>${x.description || 'No description.'}</p><ul>${ctx.paths.filter((p) => x.id in p.targets).map((p) => html`<li>${p.title}: ${p.targets[x.id]}</li>`)}</ul>`
    : html`<h3>${x.topic || x.name}</h3><p>${x.summary || ''}</p>${x.task && html`<p><strong>Task:</strong> ${x.task}<br><strong>Exercise:</strong> ${x.exercise}</p>`}`;
  openDialog(html`${body}<form method="dialog" class="text-end mt-3"><button class="btn-s">Close</button></form>`);
}

async function crudPanel(host, key, heading = '') {
  const type = TYPES[key];
  const [data, skills, paths, resources] = await Promise.all([key, 'skills', 'paths', 'resources'].map((k) => api.get(`/admin/${k}`)));
  const ctx = { skills: skills.items, paths: paths.items, resources: resources.items, skill: Object.fromEntries(skills.items.map((s) => [s.id, s.name])) };
  const again = () => crudPanel(host, key, heading);
  const view = { questions: 'Preview', resources: 'Preview' }[key] || 'View';
  const add = html`<button type="button" class="btn-s" data-magnetic data-add>Add ${type.one}</button>`;
  render(host, html`${heading ? head('Content', type.title, type.intro, add) : html`<p>${add}</p>`}
    <div class="filters"><input class="form-control" data-filter aria-label="Filter ${type.title}" placeholder="Filter ${type.title.toLowerCase()}">${key === 'questions' && html`<a class="btn-s ghost" data-previewall role="button" tabindex="0" style="max-width:220px">Preview Assessment</a>`}</div>
    ${data.items.length ? data.items.map((x) => html`<article class="card-s mb-2 d-flex flex-wrap justify-content-between align-items-center gap-2" data-text="${`${x[type.main]} ${type.sub(x, ctx)}`.toLowerCase()}"><div class="flex-grow-1" style="flex-basis:240px"><strong>${x[type.main]}</strong><div class="muted small-text">${type.sub(x, ctx)}</div></div><div class="actions"><button type="button" class="btn-s soft sm" data-see="${x.id}">${view}</button><button type="button" class="btn-s ghost sm" data-edit="${x.id}">Edit</button><button type="button" class="btn-s danger sm" data-del="${x.id}">Hold to delete</button></div></article>`) : html`<div class="empty">Nothing here yet. Use “Add ${type.one}”.</div>`}`);
  const find = (id) => data.items.find((x) => x.id === id);
  function edit(item) {
    const d = openDialog(html`<h2>${item ? 'Edit' : 'Add'} ${type.one}</h2><form><p class="alert-s error" data-form-error role="alert" hidden></p>${type.fields.map((f) => control(f, item, ctx))}<div class="actions justify-content-end"><button type="button" class="btn-s ghost" data-cancel>Cancel</button><button type="submit" class="btn-s">Save</button></div></form>`);
    const form = $('form', d);
    $('[data-cancel]', d).addEventListener('click', () => d.close());
    onSubmit(form, () => api.send(item ? 'PUT' : 'POST', `/admin/${key}${item ? `/${item.id}` : ''}`, payload(form, type)), { after: () => { d.close(); toast('Saved.'); again(); } });
  }
  $('[data-add]', host).addEventListener('click', () => edit());
  $$('[data-see]', host).forEach((b) => b.addEventListener('click', () => preview(key, find(b.dataset.see), ctx)));
  $$('[data-edit]', host).forEach((b) => b.addEventListener('click', () => edit(find(b.dataset.edit))));
  for (const b of $$('[data-del]', host)) {
    const item = find(b.dataset.del);
    holdToConfirm(b, { title: `Delete this ${type.one}?`, message: item[type.main], onConfirm: async (button) => {
      try { await runButton(button, () => api.send('DELETE', `/admin/${key}/${item.id}`), { success: 'Deleted', error: 'Not deleted' }); again(); } catch (err) { toast(err.message, true); }
    } });
  }
  $('[data-filter]', host).addEventListener('input', (e) => { const t = e.target.value.trim().toLowerCase(); $$('[data-text]', host).forEach((el) => el.classList.toggle('d-none', !el.dataset.text.includes(t))); });
  const all = $('[data-previewall]', host);
  const previewAll = () => {
    const d = openDialog(html`<h2>Preview assessment</h2><select class="form-select mb-3" aria-label="Skill">${ctx.skills.map((s) => option(s.id, s.name))}</select><div data-list></div><form method="dialog" class="text-end"><button class="btn-s">Close</button></form>`);
    const select = $('select', d);
    const paint = () => { const qs = data.items.filter((q) => q.skillId === select.value); render($('[data-list]', d), qs.length ? qs.map((q, n) => html`<fieldset class="mb-3"><legend class="fs-6 fw-bold">${n + 1}. ${q.prompt}</legend>${q.options.map((o) => html`<label class="d-block"><input type="radio" class="form-check-input" name="${q.id}"> ${o}</label>`)}</fieldset>`) : html`<p class="muted">No questions for this skill.</p>`); };
    select.addEventListener('change', paint); paint();
  };
  all?.addEventListener('click', previewAll);
  all?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); previewAll(); } });
}

const page = (key) => ({ load: () => api.get(`/admin/${key}`), view: (host) => { crudPanel(host, key, true); } });
const crudPages = {
  paths: page('paths'), skills: page('skills'), questions: page('questions'),
  resources: {
    load: () => api.get('/admin/resources'),
    view(host, data, { param }) {
      render(host, html`${head('Content', 'Learning Resources', 'Resources and the learning topics they are assigned to.')}<div id="tabs"></div>`);
      tabs($('#tabs', host), { id: 'resources', initial: param, label: 'Learning content', items: [{ key: 'list', label: 'Resources' }, { key: 'topics', label: 'Learning topics' }], onSelect: (key, panel) => { crudPanel(panel, key === 'topics' ? 'guide-items' : 'resources'); } });
    },
  },
};
SS['admin/crud'] = { crudPanel, crudPages };
})();
