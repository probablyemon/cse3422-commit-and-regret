// core/parts
(() => {
'use strict';
const SS = (window.SS ||= {});
// Small shared pieces of markup.
const { html } = SS['core/dom'];
const logo = (alt = 'Sikkha-Setu: Learn, Connect, Grow') => html`<span class="logo"><img src="assets/sikkha-setu-logo.webp" alt="${alt}"></span>`;
const PATHS = {
  home: 'M3 11l9-7 9 7M5 10v10h14V10', route: 'M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h7a3 3 0 000-6H9a3 3 0 010-6h7', star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z',
  check: 'M9 11l3 3 8-8M20 12v7H4V5h11', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
  users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M17 11a3 3 0 100-6M18 14.5c2.5.5 3.5 2.5 3.5 5.5', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-6 8-6s8 2 8 6',
  question: 'M9 9a3 3 0 115 2c-1.5 1-2 1.5-2 3M12 18h.01', folder: 'M3 6h6l2 2h10v11H3z', sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 4v6M10 14v6', logout: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
};
const icon = (name) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name] || PATHS.home}"/></svg>`;
const head = (eyebrow, title, text, actions = '') => html`<div class="page-head"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="muted">${text}</p></div>${actions && html`<div class="actions">${actions}</div>`}</div>`;
const stat = (label, value, href, note = '') => { const inner = html`<span class="muted small-text">${label}</span><strong>${value}</strong>${note && html`<span class="muted small-text">${note}</span>`}`; return html`<div class="col-6 col-lg-3">${href ? html`<a class="card-s tilt stat" href="${href}">${inner}</a>` : html`<div class="card-s tilt stat">${inner}</div>`}</div>`; };
const meter = (value, label, cls = '') => html`<div class="meter ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>`;
const chartCard = (title, id, rows, unit = 'Count') => html`<section class="card-s"><h2>${title}</h2><div class="chart-box"><canvas id="${id}" role="img" aria-label="${title}. Values are in the table below."></canvas></div><details class="mt-2"><summary>Data table</summary><table class="table table-sm mb-0"><thead><tr><th>Item</th><th>${unit}</th></tr></thead><tbody>${rows.map((r) => html`<tr><td>${r.name}</td><td>${r.count}</td></tr>`)}</tbody></table></details></section>`;
function drawChart(canvas, rows, { label = 'Count', type = 'bar', max } = {}) {
  if (!canvas) return;
  if (!window.Chart) { canvas.parentElement.textContent = 'The chart library could not load. See the data table below.'; return; }
  const colors = ['#173B65', '#2E6F9E', '#E6B84A', '#7FA8C9', '#263747', '#F0D48F'], round = type === 'doughnut';
  Chart.getChart(canvas)?.destroy();
  new Chart(canvas, { type, data: { labels: rows.map((r) => r.name), datasets: [{ label, data: rows.map((r) => r.count), backgroundColor: round ? colors : '#2E6F9E', borderColor: type === 'line' ? '#173B65' : '#fff', borderWidth: round ? 2 : type === 'line' ? 2 : 0, borderRadius: type === 'bar' ? 6 : 0, tension: .25 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: true, position: 'bottom' } }, scales: round ? {} : { y: { beginAtZero: true, max, ticks: { precision: 0 } } } } });
}
SS['core/parts'] = { logo, icon, head, stat, meter, chartCard, drawChart };
})();
