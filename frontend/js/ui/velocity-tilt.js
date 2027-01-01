// ui/velocity-tilt
(() => {
'use strict';
const SS = (window.SS ||= {});
// 08 Velocity Tilt: add class "tilt". Angle follows position plus pointer speed, capped.
const { finePointer, reducedMotion } = SS['core/dom'];
const MAX = 6;
function velocityTilt() {
  let el, last, timer;
  const reset = () => { clearTimeout(timer); if (!el) return; el.classList.remove('tilting'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el = last = null; };
  document.addEventListener('pointermove', (e) => {
    const next = e.target.closest?.('.tilt');
    if (next !== el) reset();
    if (!next || e.pointerType !== 'mouse' || !finePointer() || reducedMotion() || innerWidth < 768) return;
    el = next;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    const dt = last ? Math.max(8, e.timeStamp - last.t) : 16;
    const vx = last ? (e.clientX - last.x) / dt : 0, vy = last ? (e.clientY - last.y) / dt : 0;
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const clamp = (v) => Math.max(-MAX, Math.min(MAX, v)).toFixed(2);
    el.classList.add('tilting');
    el.style.setProperty('--ry', `${clamp(x * 6 + vx * 2)}deg`);
    el.style.setProperty('--rx', `${clamp(-y * 6 - vy * 2)}deg`);
    clearTimeout(timer);
    // settle back to position-only tilt when the pointer stops
    timer = setTimeout(() => { el?.style.setProperty('--ry', `${clamp(x * 6)}deg`); el?.style.setProperty('--rx', `${clamp(-y * 6)}deg`); }, 90);
  });
  document.documentElement.addEventListener('pointerleave', reset);
}
SS['ui/velocity-tilt'] = { velocityTilt };
})();
