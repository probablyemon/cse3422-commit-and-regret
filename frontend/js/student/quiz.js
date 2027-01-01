// student/quiz
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $, $$ } = SS['core/dom'];
const { api } = SS['core/api'];
const { toast } = SS['core/toast'];
const { confirmDialog } = SS['core/dialog'];
const { head, meter } = SS['core/parts'];
const { runButton } = SS['ui/button-progress'];
const { tabs } = SS['ui/tab-pill'];

const attemptTable = (items) => html`<div class="table-card"><table class="table"><thead><tr><th>Skill</th><th>Date</th><th>Score</th><th>Result</th><th>Actions</th></tr></thead><tbody>${items.map((a) => html`<tr><td>${a.skill}</td><td>${new Date(a.date).toLocaleString()}</td><td>${a.correct}/${a.total} (${a.percentage}%)</td><td>${a.band}</td><td><a href="#/result/${a.id}">Review</a> · <a href="#/quiz/${a.skillId}">Retake</a></td></tr>`)}</tbody></table></div>`;

const assessments = {
  load: () => Promise.all([api.get('/assessments'), api.get('/attempts')]),
  view(host, [list, attempts]) {
    render(host, html`${head('Check your skills', 'Assessments', 'A result is evidence from one attempt, not a full measure of ability.')}<div id="tabs"></div><h2 class="mt-4">Assessment history</h2>${attempts.items.length ? attemptTable(attempts.items) : html`<div class="empty">No attempts yet. Your results will appear here.</div>`}`);
    const categories = [...new Set(list.items.map((a) => a.category))];
    tabs($('#tabs', host), { id: 'quizzes', label: 'Assessment categories', items: [{ key: 'all', label: 'All' }, { key: 'path', label: 'My path' }, ...categories.map((c) => ({ key: c.toLowerCase(), label: c }))], onSelect(key, panel) {
      const shown = list.items.filter((a) => key === 'all' || (key === 'path' ? a.onPath : a.category.toLowerCase() === key));
      render(panel, shown.length ? html`<div class="row g-3">${shown.map((a) => html`<div class="col-sm-6 col-xl-4"><article class="card-s tilt"><div class="card-head"><span class="chip">${a.category}</span>${a.onPath && html`<span class="chip gold">On your path</span>`}</div><h2 class="mt-2">${a.skill}</h2><p class="muted">${a.count} question${a.count === 1 ? '' : 's'} · ${a.last === null ? 'Not attempted' : `Latest ${a.last}%`}</p><a class="btn-s" data-magnetic href="#/quiz/${a.skillId}">${a.last === null ? 'Start quiz' : 'Retake quiz'}</a></article></div>`)}</div>` : html`<div class="empty">No quizzes here yet.</div>`);
    } });
  },
};

const quiz = {
  parent: 'assessments',
  load: (skillId) => api.get(`/assessments/${skillId}`),
  view(host, data, { param, current }) {
    const key = `ss-quiz-${param}`, total = data.questions.length;
    const answers = JSON.parse(sessionStorage.getItem(key) || '{}');
    let index = 0;
    render(host, html`${head('Assessment', `${data.skill} quiz`, 'Correct answers are shown only after you submit.')}<div id="quiz"></div>`);
    const box = $('#quiz', host);
    function paint(focus) {
      const q = data.questions[index], answered = data.questions.filter((x) => x.id in answers).length;
      render(box, html`<div class="d-flex justify-content-between small-text mb-1"><span>Question ${index + 1} of ${total}</span><span>${answered} of ${total} answered</span></div>${meter(Math.round(answered / total * 100), 'Questions answered')}
        <nav class="actions my-3" aria-label="Question navigation">${data.questions.map((x, i) => html`<button type="button" class="qnum ${x.id in answers ? 'done' : ''}" data-go="${i}" aria-label="Question ${i + 1}${x.id in answers ? ', answered' : ''}" ${i === index ? 'aria-current=step' : ''}>${i + 1}</button>`)}</nav>
        <fieldset class="card-s mb-3"><legend class="fs-5 fw-bold">${q.prompt}</legend><div class="d-grid gap-2">${q.options.map((o, i) => html`<label class="quiz-option"><input type="radio" name="answer" value="${i}" ${answers[q.id] === i ? 'checked' : ''}><span>${o}</span></label>`)}</div></fieldset>
        <div class="actions"><button type="button" class="btn-s ghost" data-go="${index - 1}" ${index ? '' : 'disabled'}>← Previous</button><button type="button" class="btn-s ghost" data-go="${index + 1}" ${index < total - 1 ? '' : 'disabled'}>Next →</button><button type="button" class="btn-s" data-magnetic data-submit>Submit assessment</button></div>`);
      $$('[data-go]', box).forEach((b) => b.addEventListener('click', () => { index = +b.dataset.go; paint(true); }));
      // selecting an answer updates counters without re-rendering, so keyboard focus stays put
      $$('[name=answer]', box).forEach((r) => r.addEventListener('change', () => {
        answers[q.id] = +r.value; sessionStorage.setItem(key, JSON.stringify(answers));
        const n = data.questions.filter((x) => x.id in answers).length;
        box.firstElementChild.lastElementChild.textContent = `${n} of ${total} answered`;
        $('.meter span', box).style.width = `${n / total * 100}%`;
        $(`.qnum[data-go="${index}"]`, box).classList.add('done');
      }));
      $('[data-submit]', box).addEventListener('click', submit);
      if (focus) $('[name=answer]', box).focus();
    }
    async function submit(e) {
      const button = e.currentTarget, missing = data.questions.findIndex((x) => !(x.id in answers));
      if (missing >= 0) { toast(`Question ${missing + 1} has no answer yet.`, true); index = missing; return paint(true); }
      if (!await confirmDialog('Submit assessment?', `You answered all ${total} questions. You cannot change them after submitting.`, 'Submit', '')) return;
      try {
        const r = await runButton(button, () => api.send('POST', `/assessments/${param}/attempts`, { answers }), { success: 'Scored' });
        sessionStorage.removeItem(key); if (current()) location.hash = `#/result/${r.id}`;
      } catch (err) { toast(err.message, true); }
    }
    paint();
  },
};

const result = {
  parent: 'assessments',
  load: async (id) => { const attempt = await api.get(`/attempts/${id}`); return { attempt, gaps: await api.get('/gaps') }; },
  view(host, { attempt: a, gaps }) {
    const wrong = a.review.filter((r) => !r.ok), gap = gaps.items.find((g) => g.skillId === a.skillId);
    const levels = [...new Set(a.review.map((r) => r.difficulty))];
    render(host, html`${head('Result', `${a.skill}: ${a.band}`, 'This reflects one attempt.')}
      <section class="banner"><div class="ring" style="--p:${a.percentage}"><b>${a.percentage}%</b></div><div class="grow"><h2>Total score: ${a.correct} of ${a.total} correct</h2><p class="mb-0">Performance in ${a.skill}: ${a.band}</p></div></section>
      <div class="row g-3 mb-3"><div class="col-md-6"><section class="card-s"><h2>Areas to improve</h2>${wrong.length ? html`<ul class="mb-0">${wrong.map((r) => html`<li>${r.explanation}</li>`)}</ul>` : html`<p class="mb-0">No wrong answers in this attempt.</p>`}<p class="muted small-text mt-2 mb-0">${levels.map((l) => `${l}: ${a.review.filter((r) => r.difficulty === l && r.ok).length}/${a.review.filter((r) => r.difficulty === l).length}`).join(' · ')}</p></section></div>
      <div class="col-md-6"><section class="card-s"><h2>Suggested next step</h2><p>${gap ? gap.action : 'This skill is not part of your current path. Retake later to track it.'}</p><div class="actions"><a class="btn-s" data-magnetic href="#/guide">Open Learning Guide</a><a class="btn-s ghost" href="#/skills/gap">View skill gaps</a><a class="btn-s ghost" href="#/quiz/${a.skillId}">Retake</a></div></section></div></div>
      <h2>Answer review</h2>${a.review.map((r, n) => html`<article class="card-s mb-3"><h3>${n + 1}. ${r.prompt}</h3><p class="mb-1"><span class="chip ${r.ok ? 'ok' : 'warn'}">${r.ok ? 'Correct' : 'Review this'}</span> Your answer: ${r.chosen}</p>${!r.ok && html`<p class="mb-1">Correct answer: <strong>${r.answer}</strong></p>`}<p class="muted mb-0">${r.explanation}</p></article>`)}`);
  },
};
SS['student/quiz'] = { attemptTable, assessments, quiz, result };
})();
