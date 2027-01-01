// core/toast
(() => {
'use strict';
const SS = (window.SS ||= {});
function toast(message, error = false) {
  let box = document.querySelector('.toasts');
  if (!box) { box = Object.assign(document.createElement('div'), { className: 'toasts' }); box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const t = Object.assign(document.createElement('div'), { className: `toast-s${error ? ' error' : ''}`, textContent: message });
  box.append(t); setTimeout(() => t.remove(), 3500);
}
SS['core/toast'] = { toast };
})();
