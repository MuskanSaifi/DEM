import crypto from "crypto";
import jwt from "jsonwebtoken";
import SalesLead from "@/models/SalesLead";
import SalesAdmin from "@/models/SalesAdmin";
import connectdb from "@/lib/dbConnect";
import { getJwtSecret, getMetaSheetSyncSecret } from "@/lib/env";
import { NextResponse } from "next/server";

function normalizeMobile(value) {
  let s = String(value || "")
    .replace(/^p:/i, "")
    .replace(/\s+/g, "");
  s = s.replace(/\D/g, "");
  if (s.startsWith("91") && s.length >= 12) s = s.slice(-10);
  if (s.startsWith("0") && s.length === 11) s = s.slice(1);
  return s;
}

function pick(row, keys) {
  if (!row || typeof row !== "object") return "";
  const map = {};
  for (const [k, v] of Object.entries(row)) {
    map[String(k).trim().toLowerCase().replace(/\s+/g, " ")] = v;
  }
  for (const key of keys) {
    const found = map[key.toLowerCase()];
    if (found !== undefined && found !== null && String(found).trim() !== "") {
      return String(found).trim();
    }
  }
  return "";
}

function parseSheetDate(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const s = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(s) && Number(s) > 20000) {
    const excel = Number(s);
    return new Date(Date.UTC(1899, 11, 30) + excel * 86400000);
  }
  const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    return new Date(year, Number(m[2]) - 1, Number(m[1]));
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  if (left.length === 0 || right.length === 0 || left.length !== right.length) {
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

async function authorize(req) {
  const secret = getMetaSheetSyncSecret();
  const headerSecret =
    req.headers.get("x-meta-sheet-secret") ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (secret && headerSecret && safeEqual(headerSecret, secret)) {
    return { type: "script" };
  }

  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return null;
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== "sales-admin") return null;
    return { type: "admin", id: decoded.id };
  } catch {
    return null;
  }
}

function formatRow(row) {
  const clientName = pick(row, [
    "name",
    "client name",
    "clientname",
    "full name",
    "fullname",
    "full_name",
  ]);
  const mobileRaw = pick(row, [
    "phone number",
    "phone",
    "mobile",
    "mobile number",
    "mobilenumber",
    "contact",
  ]);
  const mobile = normalizeMobile(mobileRaw);
  if (!clientName || mobile.length < 10) return null;

  const product =
    pick(row, [
      "product",
      "type products sell",
      "type product sell",
      "sheet",
      "tab",
      "sheetTab",
      "sheet tab",
      "product tab",
    ]) || "Meta Ads";

  return {
    clientName,
    companyName: pick(row, [
      "company",
      "company name",
      "companyname",
      "company_name",
    ]),
    mobile,
    email: pick(row, ["email", "e-mail"]).toLowerCase(),
    state: pick(row, ["state"]),
    product,
    platform: pick(row, ["platform", "source", "ad platform", "business type"]),
    address: pick(row, ["address", "location", "street_address", "street address"]),
    sheetRemarks: pick(row, ["remarks", "remark", "comment"]),
    sheetFeedback: pick(row, ["feedback", "follow up", "followup"]),
    sheetTab: pick(row, ["sheetTab", "tab", "sheet"]) || product,
    sheetDate: parseSheetDate(pick(row, ["date", "lead date", "created"])),
    metaSheetRowKey: pick(row, ["rowKey", "metaSheetRowKey", "row key"]) || null,
  };
}

export async function POST(req) {
  try {
    await connectdb();
    const auth = await authorize(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const rows = Array.isArray(body?.rows)
      ? body.rows
      : Array.isArray(body?.leads)
        ? body.leads
        : [];

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "rows array required" },
        { status: 400 }
      );
    }

    const admin =
      (auth.id && (await SalesAdmin.findById(auth.id).select("_id"))) ||
      (await SalesAdmin.findOne({ isActive: true }).select("_id")) ||
      (await SalesAdmin.findOne().select("_id"));

    if (!admin?._id) {
      return NextResponse.json(
        { success: false, message: "No sales admin found to own imported leads" },
        { status: 500 }
      );
    }

    const createdBy = admin._id;
    const now = new Date();
    const importBatchId = crypto.randomUUID();

    let inserted = 0;
    let updated = 0;
    let skippedDuplicate = 0;
    let skippedInvalid = 0;

    const existing = await SalesLead.find({}, { mobile: 1, email: 1, metaSheetRowKey: 1 }).lean();
    const mobileSet = new Set(
      existing.map((l) => normalizeMobile(l.mobile)).filter(Boolean)
    );
    const emailSet = new Set(
      existing
        .map((l) => (l.email ? String(l.email).trim().toLowerCase() : ""))
        .filter(Boolean)
    );
    const rowKeySet = new Set(
      existing.map((l) => l.metaSheetRowKey).filter(Boolean)
    );

    for (const raw of rows) {
      const lead = formatRow(raw);
      if (!lead) {
        skippedInvalid += 1;
        continue;
      }

      if (lead.metaSheetRowKey && rowKeySet.has(lead.metaSheetRowKey)) {
        await SalesLead.updateOne(
          { metaSheetRowKey: lead.metaSheetRowKey },
          {
            $set: {
              clientName: lead.clientName,
              companyName: lead.companyName,
              email: lead.email,
              product: lead.product,
              platform: lead.platform,
              address: lead.address,
              sheetRemarks: lead.sheetRemarks,
              sheetFeedback: lead.sheetFeedback,
              sheetTab: lead.sheetTab,
              sheetDate: lead.sheetDate,
            },
          }
        );
        updated += 1;
        continue;
      }

      if (mobileSet.has(lead.mobile)) {
        skippedDuplicate += 1;
        continue;
      }
      if (lead.email && emailSet.has(lead.email)) {
        skippedDuplicate += 1;
        continue;
      }

      await SalesLead.create({
        clientName: lead.clientName,
        companyName: lead.companyName,
        mobile: lead.mobile,
        email: lead.email,
        state: lead.state,
        product: lead.product,
        platform: lead.platform,
        address: lead.address,
        sheetRemarks: lead.sheetRemarks,
        sheetFeedback: lead.sheetFeedback,
        sheetTab: lead.sheetTab,
        sheetDate: lead.sheetDate,
        metaSheetRowKey: lead.metaSheetRowKey || undefined,
        source: "meta_sheet",
        assignedTo: null,
        importedAt: now,
        importBatchId,
        createdBy,
        status: "new",
        paymentStatus: "pending",
      });

      inserted += 1;
      mobileSet.add(lead.mobile);
      if (lead.email) emailSet.add(lead.email);
      if (lead.metaSheetRowKey) rowKeySet.add(lead.metaSheetRowKey);
    }

    return NextResponse.json({
      success: true,
      message: `${inserted} new Meta Sheet leads saved to New Data`,
      inserted,
      updated,
      skippedDuplicate,
      skippedInvalid,
      importBatchId,
    });
  } catch (error) {
    console.error("Meta sheet sync error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
