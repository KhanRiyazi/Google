// Writes data/keywords.csv, data/projects.csv and docs/KEYWORDS.md from index.html.
// With --ledger it also appends any new keyword or project id to data/keyword-ledger.txt (append only).
const fs = require('fs');
const path = require('path');
const { loadKeywords, AUD, LVL } = require('./kw-lib');

const root = path.join(__dirname, '..');
const { list, KW_CATS, KW_PROB, PROJECTS, kwDesign } = loadKeywords();
const cell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const auds = (k) => k.aud.split('').map((a) => AUD[a]).join('; ');
const csv = (rows) => '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });

fs.writeFileSync(path.join(root, 'data', 'keywords.csv'), csv([['keyword', 'title', 'audiences', 'category', 'level', 'summary', 'real_world_problem', 'activity', 'resources', 'status']]
  .concat(list.map((k) => [k.id, k.title, auds(k), KW_CATS[k.cat], LVL[k.lvl], k.sum, KW_PROB[k.id], k.act,
    k.res.map((r) => r[0] + ' <' + r[1] + '>').join('; '), k.retired ? 'retired' : 'active']))));

const AUD3 = { S: 'Students', T: 'Teachers', P: 'Principals' };
fs.writeFileSync(path.join(root, 'data', 'projects.csv'), csv([['project', 'title', 'audience', 'real_world_problem', 'agent', 'tools', 'guardrails', 'human_approval', 'deliverable', 'test', 'keywords']]
  .concat(PROJECTS.map((p) => [p.id, p.title, AUD3[p.aud], p.problem, p.agent, p.tools.join('; '), p.guards.join('; '), p.approve, p.deliver, p.evalx, p.kws.join(', ')]))));

let md = '# Keyword and project list\n\n' + list.length + ' keywords and ' + PROJECTS.length + ' agent projects for AI training in education. Each keyword is assigned once and never reused.\n\n' +
  'Audiences: S students, T teachers, P principals, F faculty. Level: B beginner, I intermediate, A advanced.\n';
Object.keys(KW_CATS).forEach((c) => {
  const items = list.filter((k) => k.cat === c);
  md += '\n## ' + KW_CATS[c] + ' (' + items.length + ')\n\n| Keyword | Title | For | Level |\n|---|---|---|---|\n' +
    items.map((k) => '| `' + k.id + '` | ' + k.title + ' | ' + k.aud + ' | ' + k.lvl + ' |').join('\n') + '\n';
});
['S', 'T', 'P'].forEach((a) => {
  const items = PROJECTS.filter((p) => p.aud === a);
  md += '\n## Agent projects for ' + AUD3[a].toLowerCase() + ' (' + items.length + ')\n\n| Project | Real-world problem |\n|---|---|\n' +
    items.map((p) => '| `' + p.id + '` ' + p.title + ' | ' + p.problem + ' |').join('\n') + '\n';
});
fs.writeFileSync(path.join(root, 'docs', 'KEYWORDS.md'), md);

if (process.argv.includes('--ledger')) {
  const f = path.join(root, 'data', 'keyword-ledger.txt');
  const have = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean) : [];
  const today = new Date().toISOString().slice(0, 10);
  const add = list.map((k) => k.id).concat(PROJECTS.map((p) => p.id)).filter((id) => !have.includes(id)).map((id) => id + ' ' + today);
  const text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  fs.appendFileSync(f, (text && !text.endsWith('\n') ? '\n' : '') + add.join('\n') + (add.length ? '\n' : ''));
  console.log('ledger: added ' + add.length + ' ids');
}
console.log('wrote data/keywords.csv, data/projects.csv and docs/KEYWORDS.md');
