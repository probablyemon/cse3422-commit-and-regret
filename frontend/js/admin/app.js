// admin/app
(() => {
'use strict';
const SS = (window.SS ||= {});
const { startApp } = SS['core/shell'];
const { api } = SS['core/api'];
const { overview, students, matching, reports } = SS['admin/views'];
const { crudPages } = SS['admin/crud'];

const nav = [['overview', 'Overview', 'home'], ['students', 'Manage Students', 'users'], ['paths', 'Learning Paths', 'route'], ['skills', 'Skills', 'star'], ['questions', 'Assessment Questions', 'question'], ['resources', 'Learning Resources', 'folder'], ['matching', 'Matching Settings', 'sliders'], ['reports', 'Reports & Statistics', 'chart']];
async function search() {
  const [u, p, s] = await Promise.all([api.get('/admin/users'), api.get('/admin/paths'), api.get('/admin/skills')]);
  return [...nav.map(([k, label]) => ({ label, kind: 'Page', href: `#/${k}` })),
    ...u.items.map((x) => ({ label: x.name, kind: 'Student', href: '#/students' })),
    ...p.items.map((x) => ({ label: x.title, kind: 'Path', href: '#/paths' })),
    ...s.items.map((x) => ({ label: x.name, kind: 'Skill', href: '#/skills' }))];
}
startApp({ role: 'admin', nav, search, menu: [{ label: 'Reports & Statistics', href: '#/reports' }], routes: { overview, students, matching, reports, ...crudPages } });
})();
