/**
 * 零代偶像 GEN:0 報名系統（試算表後端）
 *
 * 第一次使用：
 *   1. 執行 setup()，授權後會自動建立「報名資料」「設定」兩張工作表
 *   2. 部署 → 新增部署作業 → 網頁應用程式（執行身分：我；存取權：所有人）
 *   3. 把網址貼到 GitHub 的 config.js
 *
 * 平常要改的內容（早鳥截止日、名額、匯款帳號…）都在「設定」工作表，不用改程式。
 */

var TZ = 'Asia/Taipei';
var SHEET_DATA = '報名資料';
var SHEET_SETTINGS = '設定';
var COURSE_START = '2027-01-25';
var COURSE_NAME = '零代偶像 GEN:0 偶像單曲出道計畫';
var COURSE_DATES = '2027/1/25（一）至 1/30（六）';

var STATUS = { UNPAID: '待匯款', PENDING: '待查帳', PAID: '已確認', WAIT: '候補', CANCEL: '取消' };
var HOLD_DAYS = 3;          // 先填表保留名額的天數
var DEFAULT_PLACE = 'MIXCIN 雙星館';
// 「設定」的報名須知留空時使用
var DEFAULT_TERMS = [
  '送出報名即保留名額 ' + HOLD_DAYS + ' 天，請於期限內完成匯款；逾期未匯款將釋出名額。',
  '1/11（一）前取消：全額退費。',
  '1/12（二）至 1/18（一）取消：退還 50% 費用。',
  '1/19（二）起取消：恕不退費。'
];

var HEADERS = [
  '報名編號', '報名時間', '狀態', '姓名', '藝名', '生日', '開課時年齡', '手機', 'Email', 'LINE ID', 'IG',
  '舞蹈經驗', '歌唱經驗', '想說的話', '適用方案', '應繳金額', '匯款末五碼',
  '家長姓名', '與學員關係', '家長手機', '得知管道', '確認信寄出時間', '備註', '提交碼'
];
var TEXT_HEADERS = ['生日', '手機', 'LINE ID', 'IG', '匯款末五碼', '家長手機', '提交碼'];

var DEFAULT_SETTINGS = [
  ['開放報名', '是', '填「是」或「否」。填「否」網站會停止收件'],
  ['原價', '25000', '只填數字'],
  ['早鳥價', '23000', '只填數字'],
  ['早鳥截止日', '', '例：2026/12/31（當天 23:59 前都算早鳥）。留空＝早鳥持續進行'],
  ['名額上限', '', '例：20。留空＝不限；額滿後新報名自動列為候補'],
  ['每日上課時間', '', '例：10:00–18:00。留空則網站不顯示'],
  ['上課地點', '', '例：MIXCIN 雙星館。留空則網站不顯示'],
  ['銀行', '', '例：某某銀行（000）某某分行'],
  ['戶名', '', '匯款戶名'],
  ['帳號', '', '匯款帳號。銀行、戶名、帳號都填好後，網站才會顯示匯款資訊並要求填末五碼'],
  ['報名須知', '', '退費規定等，一行一條（儲存格內換行按 Alt+Enter 或 Option+Enter）'],
  ['官方 LINE', 'https://line.me/R/ti/p/@236umdje', '網站與信件裡的聯絡連結'],
  ['通知信箱', '', '有人報名時通知誰，多個用逗號分隔。留空則不通知']
];

/* ---------- 試算表選單與初始化 ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('GEN:0 報名')
    .addItem('確認收款並寄出報名成功信（選取的列）', 'confirmSelected')
    .addItem('檢查目前設定', 'checkSettings')
    .addSeparator()
    .addItem('初始化工作表', 'setup')
    .addToUi();
}

/** 可重複執行：只補上缺少的工作表與設定，不會清掉既有資料 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);

  var data = ss.getSheetByName(SHEET_DATA) || ss.insertSheet(SHEET_DATA);
  if (data.getLastRow() === 0) {
    data.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#6b14a8').setFontColor('#ffffff');
    data.setFrozenRows(1);
    data.setFrozenColumns(4);
    var rows = data.getMaxRows() - 1;
    TEXT_HEADERS.forEach(function (h) {
      data.getRange(2, HEADERS.indexOf(h) + 1, rows, 1).setNumberFormat('@');
    });
    data.getRange(2, HEADERS.indexOf('報名時間') + 1, rows, 1).setNumberFormat('yyyy/mm/dd hh:mm');
    data.getRange(2, HEADERS.indexOf('確認信寄出時間') + 1, rows, 1).setNumberFormat('yyyy/mm/dd hh:mm');
    data.getRange(2, HEADERS.indexOf('應繳金額') + 1, rows, 1).setNumberFormat('#,##0');
    data.getRange(2, HEADERS.indexOf('狀態') + 1, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation()
        .requireValueInList(statusList_(), true).build());
  }

  var set = ss.getSheetByName(SHEET_SETTINGS) || ss.insertSheet(SHEET_SETTINGS);
  if (set.getLastRow() === 0) {
    set.getRange(1, 1, 1, 3).setValues([['項目', '內容', '說明']])
      .setFontWeight('bold').setBackground('#6b14a8').setFontColor('#ffffff');
    set.setFrozenRows(1);
    set.setColumnWidth(1, 130).setColumnWidth(2, 320).setColumnWidth(3, 520);
    set.getRange(2, 2, set.getMaxRows() - 1, 1).setNumberFormat('@').setWrap(true);
  }
  var existing = readSettings_();
  DEFAULT_SETTINGS.forEach(function (row) {
    if (!(row[0] in existing)) set.getRange(set.getLastRow() + 1, 1, 1, 3).setValues([row]);
  });
}

function checkSettings() {
  var c = getConfig_();
  var lines = [
    '報名狀態：' + (c.open ? '開放中' : '已關閉'),
    '目前收費：NT$ ' + money_(c.price) + '（' + c.plan + '）',
    '早鳥截止日：' + (c.earlyBirdEnd || '未設定，早鳥持續進行'),
    '名額：' + (c.capacity ? c.capacity + ' 位，剩 ' + c.remaining + ' 位' : '不限'),
    '匯款資訊：' + (c.bank ? c.bank.name + '／' + c.bank.holder + '／' + c.bank.account : '未填完整，網站不會顯示')
  ];
  var raw = readSettings_()['早鳥截止日'];
  if (raw && !c.earlyBirdEnd) lines.push('', '⚠ 早鳥截止日「' + raw + '」看不懂，請改成 2026/12/31 這種格式。');
  SpreadsheetApp.getUi().alert(lines.join('\n'));
}

/** 查帳後：選取一列或多列，改為「已確認」並寄出報名成功信 */
function confirmSelected() {
  var ui = SpreadsheetApp.getUi();
  var sheet = SpreadsheetApp.getActiveSheet();
  if (sheet.getName() !== SHEET_DATA) { ui.alert('請先到「' + SHEET_DATA + '」選取要確認的列。'); return; }

  var range = sheet.getActiveRange();
  var first = Math.max(2, range.getRow());
  var last = Math.min(sheet.getLastRow(), range.getLastRow());
  if (last < first) { ui.alert('請選取有報名資料的列。'); return; }

  var head = headerMap_(sheet);
  var targets = [];
  for (var r = first; r <= last; r++) {
    if (sheet.isRowHiddenByFilter(r)) continue;
    var v = sheet.getRange(r, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (v[head['狀態']] === STATUS.CANCEL || v[head['確認信寄出時間']] || !v[head['Email']]) continue;
    targets.push({ row: r, v: v });
  }
  if (!targets.length) { ui.alert('選取的列都已寄過確認信或已取消。'); return; }

  var names = targets.map(function (t) { return t.v[head['姓名']]; }).join('、');
  if (ui.alert('確認收款', '將寄出報名成功信給：\n' + names, ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;

  var s = getConfig_();
  var failed = [];
  targets.forEach(function (t) {
    try {
      sendMail_(t.v[head['Email']], '報名成功｜' + COURSE_NAME, [
        t.v[head['姓名']] + ' 你好，',
        '我們已收到你的款項，報名完成，期待和你一起站上舞台。',
        infoTable_([
          ['報名編號', t.v[head['報名編號']]],
          ['課程日期', COURSE_DATES],
          ['上課時間', s.time],
          ['上課地點', s.place],
          ['繳費金額', 'NT$ ' + money_(t.v[head['應繳金額']])]
        ])
      ], s.line);
      sheet.getRange(t.row, head['狀態'] + 1).setValue(STATUS.PAID);
      sheet.getRange(t.row, head['確認信寄出時間'] + 1).setValue(new Date());
    } catch (err) {
      failed.push(t.v[head['姓名']] + '：' + err.message);
    }
  });
  ui.alert('已寄出 ' + (targets.length - failed.length) + ' 封。' + (failed.length ? '\n\n未寄出：\n' + failed.join('\n') : ''));
}

/* ---------- 網站 API ---------- */

function doGet() {
  try {
    return json_({ success: true, config: getConfig_() });
  } catch (err) {
    console.error(err);
    return json_({ success: false, error: '讀取設定失敗' });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.website) return json_({ success: true, id: '', status: STATUS.PENDING }); // 機器人陷阱欄位
    return json_(register_(body));
  } catch (err) {
    console.error(err);
    return json_({ success: false, error: '系統忙碌中，請稍後再送出一次；不會重複報名。' });
  }
}

function register_(body) {
  var d = clean_(body);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var c, id, status, payBy;
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DATA);
    var head = headerMap_(sheet);
    var rows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues() : [];

    // 同一次填寫重送（例如網路中斷）：直接回傳原本的結果
    for (var i = 0; i < rows.length; i++) {
      if (d.submissionId && String(rows[i][head['提交碼']]) === d.submissionId) {
        return { success: true, id: rows[i][head['報名編號']], status: rows[i][head['狀態']], price: rows[i][head['應繳金額']] };
      }
    }

    c = getConfig_(rows, head);
    if (!c.open) return { success: false, error: '目前未開放報名。', config: c };
    var full = c.capacity > 0 && c.remaining <= 0;

    if (!full && Number(body.priceShown) !== c.price) {
      return { success: false, code: 'PRICE_CHANGED', config: c,
        error: '費用已更新為 NT$ ' + money_(c.price) + '（' + c.plan + '），請確認後再送出。' };
    }
    var problem = validate_(d);
    if (problem) return { success: false, error: problem, config: c };

    var duplicate = rows.some(function (r) {
      return r[head['狀態']] !== STATUS.CANCEL &&
        digits_(r[head['手機']]) === d.phone && String(r[head['姓名']]).trim() === d.name;
    });
    if (duplicate) return { success: false, error: '這個姓名與手機已經報名過了。如需修改資料，請聯絡官方 LINE。' };

    var max = rows.reduce(function (m, r) {
      var n = /(\d+)$/.exec(String(r[head['報名編號']]));
      return n ? Math.max(m, Number(n[1])) : m;
    }, 0);
    id = 'GEN0-' + ('00' + (max + 1)).slice(-Math.max(3, String(max + 1).length));
    status = full ? STATUS.WAIT : d.remitLast5 ? STATUS.PENDING : STATUS.UNPAID;
    payBy = status === STATUS.UNPAID ? payBy_() : '';
    ensureStatusRule_(sheet, head);

    var record = {
      '報名編號': id, '報名時間': new Date(), '狀態': status, '姓名': d.name, '藝名': d.stageName,
      '生日': d.birthday, '開課時年齡': ageAtStart_(d.birthday), '手機': d.phone, 'Email': d.email,
      'LINE ID': d.lineId, 'IG': d.instagram, '舞蹈經驗': d.dance, '歌唱經驗': d.vocal, '想說的話': d.message,
      '適用方案': c.plan, '應繳金額': c.price, '匯款末五碼': d.remitLast5,
      '家長姓名': d.guardianName, '與學員關係': d.guardianRelation, '家長手機': d.guardianPhone,
      '得知管道': d.source, '提交碼': d.submissionId,
      '備註': full && d.remitLast5 ? '送出時剛好額滿，但已填匯款末五碼，請主動聯繫'
        : payBy ? '保留名額至 ' + payBy + '，逾期未匯款可釋出' : ''
    };
    var out = [];
    for (var h in head) out[head[h]] = safe_(h in record ? record[h] : '');
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, out.length).setValues([out]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  // 寄信失敗不影響報名結果
  try { mailApplicant_(d, c, id, status, payBy); } catch (err) { console.error('學員信件失敗', err); }
  try { mailStaff_(d, c, id, status); } catch (err2) { console.error('通知信件失敗', err2); }
  return { success: true, id: id, status: status, price: c.price, payBy: payBy };
}

function clean_(b) {
  var t = function (k, max) { return String(b[k] == null ? '' : b[k]).trim().slice(0, max); };
  return {
    submissionId: t('submissionId', 60), name: t('name', 40), stageName: t('stageName', 40),
    birthday: t('birthday', 10), phone: digits_(t('phone', 20)), email: t('email', 120),
    lineId: t('lineId', 60), instagram: t('instagram', 60), dance: t('dance', 20), vocal: t('vocal', 20),
    message: t('message', 500), remitLast5: t('remitLast5', 5), source: t('source', 30),
    guardianName: t('guardianName', 40), guardianRelation: t('guardianRelation', 20),
    guardianPhone: digits_(t('guardianPhone', 20)), agree: b.agree === true
  };
}

function validate_(d) {
  if (!d.name) return '請填寫姓名。';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.birthday) || isNaN(new Date(d.birthday).getTime())) return '請填寫正確的生日。';
  var age = ageAtStart_(d.birthday);
  if (age < 3 || age > 100) return '請確認生日的年份。';
  if (!/^09\d{8}$/.test(d.phone)) return '手機請填 09 開頭的 10 位數字。';
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(d.email)) return '請填寫正確的 Email。';
  if (!d.lineId) return '請填寫 LINE ID。';
  if (age < 18 && (!d.guardianName || !d.guardianRelation || !/^09\d{8}$/.test(d.guardianPhone))) {
    return '未滿 18 歲請填寫家長姓名、關係與手機。';
  }
  if (d.remitLast5 && !/^\d{5}$/.test(d.remitLast5)) return '匯款末五碼請填 5 位數字，還沒匯款可以先空著。';
  if (!d.agree) return '請勾選同意事項。';
  return '';
}

/* ---------- 設定與計價 ---------- */

function getConfig_(rows, head) {
  var s = readSettings_();
  var original = Number(s['原價']) || 25000;
  var early = Number(s['早鳥價']) || 23000;
  var end = parseDate_(s['早鳥截止日']);
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var isEarly = !end || today <= end;
  var capacity = Number(s['名額上限']) || 0;
  var remaining = null;

  if (capacity) {
    if (!rows) {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DATA);
      head = headerMap_(sheet);
      rows = sheet.getLastRow() > 1
        ? sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues() : [];
    }
    var taken = rows.filter(function (r) {
      var st = r[head['狀態']];
      return st === STATUS.UNPAID || st === STATUS.PENDING || st === STATUS.PAID;
    }).length;
    remaining = Math.max(0, capacity - taken);
  }
  var hasBank = s['銀行'] && s['戶名'] && s['帳號'];
  return {
    open: s['開放報名'] !== '否',
    originalPrice: original, earlyPrice: early, isEarlyBird: isEarly, earlyBirdEnd: end,
    price: isEarly ? early : original, plan: isEarly ? '早鳥價' : '原價',
    capacity: capacity, remaining: remaining,
    time: s['每日上課時間'] || '', place: s['上課地點'] || DEFAULT_PLACE, holdDays: HOLD_DAYS,
    bank: hasBank ? { name: s['銀行'], holder: s['戶名'], account: s['帳號'] } : null,
    terms: s['報名須知'] ? s['報名須知'].split('\n').map(function (x) { return x.trim(); }).filter(String) : DEFAULT_TERMS,
    line: /^https:\/\//.test(s['官方 LINE'] || '') ? s['官方 LINE'] : ''
  };
}

function readSettings_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SETTINGS);
  if (!sheet) throw new Error('找不到「設定」工作表，請先執行 setup()');
  var out = {};
  if (sheet.getLastRow() < 2) return out;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) {
    if (r[0]) out[r[0].trim()] = r[1].trim();
  });
  return out;
}

/** 接受 2026/12/31、2026-12-31、12/31；看不懂回傳空字串 */
function parseDate_(text) {
  var m = /^(?:(\d{4})[\/\-.])?(\d{1,2})[\/\-.](\d{1,2})$/.exec(text || '');
  if (!m) return '';
  var month = Number(m[2]), day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  var year = m[1] || (month > 1 ? '2026' : '2027'); // 沒寫年份：1 月算 2027，其餘算 2026
  return year + '-' + ('0' + month).slice(-2) + '-' + ('0' + day).slice(-2);
}

/* ---------- 信件 ---------- */

function mailApplicant_(d, c, id, status, payBy) {
  var waiting = status === STATUS.WAIT, unpaid = status === STATUS.UNPAID;
  var parts = [d.name + ' 你好，'];
  if (waiting) {
    parts.push('目前名額已滿，我們先為你登記候補。有名額釋出時會主動與你聯繫，請先不要匯款。');
  } else if (unpaid) {
    parts.push('已為你保留名額至 ' + payBy + '。請在期限內完成匯款，匯款後到官方 LINE 回報「報名編號」與「匯款帳號末五碼」，查帳後會寄出報名成功信。');
  } else {
    parts.push('我們已收到你的報名資料，會核對你的匯款末五碼，確認後再寄出報名成功信。');
  }
  parts.push(infoTable_([
    ['報名編號', id], ['課程日期', COURSE_DATES], ['上課時間', c.time], ['上課地點', c.place],
    ['費用', waiting ? '' : 'NT$ ' + money_(c.price) + '（' + c.plan + '）'],
    ['匯款期限', unpaid ? payBy : ''],
    ['銀行', unpaid && c.bank ? c.bank.name : ''], ['戶名', unpaid && c.bank ? c.bank.holder : ''],
    ['帳號', unpaid && c.bank ? c.bank.account : ''],
    ['匯款末五碼', waiting || unpaid ? '' : d.remitLast5]
  ]));
  if (!waiting && c.terms.length) parts.push('報名須知：' + c.terms.join(' '));
  sendMail_(d.email, (waiting ? '已登記候補｜' : unpaid ? '已保留名額｜' : '已收到報名｜') + COURSE_NAME, parts, c.line);
}

function mailStaff_(d, c, id, status) {
  var to = readSettings_()['通知信箱'];
  if (!to) return;
  sendMail_(to, '[GEN:0] ' + status + '：' + d.name + '（' + id + '）', [
    '收到一筆新報名。',
    infoTable_([['姓名', d.name], ['手機', d.phone], ['LINE ID', d.lineId], ['方案', c.plan + ' NT$ ' + money_(c.price)],
      ['匯款末五碼', d.remitLast5], ['狀態', status]]),
    '完整資料：' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ], '');
}

/** paragraphs：字串會跳脫成段落；infoTable_ 的結果直接放入 */
function sendMail_(to, subject, paragraphs, line) {
  var html = paragraphs.map(function (p) {
    return typeof p === 'string' ? '<p style="margin:0 0 16px">' + esc_(p) + '</p>' : p.html;
  }).join('');
  if (line) html += '<p style="margin:16px 0 0">有任何問題，歡迎聯絡 <a href="' + esc_(line) + '" style="color:#6b14a8">MIXCIN 官方 LINE</a>。</p>';
  MailApp.sendEmail({
    to: to, subject: subject, name: 'MIXCIN DANCE ACADEMY',
    htmlBody: '<div style="max-width:560px;margin:0 auto;font:16px/1.7 sans-serif;color:#1a1020">' +
      '<div style="background:#fbfa05;border-bottom:6px solid #6b14a8;padding:20px 24px;font-size:22px;font-weight:900">零代偶像 GEN:0</div>' +
      '<div style="padding:24px">' + html + '</div></div>'
  });
}

function infoTable_(pairs) {
  return { html: '<table style="border-collapse:collapse;width:100%;margin:0 0 16px">' + pairs.filter(function (p) {
    return p[1] !== '' && p[1] != null;
  }).map(function (p) {
    return '<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e4dcea;color:#6a5a75;white-space:nowrap">' + esc_(p[0]) +
      '</td><td style="padding:8px 0;border-bottom:1px solid #e4dcea;font-weight:700">' + esc_(p[1]) + '</td></tr>';
  }).join('') + '</table>' };
}

/* ---------- 小工具 ---------- */

function statusList_() {
  return [STATUS.UNPAID, STATUS.PENDING, STATUS.PAID, STATUS.WAIT, STATUS.CANCEL];
}
/** 舊版工作表的狀態下拉選單沒有「待匯款」，第一次用到時補上 */
function ensureStatusRule_(sheet, head) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('statusRuleV2')) return;
  sheet.getRange(2, head['狀態'] + 1, sheet.getMaxRows() - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(statusList_(), true).build());
  props.setProperty('statusRuleV2', '1');
}
/** 今天起算 HOLD_DAYS 天，例：12/27（日） */
function payBy_() {
  var t = new Date(Date.now() + HOLD_DAYS * 86400000);
  return Utilities.formatDate(t, TZ, 'M/d') + '（' + '日一二三四五六'.charAt(Number(Utilities.formatDate(t, TZ, 'u')) % 7) + '）';
}

function headerMap_(sheet) {
  var map = {};
  sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].forEach(function (h, i) { if (h) map[h] = i; });
  HEADERS.forEach(function (h) { if (!(h in map)) throw new Error('「報名資料」缺少欄位：' + h); });
  return map;
}
function ageAtStart_(birthday) {
  var b = birthday.split('-').map(Number), s = COURSE_START.split('-').map(Number);
  return s[0] - b[0] - (s[1] < b[1] || (s[1] === b[1] && s[2] < b[2]) ? 1 : 0);
}
function digits_(v) { return String(v).replace(/\D/g, ''); }
function money_(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
/** 避免使用者輸入被試算表當成公式執行 */
function safe_(v) { return typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function esc_(v) {
  return String(v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
