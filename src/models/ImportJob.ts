import { Schema, models, model } from "mongoose";

const ImportJobSchema = new Schema(
  {
    fileName: String,
    pdf: { url: String, publicId: String },
    status: { type: String, enum: ["processing", "review", "failed", "published", "completed"], default: "processing" },
    productCount: { type: Number, default: 0 },
    updatedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    error: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const ImportJob = models.ImportJob || model("ImportJob", ImportJobSchema);
