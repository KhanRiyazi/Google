// Quality gate. KISS: no dependencies. Run: node scripts/check.js
const fs = require('fs');
const path = require('path');
let failed = false;
const fail = (m) => { console.error('FAIL: ' + m); failed = true; };
const ok = (m) => console.log('ok:   ' + m);

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

// 1. inline script parses
const scripts = [...html.matchAll(/<script>\n([\s\S]*?)<\/script>/g)];
if (!scripts.length) fail('no inline script found');
else {
  try { new Function(scripts[scripts.length - 1][1]); ok('inline JavaScript parses'); }
  catch (e) { fail('JavaScript syntax error: ' + e.message); }
}

// 2. every $('id') used in JS exists in the HTML; no duplicate ids
const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
dup.length ? fail('duplicate ids: ' + [...new Set(dup)].join(', ')) : ok('no duplicate ids');
const used = [...new Set([...html.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1]))];
// ids created later by JavaScript appear as literal id="name" inside script strings
const dynamic = [...html.matchAll(/ id="([A-Za-z][A-Za-z0-9_-]*)"/g)].map((m) => m[1]);
const missing = used.filter((i) => !ids.includes(i) && !dynamic.includes(i));
missing.length ? fail('missing ids: ' + missing.join(', ')) : ok('all referenced ids exist');

// 3. mobile viewport tag
/name="viewport"/.test(html) ? ok('viewport meta present') : fail('viewport meta missing');

// 4. never commit a real secret
const gs = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
const m = gs.match(/var SECRET = '([^']*)'/);
(m && m[1] === 'change-this-secret') ? ok('Code.gs uses the placeholder secret') : fail('Code.gs SECRET must stay "change-this-secret" in git');

// 5. keyword library: valid, unique, and never reused (ledger)
const { loadKeywords } = require('./kw-lib');
try {
  const { list, KW_RES, KW_CATS, KW_PROB, PROJECTS } = loadKeywords();
  const ids = list.map((k) => k.id);
  const dupK = ids.filter((v, i) => ids.indexOf(v) !== i);
  dupK.length ? fail('duplicate keywords: ' + [...new Set(dupK)].join(', ')) : ok(list.length + ' keywords, all unique');
  const bad = [];
  list.forEach((k) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k.id) || k.id.length < 2 || k.id.length > 24) bad.push(k.id + ': keyword format');
    if (k.fields < 8) bad.push(k.id + ': missing fields');
    if (!/^[STPF]+$/.test(k.aud)) bad.push(k.id + ': audience');
    if (!KW_CATS[k.cat]) bad.push(k.id + ': category');
    if (!'BIA'.includes(k.lvl)) bad.push(k.id + ': level');
    if ((k.sum || '').length < 40) bad.push(k.id + ': summary too short');
    if (!k.act) bad.push(k.id + ': no activity');
    k.resIds.forEach((r) => { if (!KW_RES[r]) bad.push(k.id + ': unknown resource ' + r); });
  });
  Object.keys(KW_RES).forEach((r) => { if (!/^https:\/\//.test(KW_RES[r][1])) bad.push('resource ' + r + ': link must be https'); });
  bad.length ? fail('keyword problems: ' + bad.join('; ')) : ok('keyword fields, categories and resources are valid');
  // real-world problems and agent projects
  const probBad = [];
  list.forEach((k) => { if (!KW_PROB[k.id] || KW_PROB[k.id].length < 40) probBad.push(k.id + ': real-world problem missing or too short'); });
  Object.keys(KW_PROB).forEach((id) => { if (!ids.includes(id)) probBad.push(id + ': problem for an unknown keyword'); });
  const pids = PROJECTS.map((p) => p.id);
  pids.filter((v, i) => pids.indexOf(v) !== i).forEach((id) => probBad.push(id + ': duplicate project id'));
  PROJECTS.forEach((p) => {
    if (!/^p-[a-z0-9]+$/.test(p.id)) probBad.push(p.id + ': project id format');
    if (!'STP'.includes(p.aud)) probBad.push(p.id + ': audience');
    if (p.tools.length < 3 || p.guards.length < 3) probBad.push(p.id + ': needs 3+ tools and 3+ guardrails');
    [p.title, p.problem, p.agent, p.approve, p.deliver, p.evalx].forEach((v) => { if (!v) probBad.push(p.id + ': empty field'); });
    p.kws.forEach((k) => { if (!ids.includes(k)) probBad.push(p.id + ': unknown keyword ' + k); });
  });
  ['S', 'T', 'P'].forEach((a) => { if (PROJECTS.filter((p) => p.aud === a).length < 10) probBad.push('audience ' + a + ' needs at least 10 projects'); });
  probBad.length ? fail('problems and projects: ' + probBad.join('; ')) : ok(KW_PROB && Object.keys(KW_PROB).length + ' real-world problems and ' + PROJECTS.length + ' agent projects are valid');
  const htmlAll = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  htmlAll.includes('https://www.youtube.com/@ThisOne-007') ? ok('YouTube channel link is present') : fail('YouTube channel link missing from index.html');
  const all = ids.concat(pids);
  const ledgerFile = path.join(__dirname, '..', 'data', 'keyword-ledger.txt');
  const ledger = fs.readFileSync(ledgerFile, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean);
  const gone = ledger.filter((id) => !all.includes(id));
  const unledgered = all.filter((id) => !ledger.includes(id));
  gone.length ? fail('keywords removed or renamed (never allowed): ' + gone.join(', ') + '. Mark them retired with x as the 9th field instead.') : ok('no assigned keyword was removed');
  unledgered.length ? fail('new keywords missing from data/keyword-ledger.txt: ' + unledgered.join(', ') + '. Run: node scripts/export-keywords.js --ledger') : ok('every keyword is in the ledger');
} catch (e) { fail('keyword check crashed: ' + e.message); }

process.exit(failed ? 1 : 0);
