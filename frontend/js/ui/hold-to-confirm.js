// ui/hold-to-confirm
(() => {
'use strict';
const SS = (window.SS ||= {});
// 09 Hold to Confirm. Pointer: press and hold. Keyboard / screen reader: a confirmation dialog.
const { confirmDialog } = SS['core/dialog'];
const HOLD_MS = 1200;
function holdToConfirm(button, { title, message, onConfirm }) {
  button.classList.add('hold');
  button.setAttribute('aria-description', 'Press and hold to confirm, or press Enter for a confirmation dialog.');
  const label = button.textContent;
  let frame, start = 0;
  const cancel = () => { if (!start) return; start = 0; cancelAnimationFrame(frame); button.style.removeProperty('--p'); button.textContent = label; };
  const tick = (now) => {
    if (!start) return;
    const p = Math.min(1, (now - start) / HOLD_MS);
    button.style.setProperty('--p', p); button.textContent = `Hold… ${Math.round(p * 100)}%`;
    if (p < 1) frame = requestAnimationFrame(tick); else { cancel(); onConfirm(button); }
  };
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || button.disabled) return;
    try { button.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    button.style.minWidth = `${button.offsetWidth}px`;
    start = performance.now(); frame = requestAnimationFrame(tick);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) button.addEventListener(type, cancel);
  button.addEventListener('pointermove', (e) => { const r = button.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancel(); });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  // detail === 0 means the click came from the keyboard or assistive technology
  button.addEventListener('click', async (e) => { if (e.detail === 0 && await confirmDialog(title, message)) onConfirm(button); });
}
SS['ui/hold-to-confirm'] = { holdToConfirm };
})();
