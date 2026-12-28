/**
 * ClipHub: receives the leads from the website and writes them in this Google Sheet.
 *
 * SETUP (once):
 * 1. Create a new Google Sheet, then Extensions > Apps Script.
 * 2. Delete what is there, paste this whole file, save.
 * 3. Choose the function "setup" at the top, click Run, and accept the permissions.
 * 4. Deploy > New deployment > type "Web app".
 *    Execute as: Me.  Who has access: Anyone.  Click Deploy.
 * 5. Copy the Web app URL (it ends with /exec) and paste it in index.html, in  leads: "..."
 *
 * After changing this code: Deploy > Manage deployments > Edit > New version.
 */

// true = you get an email for each hot lead. false = no emails.
const EMAIL_HOT_LEADS = true;

const SHEET_NAME = "Leads";
const HEADERS = ["التاريخ", "الأولوية", "النقط", "الحالة", "الاسم", "الهاتف", "واتساب", "الاختيار", "إمتى يبدا",
  "المستوى", "المشكل", "الوقت", "المصدر", "الحملة", "مكرر", "ملاحظات", "المجموعة"];
const STATUSES = ["جديد", "تواصلنا معاه", "مهتم", "خلص", "ما جاوبش", "ما مهتمش"];

// Text shown in the sheet, and points used to sort the leads.
const CHOICES = {
  level: { "new": ["جديد", 5], "started": ["بدا، أقل من 500$", 10], "500": ["+500$ فالشهر", 20], "2000": ["Pro +2000$ فالشهر", 40] },
  blocker: { begin: ["ما عرفش منين يبدا", 0], views: ["ما كيجيبش مشاهدات", 0], money: ["مشاهدات بلا فلوس", 0], scale: ["بغا يكبر المدخول", 0] },
  hours: { lt1: ["أقل من ساعة", 0], "1to3": ["1 حتى 3 سوايع", 5], gt3: ["كثر من 3 سوايع", 10] },
  path: { free: ["المجموعة المجانية", 0], academy: ["ClipHub Academy", 40] },
  start: { "": ["", 0], now: ["دابا", 30], month: ["هاد الشهر", 15], info: ["غير التفاصيل", 0] },
  where: { "": ["", 0], discord: ["Discord", 0], whatsapp: ["واتساب", 0], both: ["بجوج", 0] }
};

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  sheet.setRightToLeft(true);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold").setBackground("#000000").setFontColor("#ffffff");
  sheet.setFrozenRows(1);
  sheet.getRange("A2:A").setNumberFormat("yyyy-mm-dd hh:mm");
  sheet.getRange("D2:D").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  const priority = sheet.getRange("B2:B");
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("HOT").setBackground("#F5142D").setFontColor("#ffffff").setRanges([priority]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("WARM").setBackground("#FFD9A0").setRanges([priority]).build()
  ]);
  if (EMAIL_HOT_LEADS) MailApp.getRemainingDailyQuota(); // asks for the email permission now
}

// Open the Web app URL in a browser to check the connection.
function doGet() {
  const ready = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  return ContentService.createTextOutput(ready ? "ClipHub: connected" : "ClipHub: run the setup function first");
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const lead = JSON.parse(e.postData.contents);

    // Bots fill the hidden field or finish in a second.
    if (lead.trap || Number(lead.seconds) < 4) return reply(true);

    const name = clean(lead.name, 60);
    const phone = String(lead.phone || "");
    if (name.length < 2 || !/^\+[1-9]\d{7,14}$/.test(phone)) return reply(false);

    const text = {};
    let points = 0;
    for (const key in CHOICES) {
      const value = String(lead[key] || "");
      if (!Object.prototype.hasOwnProperty.call(CHOICES[key], value)) return reply(false);
      text[key] = CHOICES[key][value][0];
      points += CHOICES[key][value][1];
    }
    const priority = points >= 70 ? "HOT" : points >= 40 ? "WARM" : "COLD";

    lock.waitLock(15000);

    // The same request sent twice (slow connection) is written once.
    const cache = CacheService.getScriptCache();
    const id = "lead-" + clean(lead.id, 40);
    if (cache.get(id)) return reply(true);

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const last = sheet.getLastRow();
    const known = last > 1 && sheet.getRange(2, 6, last - 1, 1).getValues().some(function (r) {
      return String(r[0]).replace(/\D/g, "") === phone.slice(1);
    });
    const row = [new Date(), priority, points, STATUSES[0], asText(name), asText(phone), "https://wa.me/" + phone.slice(1),
      text.path, text.start, asText(text.level), text.blocker, text.hours,
      asText(clean(lead.source, 80)), asText(clean(lead.campaign, 80)), known ? "نعم" : "", "", text.where];
    sheet.getRange(last + 1, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
    cache.put(id, "1", 21600);
    lock.releaseLock();

    if (EMAIL_HOT_LEADS && priority === "HOT") {
      try {
        MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "ClipHub: HOT lead, " + name,
          [name, phone, "https://wa.me/" + phone.slice(1), text.path, text.start, text.level, text.blocker, text.hours].join("\n"));
      } catch (mailError) { console.error(mailError); } // the lead is already saved
    }
    return reply(true);
  } catch (error) {
    console.error(error);
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}

function clean(value, max) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

// Keeps text such as "+212..." or "=..." as plain text, never as a formula.
function asText(value) {
  return /^[=+\-@']/.test(value) ? "'" + value : value;
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
