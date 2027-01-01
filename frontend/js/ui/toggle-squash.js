// ui/toggle-squash
(() => {
'use strict';
const SS = (window.SS ||= {});
// 04 Toggle Squash. Render toggle(), then call bindToggles with an async save.
const { html, $$ } = SS['core/dom'];
const { toast } = SS['core/toast'];
const toggle = (name, label, on, hint = '') => html`<div class="sw-row"><div><strong id="lbl-${name}">${label}</strong>${hint && html`<div class="muted small-text">${hint}</div>`}</div><button type="button" class="sw" role="switch" aria-checked="${String(!!on)}" aria-labelledby="lbl-${name}" data-name="${name}"></button></div>`;
function bindToggles(root, save) {
  for (const sw of $$('.sw', root)) sw.addEventListener('click', async () => {
    if (sw.getAttribute('aria-busy') === 'true') return;
    const next = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', next); sw.setAttribute('aria-busy', 'true');
    sw.classList.remove('squash'); void sw.offsetWidth; sw.classList.add('squash');
    try { await save(sw.dataset.name, next); }
    catch (err) { sw.setAttribute('aria-checked', !next); toast(err.message, true); }
    finally { sw.removeAttribute('aria-busy'); }
  });
}
SS['ui/toggle-squash'] = { toggle, bindToggles };
})();
