/**
 * Kaler Body Focus — Macro Calculator Leads Sheet Bridge
 * Paste inside a Google Sheet owned by kalerbodyfocus@gmail.com:
 * Extensions → Apps Script → paste code → Deploy → Web app (Execute as: Me, Access: Anyone)
 */

const BRIDGE_SECRET = "REPLACE_WITH_GOOGLE_MACRO_LEADS_SHEET_SECRET";
const SPREADSHEET_ID = "OPTIONAL_OR_PASTE_SHEET_ID_FROM_URL";
const SHEET_NAME = "Macro Calculator Leads";

const HEADERS = [
  "Submitted At (NZ)",
  "Full Name",
  "Email",
  "WhatsApp",
  "Privacy Consent",
  "Age",
  "Sex",
  "Weight (kg)",
  "Height (cm)",
  "Daily Activity",
  "Exercise Frequency",
  "Goal",
  "Adjustment (%)",
  "TDEE (kcal)",
  "Target Calories (kcal)",
  "Protein (g)",
  "Carbs (g)",
  "Fat (g)",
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

    if (!payload.privacyConsent) {
      return jsonOut({ ok: false, error: "Privacy consent required." });
    }

    const email = safeCell(payload.email);
    const fullName = safeCell(payload.fullName);
    if (!email || !fullName) {
      return jsonOut({ ok: false, error: "Missing email or fullName." });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getOrCreateTargetSheet();
      sheet.appendRow([
        safeCell(payload.submittedAtNz),
        fullName,
        email,
        safeCell(payload.whatsapp),
        "Yes",
        safeCell(payload.age),
        safeCell(payload.sex),
        safeCell(payload.weight),
        safeCell(payload.height),
        safeCell(payload.activity),
        safeCell(payload.exerciseLabel),
        safeCell(payload.goalLabel),
        safeCell(payload.adjustmentPct),
        safeCell(payload.tdee),
        safeCell(payload.targetCalories),
        safeCell(payload.proteinGrams),
        safeCell(payload.carbsGrams),
        safeCell(payload.fatGrams),
      ]);
      SpreadsheetApp.flush();

      return jsonOut({ ok: true });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
