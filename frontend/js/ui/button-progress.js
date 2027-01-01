// ui/button-progress
(() => {
'use strict';
const SS = (window.SS ||= {});
// 07 Button to Progress: idle → loading → progress → success | error → idle.
// Success is shown only after task() resolves. setProgress(0..1) is for real, measured progress.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function runButton(button, task, { success = 'Done', error = 'Failed, try again' } = {}) {
  if (button.dataset.state && button.dataset.state !== 'idle') return;
  const idle = button.innerHTML, width = button.offsetWidth;
  button.style.minWidth = `${width}px`;
  button.innerHTML = '<span class="bp-label" aria-live="polite"></span><span class="bp-bar" aria-hidden="true"></span>';
  const label = button.firstChild, bar = button.lastChild;
  const set = (state, text) => { button.dataset.state = state; label.textContent = text; };
  button.disabled = true; button.setAttribute('aria-busy', 'true');
  set('loading', 'Working…');
  const slow = setTimeout(() => set('progress', 'Still working…'), 180);
  let result, failure;
  try {
    result = await task((ratio) => { clearTimeout(slow); set('progress', `${Math.round(ratio * 100)}%`); bar.style.animation = 'none'; bar.style.left = '0'; bar.style.width = `${ratio * 100}%`; });
  } catch (err) { failure = err; }
  clearTimeout(slow);
  bar.removeAttribute('style');
  set(failure ? 'error' : 'success', failure ? error : `✓ ${success}`);
  await wait(failure ? 1400 : 700);
  button.innerHTML = idle; button.dataset.state = 'idle'; button.disabled = false; button.removeAttribute('aria-busy'); button.style.minWidth = '';
  if (failure) throw failure;
  return result;
}
SS['ui/button-progress'] = { runButton };
})();
