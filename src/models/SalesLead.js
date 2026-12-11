// src/models/SalesLead.js
import mongoose from "mongoose";

const salesLeadSchema = new mongoose.Schema(
  {
    clientName: {
      type: String,
      required: true,
    },
    companyName: {
      type: String,
    },
    mobile: {
      type: String,
      required: true,
      set: (v) => v.replace(/\s+/g, "")
    },
    email: {
      type: String,
    },
    state: {
      type: String,
    },
    gst: {
      type: String,
      default: "",
    },
    product: {
      type: String,
      required: true, 
    },
    status: {
      type: String,
      enum: [
        "new",
        "contacted",
        "qualified",
        "converted",
        "lost",
        "followup",
        "proposal",
        "not_interested",
        "ringing",
        "hotfollowup",
        "callback",
      ],
      default: "new",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "partial", "not_applicable"],
      default: "pending",
    },
    paidMarkedAt: {
      type: Date,
      default: null,
    },
    paidMarkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesEmployee",
      default: null,
    },
    callReminderAt: {
      type: Date,
      default: null,
    },
    callReminderNotified: {
      type: Boolean,
      default: false,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesEmployee",
      default: null,
    },
    assignedAt: { type: Date, default: null },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesAdmin",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesEmployee",
      required: true,
    },
    source: {
      type: String,
      enum: ["manual", "bulk_import", "meta_sheet", "website_seller"],
      default: "manual",
    },
    sellerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    platform: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    sheetRemarks: {
      type: String,
      default: "",
    },
    sheetFeedback: {
      type: String,
      default: "",
    },
    sheetTab: {
      type: String,
      default: "",
    },
    metaSheetRowKey: {
      type: String,
    },
    sheetDate: {
      type: Date,
      default: null,
    },
    importBatchId: {
      type: String,
      default: null,
    },
    importedAt: {
      type: Date,
      default: null,
    },
    remarks: [
      {
        remark: String,
        remarkType: {
          type: String,
          enum: ["general", "call", "email", "meeting", "followup", "other"],
          default: "general",
        },
        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          refPath: "remarks.addedByType",
        },
        addedByType: {
          type: String,
          enum: ["SalesEmployee", "SalesAdmin"],
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
        editedAt: {
          type: Date,
          default: null,
        },
      },
    ],
  },
  { timestamps: true }
);

// Indexes for better query performance
salesLeadSchema.index({ assignedTo: 1, status: 1 });
salesLeadSchema.index({ assignedTo: 1, assignedAt: 1 });
salesLeadSchema.index({ createdBy: 1 });
salesLeadSchema.index({ status: 1 });
salesLeadSchema.index({ paymentStatus: 1 });
salesLeadSchema.index({ paidMarkedBy: 1, paidMarkedAt: 1 });
salesLeadSchema.index({ callReminderAt: 1, callReminderNotified: 1 });
salesLeadSchema.index({
  gst: 1,
  mobile: 1,
  companyName: 1,
  email: 1,
});
salesLeadSchema.index({ source: 1, importedAt: -1 });
salesLeadSchema.index({ importBatchId: 1 });
salesLeadSchema.index(
  { metaSheetRowKey: 1 },
  {
    unique: true,
    name: "metaSheetRowKey_partial_unique",
    partialFilterExpression: { metaSheetRowKey: { $type: "string", $gt: "" } },
  }
);
salesLeadSchema.index(
  { sellerUserId: 1 },
  {
    unique: true,
    name: "sellerUserId_partial_unique",
    partialFilterExpression: { sellerUserId: { $type: "objectId" } },
  }
);

// Avoid using cached model with stale schema (e.g. after adding new enum values)
if (mongoose.models.SalesLead) delete mongoose.models.SalesLead;
export default mongoose.model("SalesLead", salesLeadSchema);
