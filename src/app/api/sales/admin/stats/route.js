import SalesLead from "@/models/SalesLead";
import { getJwtSecret } from "@/lib/env";
import SalesEmployee from "@/models/SalesEmployee";
import connectdb from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { getWebsiteSellerUnassigned } from "@/lib/websiteSellerLeads";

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

export async function GET(req) {
  try {
    await connectdb();

    const admin = await verifyAdmin(req);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const [
      totalLeads,
      newLeads,
      contactedLeads,
      qualifiedLeads,
      convertedLeads,
      followupLeads,
      proposalLeads,
      notInterestedLeads,
      ringingLeads,
      hotfollowupLeads,
      callbackLeads,
      unassignedLeads,
      paidLeads,
      totalEmployees,
      sellerStats,
      employeeStats,
    ] = await Promise.all([
      SalesLead.countDocuments(),
      SalesLead.countDocuments({ status: "new" }),
      SalesLead.countDocuments({ status: "contacted" }),
      SalesLead.countDocuments({ status: "qualified" }),
      SalesLead.countDocuments({ status: "converted" }),
      SalesLead.countDocuments({ status: "followup" }),
      SalesLead.countDocuments({ status: "proposal" }),
      SalesLead.countDocuments({ status: "not_interested" }),
      SalesLead.countDocuments({ status: "ringing" }),
      SalesLead.countDocuments({ status: "hotfollowup" }),
      SalesLead.countDocuments({ status: "callback" }),
      SalesLead.countDocuments({
        $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
      }),
      SalesLead.countDocuments({ paymentStatus: "paid" }),
      SalesEmployee.countDocuments({ isActive: true }),
      getWebsiteSellerUnassigned({ includeList: false }),
      SalesLead.aggregate([
        {
          $group: {
            _id: "$assignedTo",
            totalLeads: { $sum: 1 },
            converted: {
              $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: "salesemployees",
            localField: "_id",
            foreignField: "_id",
            as: "employee",
          },
        },
        { $unwind: { path: "$employee", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            employeeName: "$employee.fullname",
            employeeEmail: "$employee.email",
            totalLeads: 1,
            converted: 1,
          },
        },
      ]),
    ]);

    const sellerUnpaid = sellerStats?.unpaid || sellerStats?.all || 0;

    return NextResponse.json(
      {
        success: true,
        stats: {
          totalLeads: totalLeads + sellerUnpaid,
          newLeads,
          contactedLeads,
          qualifiedLeads,
          convertedLeads,
          followupLeads,
          proposalLeads,
          notInterestedLeads,
          ringingLeads,
          hotfollowupLeads,
          callbackLeads,
          unassignedLeads: unassignedLeads + sellerUnpaid,
          paidLeads,
          totalEmployees,
          sellerUnpaidLeads: sellerUnpaid,
          employeeStats,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get Stats Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
