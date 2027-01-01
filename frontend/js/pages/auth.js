// pages/auth
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $, formData } = SS['core/dom'];
const { api } = SS['core/api'];
const { onSubmit } = SS['core/forms'];
const { magnetic } = SS['ui/magnetic-button'];
const { USE_MOCK } = SS['config'];

const card = $('#auth-card'), mode = card.dataset.mode, register = mode === 'register';
const query = new URLSearchParams(location.search);
const demo = USE_MOCK && !register ? SS['mock/seed'].DEMO[mode] : null;
const notice = query.has('expired') ? 'Your session ended. Please sign in again.' : '';
const input = (name, label, type, auto, { required = true, hint = '' } = {}) => html`<div class="mb-3"><label class="form-label" for="${name}">${label}</label><input class="form-control" id="${name}" name="${name}" type="${type}" autocomplete="${auto}" ${required ? 'required' : ''}>${hint && html`<div class="muted small-text mt-1">${hint}</div>`}</div>`;
const password = (name, label, auto) => html`<div class="mb-3"><label class="form-label" for="${name}">${label}</label><div class="d-flex flex-wrap gap-2"><input class="form-control pw-input" id="${name}" name="${name}" type="password" autocomplete="${auto}" minlength="8" required><button type="button" class="btn-s ghost sm" data-show="${name}" aria-pressed="false">Show</button></div></div>`;

render(card, html`${mode !== 'admin' && html`<nav class="segment" aria-label="Account"><a href="login.html" ${!register ? 'aria-current=page' : ''}>Sign in</a><a href="register.html" ${register ? 'aria-current=page' : ''}>Create account</a></nav>`}
<h2 class="fs-3">${register ? 'Create your account' : mode === 'admin' ? 'Administrator sign in' : 'Sign in to Sikkha-Setu'}</h2>
<p class="muted">${register ? 'It takes less than a minute.' : 'Enter your email and password.'}</p>
${notice && html`<p class="alert-s">${notice}</p>`}
${demo && html`<div class="alert-s small-text mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2"><span><strong>Preview Mode.</strong> Sample data only. ${mode === 'admin' ? 'Administrator' : 'Student'} login:<br>Email <code>${demo.email}</code><br>Password <code>${demo.password}</code></span><button type="button" class="btn-s soft sm" id="fill">Fill sample login</button></div>`}
${register && USE_MOCK && html`<p class="alert-s small-text">Your password is kept only in this browser tab. After closing it, create the account again with the same email to continue with your saved progress.</p>`}
<form>
<p class="alert-s error" data-form-error role="alert" hidden></p>
${register && input('name', 'Full name', 'text', 'name')}
${input('email', 'Email address', 'email', 'username')}
${register && input('university', 'University', 'text', 'organization', { required: false, hint: 'Optional. You can add it later.' })}
${password('password', 'Password', register ? 'new-password' : 'current-password')}
${register && html`<div class="mb-3" style="margin-top:-.6rem"><div class="strength"><span></span></div><div class="muted small-text" id="strength-text" aria-live="polite">Use at least 8 characters.</div></div>`}
${register && password('confirm', 'Confirm password', 'new-password')}
<button class="btn-s w-100 mt-1" type="submit" data-magnetic>${register ? 'Create account' : 'Sign in'}</button>
</form>
<p class="text-center mt-3 mb-0 small-text">${register ? html`Already registered? <a href="login.html">Sign in</a>` : mode === 'admin' ? html`Not an administrator? <a href="login.html">Student sign in</a>` : html`New here? <a href="register.html">Create an account</a>`}</p>`);

const form = $('form', card);
card.addEventListener('click', (e) => {
  const show = e.target.closest('[data-show]');
  if (show) { const el = form.elements[show.dataset.show], on = el.type === 'password'; el.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; show.setAttribute('aria-pressed', String(on)); }
  if (e.target.id === 'fill') { form.elements.email.value = demo.email; form.elements.password.value = demo.password; }
});
if (register) form.elements.password.addEventListener('input', (e) => {
  const v = e.target.value, score = [v.length >= 8, v.length >= 12, /[A-Z]/.test(v) && /[a-z]/.test(v), /\d|\W/.test(v)].filter(Boolean).length;
  const bar = $('.strength span', card);
  bar.style.width = `${score * 25}%`; bar.style.background = score < 2 ? 'var(--danger)' : score < 4 ? 'var(--gold)' : 'var(--ok)';
  $('#strength-text', card).textContent = v.length < 8 ? 'Use at least 8 characters.' : ['', 'Weak', 'Fair', 'Good', 'Strong'][score];
});
onSubmit(form, async () => {
  const data = formData(form);
  if (!register) return api.send('POST', '/auth/login', { ...data, role: mode });
  if (data.password !== data.confirm) throw Object.assign(new Error('The passwords do not match.'), { fields: { confirm: 'Does not match the password above.' } });
  await api.send('POST', '/auth/register', data);
  return api.send('POST', '/auth/login', { email: data.email, password: data.password, role: 'student' });
}, {
  success: register ? 'Account created' : 'Signed in',
  after: () => {
    const next = query.get('next');
    location.assign(mode === 'admin' ? `admin-dashboard.html${next?.startsWith('#/') ? next : ''}` : register ? 'student-dashboard.html#/overview' : `student-dashboard.html${next?.startsWith('#/') ? next : ''}`);
  },
});
magnetic();
})();
