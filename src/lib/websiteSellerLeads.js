import SalesLead from "@/models/SalesLead";
import User from "@/models/User";
import Product from "@/models/Product";
import { LEAD_SOURCE } from "@/lib/salesLeadSource";

const SELLER_LIST_LIMIT = 10000;

export function normalizeLeadMobile(value) {
  let s = String(value || "")
    .replace(/^p:/i, "")
    .replace(/\s+/g, "");
  s = s.replace(/\D/g, "");
  if (s.startsWith("91") && s.length >= 12) s = s.slice(-10);
  if (s.startsWith("0") && s.length === 11) s = s.slice(1);
  return s;
}

export function normalizeLeadEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function parseDayRange(date) {
  const dayStart = new Date(`${date}T00:00:00+05:30`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  return { dayStart, dayEnd };
}

function inYmdRange(dateValue, from, to) {
  if (!from || !to) return true;
  if (!dateValue) return false;
  const t = new Date(dateValue).getTime();
  if (!Number.isFinite(t)) return false;
  const { dayStart } = parseDayRange(from);
  const { dayEnd } = parseDayRange(to);
  return t >= dayStart.getTime() && t < dayEnd.getTime();
}

export function sellerPaymentOf(userOrLead) {
  const value = userOrLead?.sellerPayment || userOrLead?.paymentStatus;
  return value === "paid" ? "paid" : "unpaid";
}

function sellerClientName(user) {
  return (
    String(user?.fullname || "").trim() ||
    String(user?.companyName || "").trim() ||
    String(user?.email || "").trim() ||
    "Seller"
  );
}

function productLabelForUser(userId, productsByUser) {
  const names = productsByUser.get(String(userId)) || [];
  if (!names.length) return "Website Seller";
  return names.slice(0, 3).join(", ");
}

export function userToWebsiteSellerLead(user, productNames = []) {
  const mobile = normalizeLeadMobile(user.mobileNumber);
  const label = productNames.length
    ? productNames.slice(0, 3).join(", ")
    : "Website Seller";
  return {
    _id: String(user._id),
    clientName: sellerClientName(user),
    companyName: user.companyName || "",
    mobile,
    email: user.email || "",
    product: label,
    source: LEAD_SOURCE.WEBSITE_SELLER,
    sellerUserId: String(user._id),
    createdAt: user.createdAt,
    importedAt: user.createdAt,
    assignedTo: null,
    createdBy: { fullname: "All Seller" },
    isWebsiteSeller: true,
    sellerPayment: sellerPaymentOf(user),
    paymentStatus: sellerPaymentOf(user),
    remark: user.remark || "",
  };
}

async function buildSkipSets() {
  const [assigned, otherUnassigned, sellerLeads] = await Promise.all([
    SalesLead.find({ assignedTo: { $ne: null } })
      .select("mobile email sellerUserId")
      .lean(),
    SalesLead.find({
      $and: [
        { $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }] },
        { source: { $ne: LEAD_SOURCE.WEBSITE_SELLER } },
      ],
    })
      .select("mobile email")
      .lean(),
    SalesLead.find({ sellerUserId: { $ne: null } })
      .select("sellerUserId assignedTo")
      .lean(),
  ]);

  const mobiles = new Set();
  const emails = new Set();
  const userIds = new Set();

  for (const lead of assigned) {
    const mobile = normalizeLeadMobile(lead.mobile);
    if (mobile) mobiles.add(mobile);
    const email = normalizeLeadEmail(lead.email);
    if (email) emails.add(email);
    if (lead.sellerUserId) userIds.add(String(lead.sellerUserId));
  }

  for (const lead of otherUnassigned) {
    const mobile = normalizeLeadMobile(lead.mobile);
    if (mobile) mobiles.add(mobile);
    const email = normalizeLeadEmail(lead.email);
    if (email) emails.add(email);
  }

  for (const lead of sellerLeads) {
    if (lead.sellerUserId) userIds.add(String(lead.sellerUserId));
  }

  return { mobiles, emails, userIds };
}

async function loadProductNames(userIds) {
  const productsByUser = new Map();
  if (!userIds.length) return productsByUser;
  const products = await Product.find({ userId: { $in: userIds } })
    .select("name userId")
    .lean();
  for (const product of products) {
    const name = String(product?.name || "").trim();
    if (!name) continue;
    const key = String(product.userId);
    const list = productsByUser.get(key) || [];
    if (list.length < 3) list.push(name);
    productsByUser.set(key, list);
  }
  return productsByUser;
}

export async function getWebsiteSellerUnassigned({
  from = null,
  to = null,
  includeList = false,
  limit = SELLER_LIST_LIMIT,
  periods = {},
} = {}) {
  const skip = await buildSkipSets();
  const users = await User.find({})
    .select("fullname companyName mobileNumber email createdAt paymentStatus remark")
    .sort({ createdAt: -1 })
    .lean();

  const eligible = [];
  for (const user of users) {
    if (skip.userIds.has(String(user._id))) continue;
    const mobile = normalizeLeadMobile(user.mobileNumber);
    if (mobile.length < 10) continue;
    if (skip.mobiles.has(mobile)) continue;
    const email = normalizeLeadEmail(user.email);
    if (email && skip.emails.has(email)) continue;
    eligible.push(user);
  }

  const unpaidEligible = eligible.filter((user) => sellerPaymentOf(user) !== "paid");
  const paidEligible = eligible.filter((user) => sellerPaymentOf(user) === "paid");

  const periodCounts = {};
  for (const [key, period] of Object.entries(periods || {})) {
    const pFrom = period?.from || null;
    const pTo = period?.to || null;
    periodCounts[key] = unpaidEligible.filter((user) =>
      inYmdRange(user.createdAt, pFrom, pTo)
    ).length;
  }

  const inRange = eligible.filter((user) => inYmdRange(user.createdAt, from, to));

  const persistedQuery = {
    source: LEAD_SOURCE.WEBSITE_SELLER,
    $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
  };
  if (from && to) {
    const { dayStart } = parseDayRange(from);
    const { dayEnd } = parseDayRange(to);
    const range = { $gte: dayStart, $lt: dayEnd };
    persistedQuery.$and = [
      { $or: [{ createdAt: range }, { importedAt: range }] },
    ];
  }

  const persistedAllQuery = {
    source: LEAD_SOURCE.WEBSITE_SELLER,
    $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
  };

  const [persistedAllCount, persistedInRange] = await Promise.all([
    SalesLead.countDocuments(persistedAllQuery),
    includeList
      ? SalesLead.find(persistedQuery)
          .populate("createdBy", "fullname email")
          .sort({ importedAt: -1, createdAt: -1 })
          .lean()
      : SalesLead.countDocuments(persistedQuery),
  ]);

  const persistedCount = includeList
    ? persistedInRange.length
    : persistedInRange;

  const unpaid = unpaidEligible.length + persistedAllCount;
  const paid = paidEligible.length;
  const all = unpaid;
  const inRangeCount =
    inRange.filter((user) => sellerPaymentOf(user) !== "paid").length + persistedCount;

  if (!includeList) {
    return { all, unpaid, paid, inRange: inRangeCount, leads: [], periodCounts };
  }

  const slice = inRange.slice(0, Math.max(0, limit - (Array.isArray(persistedInRange) ? persistedInRange.length : 0)));
  const productsByUser = await loadProductNames(slice.map((u) => u._id));
  const virtualLeads = slice.map((user) =>
    userToWebsiteSellerLead(user, productsByUser.get(String(user._id)) || [])
  );

  const persistedRows = Array.isArray(persistedInRange) ? persistedInRange : [];
  const persistedUserIds = persistedRows.map((lead) => lead.sellerUserId).filter(Boolean);
  const persistedUsers = persistedUserIds.length
    ? await User.find({ _id: { $in: persistedUserIds } })
        .select("paymentStatus remark")
        .lean()
    : [];
  const persistedUserMap = new Map(
    persistedUsers.map((user) => [String(user._id), user])
  );

  const persistedLeads = persistedRows.map((lead) => {
    const user = persistedUserMap.get(String(lead.sellerUserId || ""));
    const sellerPayment = sellerPaymentOf(user || lead);
    return {
      ...lead,
      _id: String(lead._id),
      sellerUserId: lead.sellerUserId ? String(lead.sellerUserId) : null,
      createdBy: lead.createdBy || { fullname: "All Seller" },
      isWebsiteSeller: true,
      sellerPayment,
      paymentStatus: sellerPayment,
      remark: user?.remark || lead.remark || "",
    };
  });

  const leads = [...persistedLeads, ...virtualLeads]
    .sort((a, b) => {
      const ta = new Date(a.importedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.importedAt || b.createdAt || 0).getTime();
      return tb - ta;
    })
    .slice(0, limit);

  return { all, unpaid, paid, inRange: inRangeCount, leads, periodCounts };
}

export async function materializeWebsiteSellerLeads(ids, adminId) {
  const validIds = (ids || []).filter((id) => id);
  if (!validIds.length) return [];

  const existing = await SalesLead.find({
    $or: [{ _id: { $in: validIds } }, { sellerUserId: { $in: validIds } }],
  })
    .select("_id sellerUserId")
    .lean();

  const existingLeadIds = new Set(existing.map((l) => String(l._id)));
  const existingSellerIds = new Set(
    existing.filter((l) => l.sellerUserId).map((l) => String(l.sellerUserId))
  );

  const missingUserIds = validIds.filter(
    (id) => !existingLeadIds.has(String(id)) && !existingSellerIds.has(String(id))
  );

  if (missingUserIds.length) {
    const users = await User.find({ _id: { $in: missingUserIds } })
      .select("fullname companyName mobileNumber email createdAt paymentStatus remark")
      .lean();
    const productsByUser = await loadProductNames(users.map((u) => u._id));
    const now = new Date();
    const docs = [];

    for (const user of users) {
      const mobile = normalizeLeadMobile(user.mobileNumber);
      if (mobile.length < 10) continue;
      if (sellerPaymentOf(user) === "paid") continue;
      docs.push({
        clientName: sellerClientName(user),
        companyName: user.companyName || "",
        mobile,
        email: user.email || "",
        product: productLabelForUser(user._id, productsByUser),
        source: LEAD_SOURCE.WEBSITE_SELLER,
        sellerUserId: user._id,
        assignedTo: null,
        importedAt: now,
        createdBy: adminId,
        status: "new",
        paymentStatus: "pending",
        sheetRemarks: user.remark || "",
      });
    }

    if (docs.length) {
      try {
        await SalesLead.insertMany(docs, { ordered: false });
      } catch (err) {
        const duplicate =
          err?.code === 11000 ||
          (Array.isArray(err?.writeErrors) &&
            err.writeErrors.length > 0 &&
            err.writeErrors.every((item) => item.code === 11000));
        if (!duplicate) throw err;
      }
    }
  }

  const resolved = await SalesLead.find({
    $or: [{ _id: { $in: validIds } }, { sellerUserId: { $in: validIds } }],
  }).select("_id");

  return resolved.map((lead) => lead._id);
}

export async function findOrMaterializeLead(id, adminId) {
  if (!id) return null;
  let lead = await SalesLead.findById(id);
  if (lead) return lead;
  const resolved = await materializeWebsiteSellerLeads([id], adminId);
  if (!resolved.length) return null;
  return SalesLead.findById(resolved[0]);
}

export function toAllLeadsSellerRow(lead) {
  const paid = sellerPaymentOf(lead) === "paid";
  return {
    ...lead,
    _id: String(lead._id),
    status: lead.status || "new",
    paymentStatus: paid ? "paid" : "pending",
    assignedTo: lead.assignedTo || null,
    remarks: lead.remarks || [],
    gst: lead.gst || "",
    source: LEAD_SOURCE.WEBSITE_SELLER,
    isWebsiteSeller: true,
  };
}
