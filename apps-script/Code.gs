/**
 * PromptShelf backend – Google Apps Script (the database)
 *
 * TABS IN YOUR GOOGLE SHEET
 *   Prompts (and any other prompt tab)  one tab per shelf, created from the page
 *   Data         every other record: ideas, chapters, experience, runs, settings
 *   NAS_Index    the file list of your NAS (name, folder, type, size, date)
 *
 * SETUP
 * 1. Create a Google Sheet. Name the first tab: Prompts
 * 2. Extensions > Apps Script. Paste this file. Replace SECRET below.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 4. Copy the /exec URL into the page: Google Sheet > Sheet settings. Enter the same SECRET.
 * 5. After any code change: Deploy > Manage deployments > Edit > New version.
 *
 * Cells are written as plain text, so text starting with = + - @ is never run as a formula.
 */
var SECRET = 'change-this-secret';
var DEFAULT_TAB = 'Prompts';
var HEADERS = ['id', 'title', 'category', 'tags', 'text', 'updated'];
var DATA_TAB = 'Data';
var DATA_HEADERS = ['key', 'c', 'id', 'u', 'd', 'j1', 'j2', 'j3', 'j4', 'j5'];
var CHUNK = 45000; // a cell holds at most 50,000 characters
var INDEX_TAB = 'NAS_Index';
var INDEX_HEADERS = ['name', 'dir', 'ext', 'size', 'mtime'];

function clean_(name) {
  var n = String(name || DEFAULT_TAB).replace(/[\[\]*?:\/\\]/g, '').trim().slice(0, 60);
  return n || DEFAULT_TAB;
}

function tab_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var n = clean_(name);
  var sh = ss.getSheetByName(n) || ss.insertSheet(n);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

// write a block of rows as plain text (no formulas)
function put_(sh, row, rows, width) {
  if (!rows.length) return;
  var r = sh.getRange(row, 1, rows.length, width);
  r.setNumberFormat('@');
  r.setValues(rows);
}

function isShelf_(sh) {
  return sh.getLastRow() >= 1 && String(sh.getRange(1, 1).getValue()) === 'id';
}

function rows_(sh) {
  var n = sh.getLastRow();
  if (n < 2) return [];
  var name = sh.getName();
  return sh.getRange(2, 1, n - 1, HEADERS.length).getValues().map(function (r) {
    var o = { tab: name };
    HEADERS.forEach(function (h, i) {
      o[h] = r[i] instanceof Date ? r[i].toISOString() : String(r[i]);
    });
    return o;
  });
}

function tabs_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheets().map(function (s) {
    return { name: s.getName(), gid: s.getSheetId() };
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = e.parameter || {};
  if (p.key !== SECRET) return json_({ error: 'Wrong secret key' });
  try {
    if (p.action === 'data') {
      var d = tab_(DATA_TAB, DATA_HEADERS), n = d.getLastRow(), out = [];
      if (n > 1) {
        d.getRange(2, 1, n - 1, DATA_HEADERS.length).getValues().forEach(function (r) {
          out.push({ c: String(r[1]), id: String(r[2]), u: Number(r[3]) || 0, d: String(r[4]) === '1' ? 1 : 0,
            j: [r[5], r[6], r[7], r[8], r[9]].join('') });
        });
      }
      return json_({ ok: true, rows: out });
    }
    if (p.action === 'index') {
      var ix = tab_(INDEX_TAB, INDEX_HEADERS), m = ix.getLastRow();
      var rows = m > 1 ? ix.getRange(2, 1, m - 1, INDEX_HEADERS.length).getValues().map(function (r) {
        return [String(r[0]), String(r[1]), String(r[2]), Number(r[3]) || 0, String(r[4])];
      }) : [];
      return json_({ ok: true, rows: rows });
    }
    var items = [];
    if (p.all === '1') {
      SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (sh) {
        if (isShelf_(sh)) items = items.concat(rows_(sh));
      });
    } else {
      items = rows_(tab_(p.tab, HEADERS));
    }
    if (p.action === 'search') {
      var q = String(p.q || '').toLowerCase();
      items = items.filter(function (r) {
        return (r.title + ' ' + r.category + ' ' + r.tags + ' ' + r.text).toLowerCase().indexOf(q) > -1;
      });
    }
    return json_({ ok: true, items: items, tabs: tabs_() });
  } catch (err) {
    return json_({ error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.key !== SECRET) return json_({ error: 'Wrong secret key' });

    if (body.action === 'push') return json_(push_(body.items || []));

    if (body.action === 'indexReplace') {
      var ix = tab_(INDEX_TAB, INDEX_HEADERS);
      if (body.first) {
        ix.clearContents();
        ix.getRange(1, 1, 1, INDEX_HEADERS.length).setValues([INDEX_HEADERS]);
      }
      var rows = (body.rows || []).map(function (r) { return [String(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4])]; });
      put_(ix, ix.getLastRow() + 1, rows, INDEX_HEADERS.length);
      return json_({ ok: true });
    }

    var sh = tab_(body.tab, HEADERS);
    var n = sh.getLastRow();
    var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];

    if (body.action === 'upsert') {
      (body.items || []).forEach(function (it) {
        var row = HEADERS.map(function (h) { return it[h] == null ? '' : String(it[h]); });
        var i = ids.indexOf(String(it.id));
        if (i > -1) {
          put_(sh, i + 2, [row], HEADERS.length);
        } else {
          put_(sh, sh.getLastRow() + 1, [row], HEADERS.length);
          ids.push(String(it.id));
        }
      });
    } else if (body.action === 'delete') {
      (body.ids || []).forEach(function (id) {
        var i = ids.indexOf(String(id));
        if (i > -1) { sh.deleteRow(i + 2); ids.splice(i, 1); }
      });
    } else {
      return json_({ error: 'Unknown action' });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// last write wins: an older record never replaces a newer one
function push_(items) {
  var sh = tab_(DATA_TAB, DATA_HEADERS);
  var n = sh.getLastRow();
  var keys = [], stamps = [];
  if (n > 1) {
    var vals = sh.getRange(2, 1, n - 1, 4).getValues();
    vals.forEach(function (r) { keys.push(String(r[0])); stamps.push(Number(r[3]) || 0); });
  }
  var appends = [], saved = 0, skipped = 0;
  items.forEach(function (it) {
    var key = it.c + '|' + it.id;
    var j = String(it.j || '');
    if (j.length > CHUNK * 5) { skipped++; return; }
    var row = [key, it.c, it.id, String(it.u || 0), it.d ? '1' : '0'];
    for (var k = 0; k < 5; k++) row.push(j.slice(k * CHUNK, (k + 1) * CHUNK));
    var i = keys.indexOf(key);
    if (i > -1) {
      if ((Number(it.u) || 0) >= stamps[i]) { put_(sh, i + 2, [row], DATA_HEADERS.length); saved++; } else { skipped++; }
    } else {
      keys.push(key); stamps.push(Number(it.u) || 0); appends.push(row); saved++;
    }
  });
  put_(sh, sh.getLastRow() + 1, appends, DATA_HEADERS.length);
  return { ok: true, saved: saved, skipped: skipped };
}
