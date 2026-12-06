// Builds the public site with one crawlable page per keyword, a sitemap and robots.txt.
// Usage: node scripts/build-seo.js <outDir> <baseUrl>
const fs = require('fs');
const path = require('path');
const { loadKeywords, AUD, LVL } = require('./kw-lib');

const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || '_site');
let base = process.argv[3] || process.env.SITE_URL || 'https://YOUR-USERNAME.github.io/rizwan-promptshelf/';
if (!base.endsWith('/')) base += '/';
const { list, KW_CATS, KW_PROB, PROJECTS, kwDesign, projDesign } = loadKeywords();
const YT = 'https://www.youtube.com/@ThisOne-007';
const AUD3 = { S: 'Students', T: 'Teachers', P: 'Principals' };
const active = list.filter((k) => !k.retired);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROLE = { S: 'student', T: 'teacher', P: 'administrator', F: 'teacher' };
const desc = (k) => (k.sum.length <= 155 ? k.sum : k.sum.slice(0, 152).replace(/\s+\S*$/, '') + '...');
const CSS = ':root{color-scheme:light dark}body{font:16px/1.6 system-ui,Roboto,sans-serif;max-width:46rem;margin:0 auto;padding:1rem;color:#202124;background:#fff}' +
  '@media(prefers-color-scheme:dark){body{color:#e8eaed;background:#202124}a{color:#8ab4f8}}a{color:#1967d2}.m{color:#5f6368}.c{display:inline-block;border:1px solid #dadce0;border-radius:99px;padding:0 .7rem;margin:0 .3rem .3rem 0;font-size:.85rem}h1{font-weight:500}';


const ul = (a) => '<ul>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
function canvasStatic(d) {
  return '<h3>' + esc(d.agent) + '</h3><p>' + esc(d.goal) + '</p><h4>Agent loop</h4><ol>' + d.loop.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
    '<h4>Tools</h4>' + ul(d.tools) + '<h4>Memory</h4><p>' + esc(d.memory) + '</p><h4>Guardrails</h4>' + ul(d.guards) +
    '<h4>Human approval</h4><p>' + esc(d.approve) + '</p><h4>Deliverable</h4><p>' + esc(d.deliver) + '</p><h4>How to test it</h4>' + ul(d.evals) + '<h4>Four-week plan</h4>' + ul(d.weeks);
}

function page(k) {
  const url = base + 'k/' + k.id + '.html';
  const roles = [...new Set(k.aud.split('').map((a) => ROLE[a]))];
  const ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource', name: k.title, description: k.sum, url,
    inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'lesson', educationalLevel: LVL[k.lvl],
    teaches: k.title, keywords: k.id, audience: roles.map((r) => ({ '@type': 'EducationalAudience', educationalRole: r })),
    publisher: { '@type': 'Organization', name: 'ThisOne', sameAs: [YT] },
  };
  const rel = active.filter((x) => x.cat === k.cat && x.id !== k.id).slice(0, 5);
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(k.title) + ' | PromptShelf keyword: ' + esc(k.id) + '</title>\n' +
    '<meta name="description" content="' + esc(desc(k)) + '">\n<link rel="canonical" href="' + esc(url) + '">\n' +
    '<meta property="og:type" content="article"><meta property="og:title" content="' + esc(k.title) + '"><meta property="og:description" content="' + esc(desc(k)) + '"><meta property="og:url" content="' + esc(url) + '">\n' +
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<style>' + CSS + '</style></head><body>\n' +
    '<p class="m"><a href="../keywords.html">All keywords</a> › ' + esc(KW_CATS[k.cat]) + '</p>\n<h1>' + esc(k.title) + '</h1>\n' +
    '<p><span class="c">' + esc(k.id) + '</span>' + k.aud.split('').map((a) => '<span class="c">' + AUD[a] + '</span>').join('') + '<span class="c">' + LVL[k.lvl] + '</span></p>\n' +
    '<p>' + esc(k.sum) + '</p>\n<h2>A real-world problem</h2>\n<p>' + esc(KW_PROB[k.id] || '') + '</p>\n<h2>Try this (10 minutes)</h2>\n<p>' + esc(k.act) + '</p>\n' +
    (k.res.length ? '<h2>Official resources</h2>\n<ul>' + k.res.map((r) => '<li><a href="' + esc(r[1]) + '" rel="noopener noreferrer">' + esc(r[0]) + '</a></li>').join('') + '</ul>\n<p class="m">Links go to official sites and can change.</p>\n' : '') +
    '<h2>Design an agentic AI for it</h2>\n' + [...new Set(k.aud.split('').map((a) => (a === 'F' ? 'T' : a)))].map((a) => '<details><summary>For ' + AUD3[a].toLowerCase() + '</summary>' + canvasStatic(kwDesign(k, a)) + '</details>').join('\n') + '\n' +
    '<p><a href="' + esc(YT + '/search?query=' + encodeURIComponent(k.id)) + '" rel="noopener noreferrer">Find this keyword on my YouTube channel</a></p>\n' +
    (rel.length ? '<h2>Related keywords</h2>\n<p>' + rel.map((x) => '<a class="c" href="' + x.id + '.html">' + esc(x.id) + '</a>').join('') + '</p>\n' : '') +
    '<p><a href="../index.html?k=' + encodeURIComponent(k.id) + '">Open this keyword in PromptShelf</a> to copy the training prompt and track your learning.</p>\n' +
    '<hr><p class="m">Train your mind. Then train the AI.</p></body></html>\n';
}


function projectPage(p) {
  const d = projDesign(p);
  const url = base + 'p/' + p.id + '.html';
  const ld = { '@context': 'https://schema.org', '@type': 'LearningResource', name: p.title, description: p.problem, url, inLanguage: 'en', isAccessibleForFree: true,
    learningResourceType: 'project', teaches: p.kws.join(', '), keywords: p.kws.join(', '),
    audience: { '@type': 'EducationalAudience', educationalRole: ROLE[p.aud] }, publisher: { '@type': 'Organization', name: 'ThisOne', sameAs: [YT] } };
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(p.title) + ' | Agent project for ' + AUD3[p.aud].toLowerCase() + '</title>\n' +
    '<meta name="description" content="' + esc(p.problem) + '">\n<link rel="canonical" href="' + esc(url) + '">\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<style>' + CSS + '</style></head><body>\n' +
    '<p class="m"><a href="../projects.html">All agent projects</a> › ' + AUD3[p.aud] + '</p>\n<h1>' + esc(p.title) + '</h1>\n<p><span class="c">' + AUD3[p.aud] + '</span>' + p.kws.map((k) => '<a class="c" href="../k/' + k + '.html">' + esc(k) + '</a>').join('') + '</p>\n' +
    '<h2>Real-world problem</h2>\n<p>' + esc(p.problem) + '</p>\n<h2>The agentic AI to design</h2>\n' + canvasStatic(d) + '\n<hr><p class="m">Train your mind. Then train the AI.</p></body></html>\n';
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'k'), { recursive: true });
fs.mkdirSync(path.join(out, 'data'), { recursive: true });
fs.mkdirSync(path.join(out, 'p'), { recursive: true });

let app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appDesc = 'PromptShelf: train your mind, then train the AI. ' + active.length + ' keyword lessons and ' + PROJECTS.length + ' agent projects on AI in education for students, teachers, principals and faculty, with prompts, ideas and a NAS search.';
app = app.replace('<title>', '<meta name="description" content="' + esc(appDesc) + '">\n<link rel="canonical" href="' + esc(base) + '">\n<title>');
fs.writeFileSync(path.join(out, 'index.html'), app);
active.forEach((k) => fs.writeFileSync(path.join(out, 'k', k.id + '.html'), page(k)));
PROJECTS.forEach((p) => fs.writeFileSync(path.join(out, 'p', p.id + '.html'), projectPage(p)));
let pidx = '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Agent projects for students, teachers and principals | PromptShelf</title>\n<meta name="description" content="' + PROJECTS.length + ' project-based learning briefs: design an agentic AI that solves a real problem in a school or college.">\n<link rel="canonical" href="' + esc(base + 'projects.html') + '">\n<style>' + CSS + '</style></head><body>\n<h1>Agent projects</h1>\n<p class="m"><a href="index.html">Open PromptShelf</a> · <a href="keywords.html">Keywords</a></p>\n';
['S', 'T', 'P'].forEach((a) => { pidx += '<h2>' + AUD3[a] + '</h2>\n<ul>' + PROJECTS.filter((p) => p.aud === a).map((p) => '<li><a href="p/' + p.id + '.html">' + esc(p.title) + '</a> <span class="m">' + esc(p.problem) + '</span></li>').join('') + '</ul>\n'; });
fs.writeFileSync(path.join(out, 'projects.html'), pidx + '<hr><p class="m">Train your mind. Then train the AI.</p></body></html>\n');

let idx = '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n<title>AI in education keywords | PromptShelf</title>\n' +
  '<meta name="description" content="' + esc(appDesc) + '">\n<link rel="canonical" href="' + esc(base + 'keywords.html') + '">\n<style>' + CSS + '</style></head><body>\n<h1>AI in education: ' + active.length + ' keywords</h1>\n<p class="m">Each keyword is assigned once and never reused. <a href="index.html">Open PromptShelf</a></p>\n';
Object.keys(KW_CATS).forEach((c) => {
  const items = active.filter((k) => k.cat === c);
  if (items.length) idx += '<h2>' + esc(KW_CATS[c]) + '</h2>\n<ul>' + items.map((k) => '<li><a href="k/' + k.id + '.html">' + esc(k.id) + '</a> <span class="m">' + esc(k.title) + '</span></li>').join('') + '</ul>\n';
});
fs.writeFileSync(path.join(out, 'keywords.html'), idx + '<hr><p class="m">Train your mind. Then train the AI.</p></body></html>\n');

const today = new Date().toISOString().slice(0, 10);
const urls = [base, base + 'keywords.html', base + 'projects.html'].concat(active.map((k) => base + 'k/' + k.id + '.html'), PROJECTS.map((p) => base + 'p/' + p.id + '.html'));
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '<url><loc>' + esc(u) + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + base + 'sitemap.xml\n');
fs.writeFileSync(path.join(out, 'data', 'keywords.json'), JSON.stringify(active.map((k) => ({ keyword: k.id, title: k.title, audiences: k.aud.split('').map((a) => AUD[a]), category: KW_CATS[k.cat], level: LVL[k.lvl], summary: k.sum, activity: k.act, resources: k.res.map((r) => ({ name: r[0], url: r[1] })) })), null, 1));
console.log('built ' + active.length + ' keyword pages and ' + PROJECTS.length + ' project pages into ' + out);
