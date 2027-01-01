// core/dialog
(() => {
'use strict';
const SS = (window.SS ||= {});
const { html, render, $ } = SS['core/dom'];
function openDialog(content) {
  const d = document.createElement('dialog');
  render(d, content); document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.showModal(); return d;
}
const confirmDialog = (title, message, ok = 'Confirm', tone = 'danger') => new Promise((resolve) => {
  const d = openDialog(html`<h2>${title}</h2><p>${message}</p><form method="dialog" class="d-flex gap-2 justify-content-end"><button class="btn-s ghost" value="no" autofocus>Cancel</button><button class="btn-s ${tone}" value="yes">${ok}</button></form>`);
  d.addEventListener('close', () => resolve(d.returnValue === 'yes'));
});
SS['core/dialog'] = { openDialog, confirmDialog };
})();
