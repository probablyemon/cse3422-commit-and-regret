// mock/seed
(() => {
'use strict';
const SS = (window.SS ||= {});
// Synthetic demo data only. The demo passwords below are test values for this mock.
const DEMO = {
  student: { email: 'student@demo.sikkhasetu.test', password: 'Learn-demo-2027' },
  admin: { email: 'admin@demo.sikkhasetu.test', password: 'Admin-demo-2027' },
};
const q = (id, skillId, prompt, options, correct, explanation, difficulty = 'Beginner') => ({ id, skillId, difficulty, prompt, options, correct, explanation });
const user = (id, name, pathId, levels, tags, extra = {}) => ({
  department: 'Computer Science and Engineering', year: '3rd year', joinedAt: '2026-11-01', wants: [],
  id, name, email: `${id}@demo.sikkhasetu.test`, role: 'student', active: true, university: 'Example University',
  pathId, levels, tags, prefs: { optIn: true, visible: true, emailNotices: false, requestAlerts: true },
  favorites: [], bookmarks: [], progress: {}, ...extra,
});
const seed = () => ({
  users: [
    user('u1', 'Student Preview', 'p1', { s1: 'Intermediate', s2: 'Beginner', s3: 'Beginner' }, ['t1', 't2'], { email: DEMO.student.email }),
    user('u2', 'Nadia Sample', 'p1', { s1: 'Beginner', s3: 'Intermediate' }, ['t1']),
    user('u3', 'Rafi Sample', 'p2', { s4: 'Intermediate', s5: 'Intermediate', s2: 'Advanced' }, ['t3']),
    user('u4', 'Maliha Sample', 'p3', { s6: 'Advanced', s1: 'Intermediate' }, ['t2']),
    { ...user('a1', 'Admin Preview', null, {}, []), email: DEMO.admin.email, role: 'admin' },
  ],
  tags: [{ id: 't1', name: 'Web design' }, { id: 't2', name: 'Accessibility' }, { id: 't3', name: 'Open source' }, { id: 't4', name: 'Research' }],
  skills: [
    { id: 's1', name: 'HTML', category: 'Web' }, { id: 's2', name: 'CSS', category: 'Web' }, { id: 's3', name: 'JavaScript', category: 'Web' },
    { id: 's4', name: 'PHP', category: 'Backend' }, { id: 's5', name: 'MySQL', category: 'Backend' }, { id: 's6', name: 'Figma', category: 'Design' },
    { id: 's7', name: 'Python', category: 'Data' }, { id: 's8', name: 'Statistics', category: 'Data' },
  ],
  paths: [
    { id: 'p1', title: 'Frontend Developer', difficulty: 'Beginner', duration: '12 weeks', description: 'Build accessible, responsive web interfaces.', objectives: ['Write semantic HTML', 'Create responsive layouts', 'Add interactivity with JavaScript'], targets: { s1: 'Advanced', s2: 'Intermediate', s3: 'Advanced' } },
    { id: 'p2', title: 'Backend Developer', difficulty: 'Intermediate', duration: '14 weeks', description: 'Build server-side applications and data workflows.', objectives: ['Handle requests safely in PHP', 'Design relational tables', 'Protect data with validation'], targets: { s4: 'Intermediate', s5: 'Intermediate' } },
    { id: 'p3', title: 'UI/UX Designer', difficulty: 'Beginner', duration: '10 weeks', description: 'Research, prototype and refine digital experiences.', objectives: ['Prototype with components', 'Check accessibility', 'Hand designs to developers'], targets: { s6: 'Intermediate', s1: 'Beginner', s2: 'Beginner' } },
    { id: 'p4', title: 'Data Analyst', difficulty: 'Intermediate', duration: '12 weeks', description: 'Turn structured data into clear findings.', objectives: ['Query data with SQL', 'Summarise data with Python', 'Present results honestly'], targets: { s5: 'Intermediate', s7: 'Intermediate' } },
    { id: 'p5', title: 'Machine Learning Engineer', difficulty: 'Advanced', duration: '20 weeks', description: 'Build a foundation in Python, data and model evaluation.', objectives: ['Prepare datasets', 'Write reliable Python', 'Evaluate a model fairly'], targets: { s7: 'Advanced', s5: 'Intermediate', s8: 'Intermediate' } },
  ],
  questions: [
    q('q1', 's1', 'Which element holds the main content of a page?', ['<main>', '<aside>', '<footer>', '<div>'], 0, '<main> marks the dominant content.'),
    q('q2', 's1', 'Which attribute links a <label> to its control?', ['name', 'for', 'id', 'type'], 1, 'for matches the id of the control.'),
    q('q3', 's1', 'What does the alt attribute provide?', ['A tooltip', 'A text alternative', 'A file name', 'A caption style'], 1, 'It describes the image when it cannot be seen.'),
    q('q4', 's2', 'Which layout arranges items in one dimension?', ['Grid', 'Flexbox', 'Float', 'Table'], 1, 'Flexbox works along a row or a column.'),
    q('q5', 's2', 'Which unit is relative to the root font size?', ['px', 'em', 'rem', 'pt'], 2, 'rem refers to the root element.'),
    q('q6', 's3', 'Which declares a reassignable block-scoped variable?', ['var', 'let', 'const', 'static'], 1, 'let is block-scoped and reassignable.'),
    q('q7', 's3', 'Which method returns the first match of a CSS selector?', ['getElementById', 'querySelector', 'find', 'matchAll'], 1, 'querySelector accepts any selector.'),
    q('q8', 's4', 'Which PHP API supports prepared statements?', ['PDO', 'echo', 'include', 'header'], 0, 'PDO binds parameters safely.'),
    q('q9', 's5', 'Which clause filters rows before grouping?', ['ORDER BY', 'WHERE', 'HAVING', 'LIMIT'], 1, 'WHERE runs before GROUP BY.'),
    q('q10', 's6', 'What is a design component for?', ['Reusing interface patterns', 'Running code', 'Storing data', 'Hosting'], 0, 'Components keep repeated patterns consistent.'),
    q('q11', 's7', 'Which type stores key and value pairs?', ['list', 'tuple', 'dict', 'set'], 2, 'A dict maps keys to values.'),
    q('q12', 's7', 'What does len([3, 5, 7]) return?', ['2', '3', '7', '15'], 1, 'len counts the items.'),
    q('q13', 's8', 'Which measure is least affected by one extreme value?', ['Mean', 'Median', 'Range', 'Sum'], 1, 'The median depends on order, not size.', 'Intermediate'),
  ],
  resources: [
    { id: 'r1', skillId: 's1', type: 'Documentation', title: 'MDN: Structuring content', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content', description: 'Headings, landmarks and forms.', difficulty: 'Beginner' },
    { id: 'r2', skillId: 's2', type: 'Documentation', title: 'MDN: Styling basics', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics', description: 'Selectors, the box model and layout.', difficulty: 'Beginner' },
    { id: 'r3', skillId: 's3', type: 'Documentation', title: 'MDN: Scripting', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting', description: 'Variables, functions, events and the DOM.', difficulty: 'Beginner' },
    { id: 'r4', skillId: 's4', type: 'Documentation', title: 'PHP manual: Getting started', url: 'https://www.php.net/manual/en/getting-started.php', description: 'First pages and form handling.', difficulty: 'Beginner' },
    { id: 'r5', skillId: 's5', type: 'Documentation', title: 'MySQL tutorial', url: 'https://dev.mysql.com/doc/mysql-tutorial-excerpt/8.0/en/', description: 'Tables, queries and joins.', difficulty: 'Beginner' },
    { id: 'r6', skillId: 's6', type: 'Guide', title: 'Figma resource library', url: 'https://www.figma.com/resource-library/', description: 'Design basics and components.', difficulty: 'Beginner' },
    { id: 'r7', skillId: 's7', type: 'Documentation', title: 'The Python tutorial', url: 'https://docs.python.org/3/tutorial/', description: 'The official introduction.', difficulty: 'Beginner' },
    { id: 'r8', skillId: 's8', type: 'Practice', title: 'Khan Academy: Statistics', url: 'https://www.khanacademy.org/math/statistics-probability', description: 'Lessons with exercises.', difficulty: 'Beginner' },
  ],
  guideItems: [
    ['g1', 's1', 'Semantic page structure', 'Give a page meaning with landmarks, headings and labels.', 'Use landmarks; label every form control', 90, 'Mark up a profile page with landmarks and headings.', 'Check it using only the keyboard.', ['r1']],
    ['g2', 's2', 'Responsive layout with Flexbox', 'Arrange content so it adapts to any screen.', 'Use flex-wrap; avoid fixed widths', 120, 'Lay out a card row that wraps on small screens.', 'Test it at 360px and 1280px.', ['r2']],
    ['g3', 's3', 'Events and the DOM', 'Respond to user actions and update the page.', 'Attach event listeners; update text safely', 150, 'Add a working filter to a list.', 'Handle the empty result.', ['r3']],
    ['g4', 's4', 'Handling a form in PHP', 'Receive, validate and display form data.', 'Validate on the server; escape output', 120, 'Validate a contact form.', 'Escape every output.', ['r4']],
    ['g5', 's5', 'Tables and keys', 'Model data with related tables.', 'Choose primary and foreign keys', 90, 'Design two related tables.', 'Add a foreign key constraint.', ['r5']],
    ['g6', 's6', 'Components and variants', 'Reuse interface pieces consistently.', 'Create variants; name layers clearly', 90, 'Build a button component set.', 'Include a disabled state.', ['r6']],
    ['g7', 's7', 'Python data basics', 'Work with lists and dictionaries.', 'Loop over records; count values', 120, 'Summarise a list of marks.', 'Handle an empty list.', ['r7']],
    ['g8', 's8', 'Describing data', 'Summarise a dataset honestly.', 'Compare mean and median; spot outliers', 90, 'Describe a small dataset.', 'Explain one outlier.', ['r8']],
  ].map(([id, skillId, topic, summary, objectives, minutes, task, exercise, resourceIds]) => ({ id, skillId, sequence: 1, topic, summary, objectives: objectives.split('; '), minutes, task, exercise, resourceIds })),
  attempts: [],
  requests: [{ id: 'm1', fromId: 'u2', toId: 'u1', status: 'Pending', date: '2026-12-30' }],
  activity: [],
  rules: { enabled: true, pathAlignment: 2, complementary: 2, skillOverlap: 1, sharedInterest: 1, minScore: 1 },
});
SS['mock/seed'] = { DEMO, seed };
})();
