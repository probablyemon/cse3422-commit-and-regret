// student/app
(() => {
'use strict';
const SS = (window.SS ||= {});
const { startApp } = SS['core/shell'];
const { api } = SS['core/api'];
const { overview, paths, skills, profile } = SS['student/home'];
const { assessments, quiz, result } = SS['student/quiz'];
const { guide, progress, teammates } = SS['student/growth'];

const nav = [['overview', 'Overview', 'home'], ['paths', 'Learning Paths', 'route'], ['skills', 'My Skills', 'star'], ['assessments', 'Assessments', 'check'], ['guide', 'Learning Guide', 'book'], ['progress', 'My Progress', 'chart'], ['teammates', 'Find Teammates', 'users'], ['profile', 'Profile & Settings', 'user']];
async function search() {
  const [p, a, g] = await Promise.all([api.get('/paths'), api.get('/assessments'), api.get('/guide')]);
  return [
    ...nav.map(([k, label]) => ({ label, kind: 'Page', href: `#/${k}` })),
    { label: 'Skill gap analysis', kind: 'Page', href: '#/skills/gap' },
    ...p.items.map((x) => ({ label: x.title, kind: 'Path', href: '#/paths' })),
    ...a.items.map((x) => ({ label: `${x.skill} quiz`, kind: 'Assessment', href: `#/quiz/${x.skillId}` })),
    ...g.items.flatMap((x) => [{ label: x.topic, kind: 'Topic', href: '#/guide' }, ...x.resources.map((r) => ({ label: r.title, kind: 'Resource', href: '#/guide' }))]),
  ];
}
startApp({ role: 'student', nav, search, menu: [{ label: 'Profile & Settings', href: '#/profile' }, { label: 'My Progress', href: '#/progress' }],
  routes: { overview, paths, skills, assessments, quiz, result, guide, progress, teammates, profile } });
})();
