// Reads the keyword library out of index.html (the single source of truth).
const fs = require('fs');
const path = require('path');

const AUD = { S: 'Students', T: 'Teachers', P: 'Principals', F: 'Faculty' };
const LVL = { B: 'Beginner', I: 'Intermediate', A: 'Advanced' };

function loadKeywords(file) {
  const html = fs.readFileSync(file || path.join(__dirname, '..', 'index.html'), 'utf8');
  const a = html.indexOf('/*KW:START*/');
  const b = html.indexOf('/*KW:END*/');
  if (a < 0 || b < 0) throw new Error('keyword block markers not found in index.html');
  const c = html.indexOf('/*KWP:START*/');
  const d = html.indexOf('/*KWP:END*/');
  if (c < 0 || d < 0) throw new Error('problems and projects block markers not found in index.html');
  const D = new Function(html.slice(a, b) + html.slice(c, d) +
    ';return {KW_RES,KW_CATS,KW_TEXT,KW_PROB,PROJECTS,AGENT_AUD,kwDesign,projDesign}')();
  const { KW_RES, KW_CATS, KW_TEXT } = D;
  const list = KW_TEXT.trim().split('\n').map((line) => {
    const f = line.split('|');
    return { id: f[0], title: f[1], aud: f[2], cat: f[3], lvl: f[4], sum: f[5], act: f[6],
      resIds: (f[7] || '').split(',').filter(Boolean), retired: f[8] === 'x', fields: f.length };
  });
  list.forEach((k) => { k.res = k.resIds.map((r) => KW_RES[r]).filter(Boolean); });
  return { list, KW_RES, KW_CATS, KW_PROB: D.KW_PROB, PROJECTS: D.PROJECTS, kwDesign: D.kwDesign, projDesign: D.projDesign };
}
module.exports = { loadKeywords, AUD, LVL };
