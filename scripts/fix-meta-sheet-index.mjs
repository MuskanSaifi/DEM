import "dotenv/config";
import connectdb from "../src/lib/dbConnect.js";
import mongoose from "mongoose";

const colName = "salesleads";

try {
  await connectdb();
  const col = mongoose.connection.collection(colName);
  const indexes = await col.indexes();
  console.log(
    "indexes:",
    indexes.map((i) => i.name)
  );

  const unset = await col.updateMany(
    {
      $or: [
        { metaSheetRowKey: null },
        { metaSheetRowKey: "" },
      ],
    },
    { $unset: { metaSheetRowKey: "" } }
  );
  console.log("unset null/empty metaSheetRowKey:", unset.modifiedCount);

  for (const idx of indexes) {
    if (idx.name === "metaSheetRowKey_1") {
      await col.dropIndex("metaSheetRowKey_1");
      console.log("dropped metaSheetRowKey_1");
    }
  }

  await col.createIndex(
    { metaSheetRowKey: 1 },
    {
      unique: true,
      name: "metaSheetRowKey_partial_unique",
      partialFilterExpression: { metaSheetRowKey: { $type: "string", $gt: "" } },
    }
  );
  console.log("created metaSheetRowKey_partial_unique");
  process.exit(0);
} catch (err) {
  console.error(err);
  process.exit(1);
}
