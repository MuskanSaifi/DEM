import "dotenv/config";
import connectdb from "../src/lib/dbConnect.js";
import mongoose from "mongoose";

try {
  await connectdb();
  const col = mongoose.connection.collection("salesleads");
  const count = await col.countDocuments({ source: "meta_sheet" });
  const sample = await col
    .find({ source: "meta_sheet" })
    .project({ clientName: 1, mobile: 1, product: 1, sheetTab: 1, createdAt: 1 })
    .limit(15)
    .toArray();
  console.log("meta_sheet count:", count);
  console.log("sample:", JSON.stringify(sample, null, 2));
  const result = await col.deleteMany({ source: "meta_sheet" });
  console.log("deleted:", result.deletedCount);
  process.exit(0);
} catch (err) {
  console.error(err);
  process.exit(1);
}
