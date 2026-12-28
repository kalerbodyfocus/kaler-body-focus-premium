/**
 * Kaler Body Focus — Paid Online Coaching Clients Sheet Bridge
 * Paste this inside a Google Sheet owned by kalerbodyfocus@gmail.com:
 * Extensions → Apps Script → paste code → Deploy → Web app (Execute as: Me, Access: Anyone)
 */

const BRIDGE_SECRET = "REPLACE_WITH_GOOGLE_PAID_CLIENTS_SHEET_SECRET";
const SPREADSHEET_ID = "OPTIONAL_OR_PASTE_SHEET_ID_FROM_URL";
const SHEET_NAME = "Paid Coaching Clients";

const HEADERS = [
  "Email",
  "Full Name",
  "Phone",
  "Country",
  "City",
  "Amount",
  "Currency",
  "Program",
  "Stripe Session ID",
  "Paid At",
];

function constantTimeEquals(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length || a.length < 16) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

// Neutralize Google Sheets formula injection (values starting with =, +, -, @)
function safeCell(value) {
  const str = String(value || "").replace(/[\r\n\0]+/g, " ").trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrCreateTargetSheet() {
  const ss =
    SPREADSHEET_ID && SPREADSHEET_ID.indexOf("OPTIONAL") === -1
      ? SpreadsheetApp.openById(SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

function isDuplicateSession(sheet, sessionId) {
  if (!sessionId) return false;
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;
  const sessionColIndex = 9; // Column I: Stripe Session ID
  const values = sheet.getRange(2, sessionColIndex, lastRow - 1, 1).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === sessionId) {
      return true;
    }
  }
  return false;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut({ ok: false, error: "Empty payload." });
    }

    const payload = JSON.parse(e.postData.contents);
    if (!constantTimeEquals(payload.secret, BRIDGE_SECRET)) {
      return jsonOut({ ok: false, error: "Unauthorized." });
    }

    const email = safeCell(payload.email);
    const fullName = safeCell(payload.fullName);
    const sessionId = safeCell(payload.sessionId);

    if (!email || !sessionId) {
      return jsonOut({ ok: false, error: "Missing email or sessionId." });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getOrCreateTargetSheet();
      if (isDuplicateSession(sheet, sessionId)) {
        return jsonOut({ ok: true, deduped: true });
      }

      sheet.appendRow([
        email,
        fullName,
        safeCell(payload.phone),
        safeCell(payload.country),
        safeCell(payload.city),
        safeCell(payload.amount),
        safeCell(payload.currency),
        safeCell(payload.program),
        sessionId,
        safeCell(payload.paidAtIso),
      ]);
      SpreadsheetApp.flush();

      return jsonOut({ ok: true, deduped: false });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
