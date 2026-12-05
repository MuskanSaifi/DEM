/**
 * Paste this into the Advert Google Sheet:
 * Extensions → Apps Script
 *
 * 1. File → Project properties → Script properties:
 *    WEBHOOK_URL = https://www.dialexportmart.com/api/sales/leads/meta-sheet-sync
 *    WEBHOOK_SECRET = (same value as META_SHEET_SYNC_SECRET in Website .env)
 *
 * 2. Run setupTrigger() once (Authorize Google).
 *    It syncs every 5 minutes: every tab (product) → New Data → Meta Sheet.
 *
 * Extra columns kept: Platform, Address, Remarks, Feedback.
 * Product = tab name at the bottom of the sheet.
 */

var SKIP_TAB_NAMES = ["instructions", "template", "readme"];

function setupTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "syncMetaSheetToDialExportMart") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger("syncMetaSheetToDialExportMart")
    .timeBased()
    .everyMinutes(5)
    .create();
  syncMetaSheetToDialExportMart();
}

function syncMetaSheetToDialExportMart() {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty("WEBHOOK_URL");
  var secret = props.getProperty("WEBHOOK_SECRET");
  if (!url || !secret) {
    throw new Error("Set WEBHOOK_URL and WEBHOOK_SECRET in Script properties");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  var rows = [];

  for (var s = 0; s < sheets.length; s++) {
    var sheet = sheets[s];
    var tabName = String(sheet.getName() || "").trim();
    if (!tabName) continue;
    if (SKIP_TAB_NAMES.indexOf(tabName.toLowerCase()) !== -1) continue;

    var values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) continue;

    var header = values[0].map(function (h) {
      return String(h || "").trim().toLowerCase();
    });
    var col = function (aliases) {
      for (var a = 0; a < aliases.length; a++) {
        var idx = header.indexOf(aliases[a]);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    var iName = col(["name", "client name", "full name"]);
    var iPhone = col(["phone number", "phone", "mobile", "mobile number", "contact"]);
    var iEmail = col(["email", "e-mail"]);
    var iPlatform = col(["platform", "source"]);
    var iAddress = col(["address", "location"]);
    var iRemarks = col(["remarks", "remark", "comment"]);
    var iFeedback = col(["feedback", "follow up", "followup"]);
    var iDate = col(["date", "lead date"]);
    if (iName < 0 || iPhone < 0) continue;

    for (var r = 1; r < values.length; r++) {
      var line = values[r];
      var name = cell(line, iName);
      var phone = cell(line, iPhone);
      if (!name || !phone) continue;
      rows.push({
        name: name,
        "phone number": phone,
        email: cell(line, iEmail),
        platform: cell(line, iPlatform),
        address: cell(line, iAddress),
        remarks: cell(line, iRemarks),
        feedback: cell(line, iFeedback),
        date: cell(line, iDate),
        product: tabName,
        sheetTab: tabName,
        rowKey: ss.getId() + ":" + tabName + ":" + (r + 1),
      });
    }
  }

  var batchSize = 200;
  var inserted = 0;
  var updated = 0;
  var skipped = 0;
  for (var i = 0; i < rows.length; i += batchSize) {
    var batch = rows.slice(i, i + batchSize);
    var res = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      headers: { "x-meta-sheet-secret": secret },
      payload: JSON.stringify({ rows: batch }),
      muteHttpExceptions: true,
    });
    var body = {};
    try {
      body = JSON.parse(res.getContentText() || "{}");
    } catch (e) {
      throw new Error("Sync failed: " + res.getContentText());
    }
    if (!body.success) {
      throw new Error(body.message || "Sync failed");
    }
    inserted += body.inserted || 0;
    updated += body.updated || 0;
    skipped += body.skippedDuplicate || 0;
  }

  Logger.log(
    "Meta sheet sync done. new=" +
      inserted +
      " updated=" +
      updated +
      " skipped=" +
      skipped
  );
}

function cell(line, idx) {
  if (idx < 0 || !line || idx >= line.length) return "";
  return String(line[idx] || "").trim();
}
