/**
 * Complaint Log - Google Apps Script Backend
 * ------------------------------------------
 * Deploy this as a Web App (Execute as: Me, Who has access: Anyone)
 * The deployed URL will be used as API_URL in index.html
 *
 * Required Sheets in the same Spreadsheet:
 *  - ComplaintLog
 *  - Sales
 *  - ComplaintTypes
 *  - Severities (list of severity levels)
 *
 * Run setupSheets() ONCE from the Apps Script editor to auto-create the sheets.
 */

// === CONFIG =================================================================
const SHEET_LOG = 'ComplaintLog';
const SHEET_SALES = 'Sales';
const SHEET_TYPES = 'ComplaintTypes';
const SHEET_SEVERITY = 'Severities';

// Folder ID in Google Drive used to store uploaded images.
// Leave empty to auto-create a folder named "ComplaintLog_Images" in My Drive.
let IMAGE_FOLDER_ID = '';

// ============================================================================

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'config';
  return _route(action, {});
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) {}
  const action = body.action || 'submit';
  return _route(action, body);
}

function _route(action, body) {
  try {
    if (action === 'config') {
      return _json({ ok: true, sales: getSales(), types: getTypes(), severities: getSeverities() });
    }
    if (action === 'list') {
      return _json({ ok: true, items: listComplaints() });
    }
    if (action === 'submit') {
      const saved = saveComplaint(body.data || {});
      return _json({ ok: true, row: saved });
    }
    if (action === 'uploadShareImage') {
      const url = _uploadImage(body.imageBase64 || '', body.name || ('share_' + new Date().getTime() + '.png'));
      const direct = _toDirectImageUrl(url);
      return _json({ ok: true, url: url, directUrl: direct });
    }
    return _json({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return _json({ ok: false, error: String(err && err.message || err) });
  }
}

// === CORE ===================================================================

function saveComplaint(data) {
  const sh = _sheet(SHEET_LOG);
  const ts = new Date();

  // Upload image if provided as base64 data URL
  let imageUrl = '';
  if (data.imageBase64 && data.imageBase64.indexOf('data:') === 0) {
    imageUrl = _uploadImage(data.imageBase64, data.imageName || ('img_' + ts.getTime()));
  }

  const row = [
    ts,
    data.jobNumber || '',
    data.saleName || '',
    data.receivedDate || '',
    data.dueDate || '',
    data.customerName || '',
    data.customerPhone || '',
    data.complaintType || '',
    data.severity || '',
    data.details || '',
    imageUrl,
    data.lineUserId || '',
    data.lineDisplayName || ''
  ];
  sh.appendRow(row);
  return { rowIndex: sh.getLastRow(), imageUrl: imageUrl };
}

function listComplaints() {
  const sh = _sheet(SHEET_LOG);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const rng = sh.getRange(2, 1, last - 1, 13).getValues();
  return rng.map(function (r) {
    return {
      timestamp:       _fmtDate(r[0]),
      jobNumber:       r[1],
      saleName:        r[2],
      receivedDate:    _fmtDate(r[3]),
      dueDate:         _fmtDate(r[4]),
      customerName:    r[5],
      customerPhone:   r[6],
      complaintType:   r[7],
      severity:        r[8],
      details:         r[9],
      imageUrl:        r[10],
      lineUserId:      r[11],
      lineDisplayName: r[12]
    };
  }).reverse(); // newest first
}

function getSales()      { return _columnList(SHEET_SALES); }
function getTypes()      { return _columnList(SHEET_TYPES); }
function getSeverities() { return _columnList(SHEET_SEVERITY); }

// === HELPERS ================================================================

function _columnList(sheetName) {
  const sh = _sheet(sheetName);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 1).getValues()
    .map(function (r) { return String(r[0] || '').trim(); })
    .filter(function (v) { return v.length > 0; });
}

function _sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Sheet not found: ' + name + '. Run setupSheets() first.');
  return sh;
}

function _json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function _fmtDate(d) {
  if (!d) return '';
  if (Object.prototype.toString.call(d) === '[object Date]') {
    return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Bangkok', 'yyyy-MM-dd HH:mm');
  }
  return String(d);
}

function _uploadImage(dataUrl, name) {
  const parts = dataUrl.match(/^data:(.+?);base64,(.*)$/);
  if (!parts) return '';
  const mime = parts[1];
  const bytes = Utilities.base64Decode(parts[2]);
  const blob = Utilities.newBlob(bytes, mime, name);
  const folder = _imageFolder();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

// Convert a Drive view URL into a direct-image URL usable by LINE Messaging API
function _toDirectImageUrl(viewUrl) {
  if (!viewUrl) return '';
  const m = viewUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!m) return viewUrl;
  return 'https://drive.google.com/uc?export=view&id=' + m[1];
}

function _imageFolder() {
  if (IMAGE_FOLDER_ID) return DriveApp.getFolderById(IMAGE_FOLDER_ID);
  const name = 'ComplaintLog_Images';
  const it = DriveApp.getFoldersByName(name);
  if (it.hasNext()) {
    const f = it.next();
    IMAGE_FOLDER_ID = f.getId();
    return f;
  }
  const f = DriveApp.createFolder(name);
  IMAGE_FOLDER_ID = f.getId();
  return f;
}

// === ONE-TIME SETUP =========================================================
// Run this function ONCE from the Apps Script editor (Run -> setupSheets)
// to create all required sheets with headers and example data.

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ComplaintLog
  let log = ss.getSheetByName(SHEET_LOG) || ss.insertSheet(SHEET_LOG);
  if (log.getLastRow() === 0) {
    log.getRange(1, 1, 1, 13).setValues([[
      'Timestamp', 'JobNumber', 'SaleName', 'ReceivedDate', 'DueDate',
      'CustomerName', 'CustomerPhone', 'ComplaintType', 'Severity',
      'Details', 'ImageUrl', 'LineUserId', 'LineDisplayName'
    ]]).setFontWeight('bold').setBackground('#475569').setFontColor('#ffffff');
    log.setFrozenRows(1);
    log.autoResizeColumns(1, 13);
  }

  // Sales
  let sales = ss.getSheetByName(SHEET_SALES) || ss.insertSheet(SHEET_SALES);
  if (sales.getLastRow() === 0) {
    sales.getRange(1, 1).setValue('SaleName').setFontWeight('bold').setBackground('#475569').setFontColor('#ffffff');
    sales.getRange(2, 1, 3, 1).setValues([['Sale A'], ['Sale B'], ['Sale C']]);
    sales.setFrozenRows(1);
  }

  // ComplaintTypes
  let types = ss.getSheetByName(SHEET_TYPES) || ss.insertSheet(SHEET_TYPES);
  if (types.getLastRow() === 0) {
    types.getRange(1, 1).setValue('ComplaintType').setFontWeight('bold').setBackground('#475569').setFontColor('#ffffff');
    types.getRange(2, 1, 6, 1).setValues([
      ['Damaged'], ['Late Delivery'], ['Wrong Spec'], ['Wrong Item'], ['Defective'], ['Service Issue']
    ]);
    types.setFrozenRows(1);
  }

  // Severities
  let sev = ss.getSheetByName(SHEET_SEVERITY) || ss.insertSheet(SHEET_SEVERITY);
  if (sev.getLastRow() === 0) {
    sev.getRange(1, 1).setValue('Severity').setFontWeight('bold').setBackground('#475569').setFontColor('#ffffff');
    sev.getRange(2, 1, 3, 1).setValues([['Low'], ['Medium'], ['High']]);
    sev.setFrozenRows(1);
  }

  SpreadsheetApp.getUi().alert('Setup completed. Edit Sales / ComplaintTypes / Severities sheets to use Thai names. Then Deploy -> New deployment -> Web app.');
}
