// ui/liquid-heart
(() => {
'use strict';
const SS = (window.SS ||= {});
// 10 Liquid Heart
const { html, $$ } = SS['core/dom'];
const { toast } = SS['core/toast'];
const D = 'M12 21S3 15 3 8.8C3 6 5.2 4 7.7 4c1.8 0 3.4 1 4.3 2.6C12.9 5 14.5 4 16.3 4 18.8 4 21 6 21 8.8 21 15 12 21 12 21Z';
let n = 0;
const heart = (kind, id, on, label) => { const clip = `hc${++n}`; return html`<button type="button" class="heart" data-kind="${kind}" data-id="${id}" aria-pressed="${String(!!on)}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="${clip}"><path d="${D}"/></clipPath></defs><g clip-path="url(#${clip})"><g class="liquid"><path class="wave" d="M-12 6q3-2.5 6 0t6 0 6 0 6 0 6 0 6 0V30H-12Z"/></g></g><path class="outline" d="${D}"/></svg></button>`; };
function bindHearts(root, save) {
  for (const b of $$('.heart', root)) b.addEventListener('click', async () => {
    if (b.getAttribute('aria-busy') === 'true') return;
    const next = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', next); b.setAttribute('aria-busy', 'true');
    try { await save(b.dataset.kind, b.dataset.id, next); toast(next ? 'Saved.' : 'Removed.'); }
    catch (err) { b.setAttribute('aria-pressed', !next); toast(err.message, true); }
    finally { b.removeAttribute('aria-busy'); }
  });
}
SS['ui/liquid-heart'] = { heart, bindHearts };
})();
