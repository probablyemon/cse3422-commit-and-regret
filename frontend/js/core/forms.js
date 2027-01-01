// core/forms
(() => {
'use strict';
const SS = (window.SS ||= {});
const { $, $$ } = SS['core/dom'];
const { runButton } = SS['ui/button-progress'];
const { toast } = SS['core/toast'];
const field = (label, name, attrs = {}) => ({ label, name, attrs });
function showErrors(form, err) {
  $$('.field-error', form).forEach((e) => e.remove());
  $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
  let first;
  for (const [name, message] of Object.entries(err.fields || {})) {
    const input = form.elements[name]; if (!input?.after) continue;
    const note = Object.assign(document.createElement('div'), { className: 'field-error', id: `err-${name}`, textContent: message });
    (input.parentElement.classList.contains('d-flex') ? input.parentElement : input).after(note); input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', note.id); first ??= input;
  }
  const box = $('[data-form-error]', form);
  if (box) { box.textContent = err.message; box.hidden = false; }
  first?.focus();
}
// Wires a form to Button to Progress.
function onSubmit(form, task, { success = 'Saved', after } = {}) {
  form.noValidate = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = $('[type=submit]', form);
    if (button.dataset.state && button.dataset.state !== 'idle') return;
    showErrors(form, { fields: {} }); const box = $('[data-form-error]', form); if (box) box.hidden = true;
    let result;
    // field errors appear as soon as the request fails, without waiting for the button's error state
    const attempt = async () => { try { return await task(); } catch (err) { showErrors(form, err); if (!box) toast(err.message, true); throw err; } };
    try { result = await runButton(button, attempt, { success }); }
    catch { return; }
    after?.(result);
  });
}
SS['core/forms'] = { field, showErrors, onSubmit };
})();
