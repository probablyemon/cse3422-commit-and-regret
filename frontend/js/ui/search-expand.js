// ui/search-expand
(() => {
'use strict';
const SS = (window.SS ||= {});
// 01 Search Expand. source() resolves to [{label, kind, href}]
const { html, render, $ } = SS['core/dom'];
function searchExpand(host, source) {
  render(host, html`<div class="sx">
    <div class="sx-field">
      <button type="button" class="sx-toggle" aria-label="Open search (press /)" aria-expanded="false">&#128269;</button>
      <input class="sx-input" type="text" role="combobox" aria-label="Search" aria-autocomplete="list" aria-controls="sx-list" aria-expanded="false" placeholder="Search…  ( / or Ctrl+K )" tabindex="-1" autocomplete="off">
      <button type="button" class="sx-clear" aria-label="Clear search" hidden>&#10005;</button>
    </div><ul class="sx-results" id="sx-list" role="listbox" aria-label="Search results" hidden></ul></div>`);
  const box = $('.sx', host), input = $('input', box), list = $('ul', box), toggle = $('.sx-toggle', box), clear = $('.sx-clear', box);
  let items = [], active = 0, token = 0;
  const showList = (on) => { list.hidden = !on; input.setAttribute('aria-expanded', on); if (!on) input.removeAttribute('aria-activedescendant'); };
  function open() { box.classList.add('open'); toggle.setAttribute('aria-expanded', 'true'); input.tabIndex = 0; input.focus(); }
  function close(refocus) { box.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); input.tabIndex = -1; input.value = ''; clear.hidden = true; showList(false); if (refocus) toggle.focus(); }
  function paint() {
    render(list, items.length ? items.map((it, i) => html`<li role="option" id="sx-${i}" data-i="${i}" aria-selected="${String(i === active)}"><span>${it.label}</span><span class="muted small-text">${it.kind}</span></li>`) : html`<li role="option" aria-disabled="true">No matches</li>`);
    if (items.length) input.setAttribute('aria-activedescendant', `sx-${active}`);
    list.children[active]?.scrollIntoView({ block: 'nearest' });
  }
  async function search() {
    const term = input.value.trim().toLowerCase(), mine = ++token;
    clear.hidden = !input.value;
    if (!term) return showList(false);
    const all = await source();
    if (mine !== token || !input.value) return;
    items = all.filter((x) => x.label.toLowerCase().includes(term)).slice(0, 8); active = 0; showList(true); paint();
  }
  const go = (i) => { const it = items[i]; if (!it) return; close(); location.hash = it.href; };
  toggle.addEventListener('click', () => box.classList.contains('open') ? close() : open());
  clear.addEventListener('click', () => { input.value = ''; search(); input.focus(); });
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); if (input.value) { input.value = ''; search(); } else close(true); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); go(active); }
  });
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) go(+li.dataset.i); });
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) close(); });
  box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) close(); });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { if (document.querySelector('dialog[open]')) return; e.preventDefault(); open(); }
  });
}
SS['ui/search-expand'] = { searchExpand };
})();
