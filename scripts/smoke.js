// Smoke test: loads index.html in a fake browser (jsdom) with a fake Google Sheet, and clicks through the main flows.
// Run: npm install && node scripts/smoke.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const original = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...original.matchAll(/<script>\n([\s\S]*?)<\/script>/g)];
const appJs = scripts[scripts.length - 1][1];
const html = original.replace(scripts[scripts.length - 1][0], '').replace(/<script src=[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '');
const bootstrapJs = fs.readFileSync(require.resolve('bootstrap/dist/js/bootstrap.bundle.min.js'), 'utf8');

// ---- a tiny in-memory copy of the Apps Script backend (Code.gs) ----
function makeServer() {
  const S = { tabs: { Prompts: [] }, data: {}, index: [] };
  return {
    S,
    handle(url, body) {
      const q = new URL(url).searchParams;
      if (!body) {
        if (q.get('action') === 'data') return { ok: true, rows: Object.values(S.data) };
        if (q.get('action') === 'index') return { ok: true, rows: S.index };
        const items = [];
        Object.keys(S.tabs).forEach((t) => S.tabs[t].forEach((r) => items.push({ ...r, tab: t })));
        return { ok: true, items, tabs: Object.keys(S.tabs).map((n, i) => ({ name: n, gid: i * 11 })) };
      }
      if (body.action === 'upsert') {
        S.tabs[body.tab] = S.tabs[body.tab] || [];
        body.items.forEach((it) => { const i = S.tabs[body.tab].findIndex((x) => x.id === it.id); if (i > -1) S.tabs[body.tab][i] = it; else S.tabs[body.tab].push(it); });
      } else if (body.action === 'delete') {
        S.tabs[body.tab] = (S.tabs[body.tab] || []).filter((x) => !body.ids.includes(x.id));
      } else if (body.action === 'push') {
        body.items.forEach((it) => { const k = it.c + '|' + it.id; if (!S.data[k] || it.u >= S.data[k].u) S.data[k] = it; });
      } else if (body.action === 'indexReplace') {
        if (body.first) S.index = [];
        S.index = S.index.concat(body.rows);
      }
      return { ok: true };
    },
  };
}

function boot(server, url) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: url || 'http://localhost/' });
  const w = dom.window;
  w.eval(bootstrapJs);
  w.Element.prototype.scrollIntoView = () => {};
  w.scrollTo = () => {};
  w.confirm = () => true;
  w.fetch = (url, opt) => Promise.resolve({ json: () => Promise.resolve(server.handle(String(url), opt && opt.body ? JSON.parse(opt.body) : null)) });
  w.eval(appJs);
  const $ = (id) => w.document.getElementById(id);
  const click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const change = (el) => el.dispatchEvent(new w.Event('change', { bubbles: true }));
  const connect = () => {
    $('sUrl').value = 'https://script.google.com/macros/s/x/exec'; $('sKey').value = 'k';
    $('sLink').value = 'https://docs.google.com/spreadsheets/d/abc/edit'; click($('btnSettings'));
  };
  const active = () => [...w.document.querySelectorAll('.view.active')].map((v) => v.id);
  return { w, $, click, type, change, connect, active };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const ok = (name) => { console.log('ok:   ' + name); n++; };

(async () => {
  const server = makeServer();
  const A = boot(server);
  const { w, $, click, type, change, connect, active } = A;

  // ---- Home is a Google-home clone ----
  assert.deepStrictEqual(active(), ['dash']); ok('Home is the active view');
  assert.strictEqual($('side'), null); assert.strictEqual(w.document.querySelector('.gnav'), null); ok('side nav and the 12-link strip are gone');
  assert.ok(w.document.querySelector('#dash .gword') && $('hq') && $('hFind') && $('hLucky')); ok('Home has the wordmark, search bar and two buttons');
  assert.strictEqual(w.document.querySelector('#dash #kpis'), null); ok('dashboard is hidden from Home');
  assert.ok(w.document.querySelector('#board #kpis')); ok('dashboard lives in its own view');
  assert.strictEqual(w.document.querySelectorAll('#appGrid .appitem').length, 20); ok('app launcher holds every destination');
  w.location.hash = '#board'; await wait(20); assert.deepStrictEqual(active(), ['board']); ok('hash router opens the dashboard');
  w.location.hash = '#dash'; await wait(20);

  // ---- search ----
  type($('hq'), 'ux review mobile'); click($('hFind'));
  assert.ok($('bestOut').textContent.includes('UX mentor')); ok('search finds prompts on this device');

  // ---- idea vault -> chapters -> manuscript ----
  w.location.hash = '#ideas'; await wait(20);
  type($('iText'), 'Small daily habits compound into large results over a year'); type($('iTags'), 'habits, focus'); type($('iUse'), 'Ship one small thing each day'); click($('iAdd'));
  type($('iText'), 'Focus on systems before goals when building a business'); type($('iTags'), 'habits, systems'); click($('iAdd'));
  assert.strictEqual(w.document.querySelectorAll('#ideaList .idea').length, 2); ok('idea bits are captured');
  type($('iPara'), 'Presence means attention on now. Worry lives in the future. Stillness helps decisions.'); click($('iSplit'));
  assert.ok($('splitOut').querySelectorAll('[data-sp]').length >= 3); click($('spAdd'));
  assert.ok(w.document.querySelectorAll('#ideaList .idea').length >= 5); ok('a paragraph is broken into idea bits');
  w.location.hash = '#write'; await wait(20);
  click($('wSuggest'));
  assert.ok($('chList').textContent.toLowerCase().includes('habits')); ok('chapters are suggested from shared tags');
  type($('wTitle'), 'Small Steps, Big Ventures'); type($('cDraft'), 'My first draft of the habits chapter.');
  assert.ok($('wWords').textContent.includes('words')); ok('chapter drafting counts words');
  type($('wVenture'), 'Teach AI trainers with real data');
  click(w.document.querySelector('[data-cm=ai]'));
  assert.ok($('fText').value.includes('Teach AI trainers') && $('fText').value.includes('Small daily habits')); ok('Bring-together prompt uses my bits and venture');
  click($('btnSave'));

  // ---- keyword library: unique keywords, knowledge panel, suggestions ----
  w.location.hash = '#keys'; await wait(20);
  assert.strictEqual(w.document.querySelectorAll('#kList article').length, 100); ok('the keyword library lists 100 built-in keywords');
  type($('kNew'), 'proctoring'); type($('kTitle'), 'Online exam proctoring'); type($('kSum'), 'Proctoring tools watch exams remotely, which raises privacy and fairness questions colleges must weigh.'); click($('kAdd'));
  assert.ok($('kMsg').textContent.includes('assigned to you forever')); ok('a new keyword can be assigned');
  type($('kNew'), 'bias'); type($('kTitle'), 'Another bias'); type($('kSum'), 'This should be refused because the keyword already exists in the library.'); click($('kAdd'));
  assert.ok($('kMsg').textContent.includes('never reused')); ok('an assigned keyword cannot be reused');
  click(w.document.querySelector('[data-kr=proctoring]'));
  type($('kNew'), 'proctoring'); type($('kTitle'), 'Second try'); type($('kSum'), 'A retired keyword is still assigned, so this second attempt must be refused too.'); click($('kAdd'));
  assert.ok($('kMsg').textContent.includes('never reused')); ok('a retired keyword is still never reused');
  w.location.hash = '#ideas'; await wait(20);
  type($('iText'), 'Check who is missing from the data before trusting any model output'); type($('iTags'), 'bias, fairness'); click($('iAdd'));
  w.location.hash = '#dash'; await wait(20);
  type($('hq'), 'priv'); assert.ok($('suggest').textContent.includes('privacy') && $('suggest').classList.contains('open')); ok('typing shows keyword suggestions');
  type($('hq'), 'bias'); click($('hFind'));
  assert.ok($('bestOut').querySelector('.kwp') && $('bestOut').textContent.includes('Bias and fairness') && $('bestOut').textContent.includes('Official resources')); ok('a keyword search shows the knowledge panel');
  assert.ok($('bestOut').textContent.includes('1 ideas')); ok('the panel counts my own work on the keyword');
  click($('bestOut').querySelector('[data-kwlearn]'));
  assert.ok($('bestOut').textContent.includes('Learned')); ok('a keyword can be marked as learned');
  click($('bestOut').querySelector('[data-kw]')); await wait(20);
  assert.deepStrictEqual(active(), ['kw']); assert.ok($('kwPage').textContent.includes('Training prompt') && $('kwPage').textContent.includes('Related keywords')); ok('the keyword page opens');
  w.location.hash = '#dash'; await wait(20); type($('hq'), '');

  // ---- real-world problems, agent projects, design studio ----
  type($('hq'), 'bias'); click($('hFind'));
  assert.ok($('bestOut').textContent.includes('Real-world problem') && $('bestOut').textContent.includes('Design an agent')); ok('the knowledge panel shows a real-world problem and a design button');
  w.location.hash = '#projects'; await wait(20);
  assert.strictEqual(w.document.querySelectorAll('#pList article').length, 30); ok('30 agent projects are listed');
  click(w.document.querySelector('[data-proj=p-quizsmith]'));
  assert.ok($('pDetail').textContent.includes('Four-week plan') && $('pDetail').textContent.includes('Guardrails')); ok('a project opens with the full agent design canvas');
  click($('pDetail').querySelector('[data-pw]'));
  assert.ok($('pDetail').textContent.includes('1 of 4 done')); ok('project milestones can be ticked');
  click(w.document.querySelector('[data-pact=exp]'));
  w.location.hash = '#exp'; await wait(20); assert.ok($('expList').textContent.includes('Agent project: Quiz and question-bank agent')); w.location.hash = '#projects'; await wait(20); ok('a project can be logged in my experience');
  type($('dsKw'), 'privacy'); click(w.document.querySelector('[data-da=T]')); click($('dsGo'));
  assert.ok($('dsOut').textContent.includes('Guardrails') && $('dsOut').textContent.includes('Keep personal data out of public tools')); ok('the design studio builds an agent for any keyword');
  click(w.document.querySelector('[data-dsave]'));
  assert.ok($('dsSaved').textContent.includes('privacy')); ok('a design can be saved');
  w.location.hash = '#dash'; await wait(20); type($('hq'), 'substitution'); click($('hFind'));
  assert.ok($('bestOut').textContent.includes('Substitution planner')); ok('search finds agent projects');

  // ---- practice: sharpen the saw ----
  w.location.hash = '#practice'; await wait(20);
  click(w.document.querySelector('[data-pr=start]'));
  for (let i = 0; i < 3; i++) {
    type($('prAns'), 'I would apply this idea to the problem by checking the data first.'); click(w.document.querySelector('[data-pr=reveal]'));
    assert.ok($('prCard').textContent.includes('Agent idea')); click(w.document.querySelector('[data-grade=good]'));
  }
  assert.ok($('prKpis').textContent.includes('Reviewed today') && /Reviewed today\s*3/.test($('prKpis').textContent)); ok('three practice cards are reviewed and scheduled');
  assert.ok($('renew').children.length >= 4); ok('four weekly renewal commitments are shown');
  w.location.hash = '#dash'; await wait(20);
  assert.strictEqual($('daySteps').children.length, 5); assert.ok($('daySteps').textContent.includes('Sharpen the saw')); ok('Today includes the sharpen-the-saw step');
  assert.ok(/href="https:\/\/www\.youtube\.com\/@ThisOne-007"/.test($('heroYt').outerHTML)); ok('Home links to my YouTube channel');
  w.location.hash = '#media'; await wait(20);
  click($('ytLoad')); assert.ok($('ytFrame').innerHTML.includes('videoseries')); ok('my latest videos can be shown in the page');
  click($('phLoad')); assert.ok($('phFrame').innerHTML.includes('sandbox') && $('phFrame').innerHTML.includes('script.google.com')); ok('my photos can be previewed in a sandboxed frame');
  w.location.hash = '#dash'; await wait(20); type($('hq'), '');

  // ---- NAS index import and search ----
  w.location.hash = '#data'; await wait(20);
  assert.ok($('idxCmd').textContent.includes('Export-Csv') && $('idxCmd').textContent.includes('RIZWAN_NAS')); ok('NAS index command is built');
  type($('nIp'), '192.168.1.20');
  const csv = '"Name","DirectoryName","Extension","Length","Modified"\r\n"Invoice March.pdf","C:\\RIZWAN_NAS\\10_raw\\unstructured\\documents",".pdf","20480","2026-03-02"\r\n"holiday.jpg","C:\\RIZWAN_NAS\\10_raw\\unstructured\\images",".jpg","1048576","2025-08-10"\r\n';
  Object.defineProperty($('idxFile'), 'files', { value: [new w.File([csv], 'nas_index.csv')] }); change($('idxFile')); await wait(60);
  assert.ok($('idxInfo').textContent.includes('2 files')); ok('NAS file list is imported');
  w.location.hash = '#dash'; await wait(20);
  type($('hq'), 'invoice pdf'); click($('hFind'));
  assert.ok($('bestOut').textContent.includes('Invoice March.pdf') && $('bestOut').textContent.includes('Copy network path')); ok('NAS files are searchable with network paths');
  click(w.document.querySelector('#scopeChips [data-sc=nas]'));
  assert.ok(!$('bestOut').textContent.includes('UX mentor')); ok('scope chips narrow the search');
  click(w.document.querySelector('#scopeChips [data-sc=all]'));

  // ---- sync everything to the fake Google Sheet ----
  type($('eTitle'), 'Built a personal NAS'); type($('eSkills'), 'smb, python'); click($('eAdd'));
  type($('tIntent'), 'Learn well so I can serve others');
  connect();
  click($('btnSync2')); await wait(150);
  const keys = Object.keys(server.S.data);
  assert.ok(keys.some((k) => k.startsWith('idea|')) && keys.some((k) => k.startsWith('chapter|')) && keys.some((k) => k.startsWith('exp|'))); ok('ideas, chapters and experience reach the Data tab');
  assert.ok(keys.includes('doc|meta') && keys.includes('doc|intent') && keys.includes('doc|kwdone') && keys.includes('kw|proctoring')); ok('settings, learned keywords and my own keywords are synced too');
  assert.ok(keys.some((k) => k.startsWith('design|')) && keys.includes('doc|prac') && keys.includes('doc|projdone') && keys.includes('doc|plog')); ok('designs, practice cards and project progress are synced');
  assert.strictEqual(server.S.index.length, 2); ok('the NAS index reaches the NAS_Index tab');
  assert.ok(server.S.tabs.Prompts.length >= 7); ok('prompts reach their tab');
  assert.ok($('syncLog').textContent.length >= 0 && $('syncChip').textContent.includes('All synced')); ok('sync chip shows everything is synced');

  // ---- a second device pulls it all down ----
  const B = boot(server);
  B.connect(); click_(B, 'btnSync2'); await wait(200);
  assert.ok(B.$('ideaList').textContent.includes('Small daily habits')); ok('a new device receives the idea bits');
  assert.ok(B.$('chList').textContent.length > 20 && B.$('wTitle').value === 'Small Steps, Big Ventures'); ok('a new device receives the book project');
  B.w.location.hash = '#dash'; await wait(20);
  B.type(B.$('hq'), 'invoice pdf'); click_(B, 'hFind');
  assert.ok(B.$('bestOut').textContent.includes('Invoice March.pdf')); ok('a new device can search the NAS index');

  B.w.location.hash = '#keys'; await wait(20);
  assert.ok(B.$('kList').textContent.includes('proctoring') && B.$('kList').textContent.includes('Learned')); ok('a new device receives my keywords and my learning progress');

  B.w.location.hash = '#projects'; await wait(20);
  assert.ok(B.$('dsSaved').textContent.includes('privacy') && B.$('pList').textContent.includes('1 of 4 weeks')); ok('a new device receives my designs and project progress');
  B.w.location.hash = '#practice'; await wait(20);
  assert.ok(/Reviewed today\s*3/.test(B.$('prKpis').textContent)); ok('a new device receives my practice history');

  // ---- a shared keyword link opens its page ----
  const C = boot(server, 'http://localhost/?k=privacy'); await wait(30);
  assert.deepStrictEqual(C.active(), ['kw']); assert.ok(C.$('kwPage').textContent.includes('Protecting personal data')); ok('?k=keyword opens that keyword page'); C.w.close();

  // ---- delete on one device, then sync both ----
  A.w.location.hash = '#ideas'; await wait(20);
  A.click(A.w.document.querySelector('[data-ix]')); click_(A, 'btnSync2'); await wait(150);
  click_(B, 'btnSync2'); await wait(150);
  assert.strictEqual(B.w.document.querySelectorAll('#ideaList .idea').length, A.w.document.querySelectorAll('#ideaList .idea').length); ok('a deleted idea is removed on the other device');

  // ---- console, session mode ----
  A.w.location.hash = '#console'; await wait(20);
  assert.strictEqual(A.w.document.querySelectorAll('#dbBody tr').length, 11); ok('console lists the database collections');
  A.type(A.$('cq'), 'habits'); assert.ok(A.$('cqOut').textContent.includes('coverage')); ok('search ranking is explained');
  A.click(A.$('presentBtn')); assert.ok(A.w.document.body.classList.contains('present')); ok('session mode turns on'); A.click(A.$('exitPresent'));

  console.log('\n' + n + ' checks passed');
  A.w.close(); B.w.close();
  process.exit(0);
})().catch((e) => { console.error('FAIL: ' + (e.stack || e.message).split('\n').slice(0, 5).join('\n')); process.exit(1); });
function click_(X, id) { X.click(X.$(id)); }
