// core/shell
(() => {
'use strict';
const SS = (window.SS ||= {});
// App frame: guard, navigation, back button, hash router, page states.
const { html, render, $, $$ } = SS['core/dom'];
const { api } = SS['core/api'];
const { toast } = SS['core/toast'];
const { logo, icon } = SS['core/parts'];
const { handoff } = SS['ui/skeleton'];
const { searchExpand } = SS['ui/search-expand'];
const { originMenu } = SS['ui/origin-menu'];
const { magnetic } = SS['ui/magnetic-button'];
const { velocityTilt } = SS['ui/velocity-tilt'];
const { USE_MOCK } = SS['config'];

async function startApp({ role, nav, routes, search, menu = [] }) {
  const loginPage = role === 'admin' ? 'admin-login.html' : 'login.html';
  const toLogin = (extra = '') => location.replace(`${loginPage}?next=${encodeURIComponent(location.hash)}${extra}`);
  const app = $('#app'), home = nav[0][0];
  let user;
  try { ({ user } = await api.get('/auth/me')); }
  catch (err) { render(app, html`<main class="container py-5"><div class="empty" role="alert"><h1>Cannot load the workspace</h1><p>${err.message}</p><a class="btn-s" href="">Retry</a></div></main>`); return; }
  if (!user) return toLogin();
  if (user.role !== role) {
    render(app, html`<main class="container py-5"><div class="empty"><h1>Access denied</h1><p>Your account cannot open this area.</p><a class="btn-s" href="${user.role === 'admin' ? 'admin-dashboard.html' : 'student-dashboard.html'}">Go to your workspace</a></div></main>`); return;
  }
  const label = role === 'admin' ? 'Administration' : 'Student workspace';

  render(app, html`<aside class="side" id="side"><a class="brand" href="index.html">${logo('Sikkha-Setu home')}</a>
    <div class="role">${label}</div>
    <nav aria-label="${label}">${nav.map(([path, text, ic]) => html`<a href="#/${path}" data-nav="${path}">${icon(ic)}${text}</a>`)}<button type="button" class="logout" data-logout>${icon('logout')}Logout</button></nav>
    <div class="foot">${USE_MOCK ? 'Preview workspace — Sample data is stored locally in this browser.' : ''}</div></aside>
    <div class="scrim"></div>
    <div class="main"><header class="top"><button type="button" class="btn-s ghost sm nav-toggle" aria-controls="side" aria-expanded="false" aria-label="Menu">☰</button>
      <div class="context"><button type="button" class="btn-s ghost sm" id="back" hidden>← Back</button><span class="chip gold">${USE_MOCK ? 'Preview Mode' : label}</span></div><div id="search"></div>
      <button type="button" class="btn-s ghost sm" id="account"><span class="avatar" aria-hidden="true">${user.name[0]}</span><span class="visually-hidden">Account menu for </span><span class="d-none d-sm-inline">${user.name.split(' ')[0]}</span> ▾</button></header>
    <main class="view" id="view"></main></div>`);

  const view = $('#view'), navToggle = $('.nav-toggle'), back = $('#back');
  const setNav = (open) => { document.body.classList.toggle('nav-open', open); navToggle.setAttribute('aria-expanded', String(open)); };
  navToggle.addEventListener('click', () => { const open = !document.body.classList.contains('nav-open'); setNav(open); if (open) setTimeout(() => $('#side nav a').focus(), 60); });
  $('.scrim').addEventListener('click', () => setNav(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setNav(false); navToggle.focus(); } });
  $('.skip-link')?.addEventListener('click', (e) => { e.preventDefault(); $('h1', view)?.focus(); });

  const logout = async () => {
    try { await api.send('POST', '/auth/logout'); location.assign(loginPage); } catch (err) { toast(err.message, true); }
  };
  $('[data-logout]').addEventListener('click', logout);
  let depth = 0;
  back.addEventListener('click', () => { if (depth > 0) history.back(); else location.hash = `#/${home}`; });
  searchExpand($('#search'), search);
  originMenu($('#account'), () => [...menu, { label: 'Sign out', action: logout }]);
  magnetic(); velocityTilt();

  let seq = 0;
  // refresh=true re-renders the current page in place after a change, keeping scroll position.
  async function show(refresh = false) {
    const mine = ++seq, current = () => mine === seq;
    const [name = home, param] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const page = routes[name];
    setNav(false);
    back.hidden = name === home && !param;
    $$('#side nav a').forEach((a) => a.dataset.nav === (page?.parent || name) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $$('dialog[open]').forEach((d) => d.close());
    if (!page) { render(view, html`<div class="empty"><h1 tabindex="-1">Page not found</h1><a class="btn-s" href="#/${home}">Go to ${nav[0][1]}</a></div>`); return; }
    const y = scrollY;
    try {
      const { data, animated } = await handoff(view, () => page.load(param), current);
      if (!current()) return;
      const host = document.createElement('div');
      if (animated) host.className = 'handoff';
      view.replaceChildren(host);
      page.view(host, data, { user, param, refresh: () => show(true), current });
      document.title = `${$('h1', host)?.textContent || 'Workspace'} | Sikkha-Setu`;
      if (refresh) scrollTo(0, y);
      else { scrollTo(0, 0); const h = $('h1', host); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    } catch (err) {
      if (!current()) return;
      if (err.status === 401) return toLogin('&expired=1');
      console.error(err);
      render(view, html`<div class="empty" role="alert"><h1 tabindex="-1">Something went wrong</h1><p>${err.message}</p><button type="button" class="btn-s" id="retry">Try again</button></div>`);
      $('#retry', view).addEventListener('click', () => show());
    }
  }
  addEventListener('hashchange', () => { depth++; show(); });
  show();
}
SS['core/shell'] = { startApp };
})();
