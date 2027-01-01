// ui/magnetic-button
(() => {
'use strict';
const SS = (window.SS ||= {});
// 06 Magnetic Button: add data-magnetic. Off for touch and reduced motion.
const { finePointer, reducedMotion } = SS['core/dom'];
const MAX = 6;
function magnetic() {
  let active;
  const reset = () => { if (active) { active.style.removeProperty('--mx'); active.style.removeProperty('--my'); active = null; } };
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-magnetic]');
    if (el !== active) reset();
    if (!el || el.disabled || e.pointerType !== 'mouse' || !finePointer() || reducedMotion()) return;
    active = el; el.classList.add('is-magnetic');
    const r = el.getBoundingClientRect();
    const clamp = (v) => Math.max(-MAX, Math.min(MAX, v * MAX * 2));
    el.style.setProperty('--mx', `${clamp((e.clientX - r.left) / r.width - .5).toFixed(1)}px`);
    el.style.setProperty('--my', `${clamp((e.clientY - r.top) / r.height - .5).toFixed(1)}px`);
  });
  document.documentElement.addEventListener('pointerleave', reset);
}
SS['ui/magnetic-button'] = { magnetic };
})();
