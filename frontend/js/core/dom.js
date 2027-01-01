// core/dom
(() => {
'use strict';
const SS = (window.SS ||= {});
// html`` escapes every interpolation unless it is itself an html`` result.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const out = (v) => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(out).join('')
  : v === null || v === undefined || v === false ? '' : String(v).replace(/[&<>"']/g, (c) => ENT[c]);
const html = (strings, ...values) => new Safe(strings.reduce((a, s, i) => a + out(values[i - 1]) + s));
const render = (el, content) => { el.innerHTML = out(content); return el; };
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const safeUrl = (u) => /^https:\/\//i.test(u) ? u : '#';
const formData = (form) => Object.fromEntries(new FormData(form));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
SS['core/dom'] = { html, render, $, $$, safeUrl, formData, reducedMotion, finePointer };
})();
