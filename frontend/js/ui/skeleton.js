// ui/skeleton
(() => {
'use strict';
const SS = (window.SS ||= {});
// 02 Skeleton Handoff: no skeleton for data ready within 120ms; once shown it stays 250ms.
const { html, render } = SS['core/dom'];
const shape = html`<div class="sk" role="status" aria-label="Loading content"><i class="sk-title"></i><i class="sk-line"></i><div class="sk-cards"><i></i><i></i><i></i></div></div>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function handoff(host, load, isCurrent = () => true) {
  let shownAt = 0;
  const timer = setTimeout(() => { if (isCurrent()) { render(host, shape); shownAt = performance.now(); } }, 120);
  try {
    const data = await load();
    clearTimeout(timer);
    if (shownAt) await wait(Math.max(0, 250 - (performance.now() - shownAt)));
    return { data, animated: !!shownAt };
  } finally { clearTimeout(timer); }
}
SS['ui/skeleton'] = { handoff };
})();
