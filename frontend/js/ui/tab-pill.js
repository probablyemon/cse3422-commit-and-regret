// ui/tab-pill
(() => {
'use strict';
const SS = (window.SS ||= {});
// 03 Tab Pill Glide
const { html, render, $, $$ } = SS['core/dom'];
const memory = new Map();
function tabs(host, { id, label, items, onSelect, initial }) {
  const has = (k) => items.some((t) => t.key === k);
  const start = has(initial) ? initial : has(memory.get(id)) ? memory.get(id) : items[0].key;
  render(host, html`<div class="tabs" role="tablist" aria-label="${label}"><span class="pill" aria-hidden="true"></span>${items.map((t) => html`<button type="button" role="tab" id="${id}-${t.key}" data-key="${t.key}" aria-controls="${id}-panel">${t.label}</button>`)}</div><div role="tabpanel" id="${id}-panel" tabindex="0"></div>`);
  const list = $('.tabs', host), pill = $('.pill', host), panel = $(`#${id}-panel`, host), buttons = $$('[role=tab]', host);
  const place = () => { const b = buttons.find((x) => x.getAttribute('aria-selected') === 'true'); if (b) { pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`; } };
  function select(key, focus) {
    memory.set(id, key);
    for (const b of buttons) { const on = b.dataset.key === key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) { if (focus) b.focus(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
    panel.setAttribute('aria-labelledby', `${id}-${key}`);
    place(); onSelect(key, panel);
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('[role=tab]'); if (b) select(b.dataset.key); });
  list.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(document.activeElement), n = buttons.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault(); select(buttons[to].dataset.key, true);
  });
  new ResizeObserver(place).observe(list);
  select(start);
}
SS['ui/tab-pill'] = { tabs };
})();
