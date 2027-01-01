// ui/origin-menu
(() => {
'use strict';
const SS = (window.SS ||= {});
// 05 Origin-Aware Menu. items: [{label, href?, action?}]
const { html, render, $$ } = SS['core/dom'];
let current;
function closeMenu(refocus) {
  if (!current) return;
  const { menu, trigger, off } = current; current = null;
  off.abort(); menu.remove(); trigger.setAttribute('aria-expanded', 'false');
  if (refocus) trigger.focus();
}
function originMenu(trigger, getItems) {
  trigger.setAttribute('aria-haspopup', 'menu'); trigger.setAttribute('aria-expanded', 'false');
  const open = (focusLast) => {
    closeMenu();
    const items = getItems(), menu = document.createElement('div'), off = new AbortController();
    menu.className = 'om'; menu.setAttribute('role', 'menu');
    render(menu, items.map((it, i) => it.href ? html`<a role="menuitem" tabindex="-1" href="${it.href}" data-i="${i}">${it.label}</a>` : html`<button type="button" role="menuitem" tabindex="-1" data-i="${i}">${it.label}</button>`));
    (trigger.closest('dialog') || document.body).append(menu);
    // place next to the trigger, flip when it would leave the viewport, grow from the trigger
    const t = trigger.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, vw = document.documentElement.clientWidth, vh = innerHeight;
    const up = t.bottom + h + 8 > vh && t.top > h + 8, alignRight = t.left + w > vw - 8;
    const left = Math.max(8, Math.min(alignRight ? t.right - w : t.left, vw - w - 8));
    const top = Math.max(8, Math.min(up ? t.top - h - 6 : t.bottom + 6, vh - h - 8));
    menu.style.left = `${left}px`; menu.style.top = `${top}px`;
    menu.style.transformOrigin = `${t.left + t.width / 2 - left}px ${up ? '100%' : '0'}`;
    trigger.setAttribute('aria-expanded', 'true'); current = { menu, trigger, off };
    const els = $$('[role=menuitem]', menu); els[focusLast ? els.length - 1 : 0]?.focus();
    const opt = { signal: off.signal };
    menu.addEventListener('click', (e) => { const el = e.target.closest('[data-i]'); if (!el) return; const it = items[+el.dataset.i]; closeMenu(true); it.action?.(); }, opt);
    menu.addEventListener('keydown', (e) => {
      const i = els.indexOf(document.activeElement), n = els.length;
      const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); els[to].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(true);
    }, opt);
    document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target) && !trigger.contains(e.target)) closeMenu(); }, opt);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(true); }, opt);
    addEventListener('resize', () => closeMenu(), opt);
    addEventListener('scroll', (e) => { if (e.target !== menu) closeMenu(); }, { ...opt, capture: true });
    addEventListener('hashchange', () => closeMenu(), opt);
  };
  trigger.addEventListener('click', () => current?.trigger === trigger ? closeMenu(true) : open());
  trigger.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowUp'); } });
}
SS['ui/origin-menu'] = { closeMenu, originMenu };
})();
