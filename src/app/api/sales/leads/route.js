import SalesLead from "@/models/SalesLead";
import { getJwtSecret } from "@/lib/env";
import SalesEmployee from "@/models/SalesEmployee";
import connectdb from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { employeeLeadMongoQuery } from "@/lib/salesLeadOwnership";
import {
  getWebsiteSellerUnassigned,
  sellerPaymentOf,
  toAllLeadsSellerRow,
} from "@/lib/websiteSellerLeads";

async function verifyToken(req) {
  try {
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return null;
    const decoded = jwt.verify(
      token,
      getJwtSecret()
    );
    return decoded;
  } catch {
    return null;
  }
}

// GET - Get leads (with filters)
export async function GET(req) {
  try {
    await connectdb();

    const user = await verifyToken(req);
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const assignedTo = searchParams.get("assignedTo");
    const employeeId = searchParams.get("employeeId");
    const search = (searchParams.get("search") || searchParams.get("searchTerm") || "").trim();
    const paymentStatus = searchParams.get("paymentStatus") || "";
    const gst = (searchParams.get("gst") || "").trim();

    let query = {};

    // Sales Admin can see all leads
    if (user.role === "sales-admin") {
      if (status) query.status = status;
      if (assignedTo) query.assignedTo = assignedTo;
    } else {
      Object.assign(query, employeeLeadMongoQuery(user.id));
      if (status) query.status = status;
    }

    if (employeeId) {
      Object.assign(query, employeeLeadMongoQuery(employeeId));
    }

    if (search) {
      const regex = new RegExp(search, "i");
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { clientName: regex },
          { companyName: regex },
          { mobile: regex },
          { email: regex },
          { product: regex },
        ],
      });
    }

    if (paymentStatus && ["pending", "paid", "partial", "not_applicable"].includes(paymentStatus)) {
      query.paymentStatus = paymentStatus;
    } else if (paymentStatus === "unpaid") {
      query.paymentStatus = { $in: ["pending", "partial"] };
    }

    if (gst) {
      query.$and = query.$and || [];
      query.$and.push({ gst: new RegExp(gst, "i") });
    }

    const leads = await SalesLead.find(query)
      .populate("assignedTo", "fullname email")
      .populate("createdBy", "fullname email")
      .populate("assignedBy", "fullname email")
      .sort({ createdAt: -1 })
      .lean();

    let allLeads = leads;
    if (user.role === "sales-admin") {
      const skipAssignedFilter =
        assignedTo && assignedTo !== "unassigned" && assignedTo !== "null";
      const skipStatusFilter = status && status !== "new";
      if (!skipAssignedFilter && !skipStatusFilter) {
        const sellerStats = await getWebsiteSellerUnassigned({ includeList: true });
        let extras = (sellerStats.leads || []).map(toAllLeadsSellerRow);
        if (paymentStatus === "paid") {
          extras = extras.filter((lead) => sellerPaymentOf(lead) === "paid");
        } else {
          extras = extras.filter((lead) => sellerPaymentOf(lead) !== "paid");
        }
        if (search) {
          const q = search.toLowerCase();
          extras = extras.filter(
            (lead) =>
              String(lead.clientName || "").toLowerCase().includes(q) ||
              String(lead.companyName || "").toLowerCase().includes(q) ||
              String(lead.mobile || "").includes(search) ||
              String(lead.email || "").toLowerCase().includes(q) ||
              String(lead.product || "").toLowerCase().includes(q)
          );
        }
        if (gst) extras = [];
        allLeads = [...leads, ...extras].sort((a, b) => {
          const ta = new Date(a.createdAt || 0).getTime();
          const tb = new Date(b.createdAt || 0).getTime();
          return tb - ta;
        });
      }
    }

    return NextResponse.json({ success: true, leads: allLeads }, { status: 200 });
  } catch (error) {
    console.error("Get Leads Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// Normalize mobile for duplicate check (digits only)
function normalizeMobile(m) {
  if (!m || typeof m !== "string") return "";
  return m.replace(/\D/g, "").trim();
}

function escapeRegex(s) {
  return (s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// POST - Add new lead
export async function POST(req) {
  try {
    await connectdb();

    const user = await verifyToken(req);
    if (!user || user.role !== "sales-employee") {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { clientName, companyName, mobile, email, state, product, gst: gstIn } =
      await req.json();

    if (!clientName || !mobile || !product) {
      return NextResponse.json(
        { success: false, message: "Client name, mobile, and product required" },
        { status: 400 }
      );
    }

    const mobileNorm = normalizeMobile(mobile);
    const emailNorm = email && String(email).trim() ? String(email).trim().toLowerCase() : "";

    // Duplicate check: same mobile or same email already saved (reason message for portal)
    if (mobileNorm) {
      const existingMobiles = await SalesLead.find({}, { mobile: 1 }).lean();
      const hasSameMobile = existingMobiles.some((l) => normalizeMobile(l.mobile) === mobileNorm);
      if (hasSameMobile) {
        return NextResponse.json(
          { success: false, message: "This mobile number is already saved. A lead with the same number exists in the portal." },
          { status: 400 }
        );
      }
    }
    if (emailNorm) {
      const existingByEmail = await SalesLead.findOne({
        email: new RegExp(`^${escapeRegex(emailNorm)}$`, "i"),
      });
      if (existingByEmail) {
        return NextResponse.json(
          { success: false, message: "This email is already saved. A lead with the same email exists in the portal." },
          { status: 400 }
        );
      }
    }

    const lead = await SalesLead.create({
      clientName,
      companyName,
      mobile,
      email,
      state,
      product,
      gst: (gstIn != null && String(gstIn).trim()) ? String(gstIn).trim() : "",
      createdBy: user.id,
    });

    const populatedLead = await SalesLead.findById(lead._id)
      .populate("createdBy", "fullname email");

    return NextResponse.json(
      { success: true, lead: populatedLead },
      { status: 201 }
    );
  } catch (error) {
    console.error("Add Lead Error:", error);
    if (error?.code === 11000) {
      const key = error?.keyPattern ? Object.keys(error.keyPattern).join(", ") : "";
      const isSellerIndex = key.includes("sellerUserId");
      return NextResponse.json(
        {
          success: false,
          message: isSellerIndex
            ? "Lead save failed due to a server index. Please try Add Lead again."
            : "This mobile number is already saved. Admin All Leads me search karke dekhein.",
        },
        { status: 400 }
      );
    }
    if (error?.name === "ValidationError") {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
