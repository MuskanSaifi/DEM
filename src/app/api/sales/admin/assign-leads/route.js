import SalesLead from "@/models/SalesLead";
import { getJwtSecret } from "@/lib/env";
import SalesEmployee from "@/models/SalesEmployee";
import connectdb from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { materializeWebsiteSellerLeads } from "@/lib/websiteSellerLeads";

async function verifyAdmin(req) {
  try {
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return null;
    const decoded = jwt.verify(
      token,
      getJwtSecret()
    );
    if (decoded.role !== "sales-admin") return null;
    return decoded;
  } catch {
    return null;
  }
}

// POST - Assign multiple leads to a sales employee
export async function POST(req) {
  try {
    await connectdb();

    const admin = await verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { leadIds, assignedTo, unassign } = await req.json();

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { success: false, message: "Lead IDs array required" },
        { status: 400 }
      );
    }

    const shouldUnassign =
      unassign === true ||
      assignedTo === null ||
      assignedTo === "" ||
      assignedTo === "unassigned";

    if (!shouldUnassign && !assignedTo) {
      return NextResponse.json(
        { success: false, message: "Assigned to employee ID required" },
        { status: 400 }
      );
    }

    let employee = null;
    if (!shouldUnassign) {
      employee = await SalesEmployee.findById(assignedTo);
      if (!employee) {
        return NextResponse.json(
          { success: false, message: "Employee not found" },
          { status: 404 }
        );
      }
    }

    // Convert string IDs to ObjectId (MongoDB handles this automatically, but we validate)
    const validLeadIds = leadIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validLeadIds.length === 0) {
      return NextResponse.json(
        { success: false, message: "Invalid lead IDs provided" },
        { status: 400 }
      );
    }

    if (!shouldUnassign && !mongoose.Types.ObjectId.isValid(assignedTo)) {
      return NextResponse.json(
        { success: false, message: "Invalid employee ID" },
        { status: 400 }
      );
    }

    const resolvedLeadIds = shouldUnassign
      ? validLeadIds
      : await materializeWebsiteSellerLeads(validLeadIds, admin.id);

    if (!resolvedLeadIds.length) {
      return NextResponse.json(
        { success: false, message: "No valid leads found to assign" },
        { status: 404 }
      );
    }

    const now = new Date();
    const result = await SalesLead.updateMany(
      { _id: { $in: resolvedLeadIds } },
      shouldUnassign
        ? {
            $set: {
              assignedTo: null,
              assignedAt: null,
              assignedBy: null,
            },
          }
        : {
            $set: {
              assignedTo,
              assignedAt: now,
              assignedBy: admin.id,
            },
          }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: shouldUnassign
            ? "No leads were unassigned. They may already be unassigned."
            : "No leads were updated. They may already be assigned to this employee.",
        },
        { status: 400 }
      );
    }

    // Fetch updated leads
    const leads = await SalesLead.find({ _id: { $in: resolvedLeadIds } })
      .populate("assignedTo", "fullname email")
      .populate("createdBy", "fullname email");

    return NextResponse.json(
      {
        success: true,
        message: shouldUnassign
          ? `${result.modifiedCount} of ${resolvedLeadIds.length} leads unassigned — New Data me wapas aa gayi`
          : `${result.modifiedCount} of ${resolvedLeadIds.length} leads assigned successfully`,
        leads,
        modifiedCount: result.modifiedCount,
        totalRequested: resolvedLeadIds.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Assign Leads Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
