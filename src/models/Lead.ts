import { Schema, models, model } from "mongoose";

const LeadSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    topic: { type: String, trim: true, maxlength: 60 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ["new", "contacted", "closed"], default: "new", index: true },
  },
  { timestamps: true }
);

LeadSchema.index({ createdAt: -1 });

export const Lead = models.Lead || model("Lead", LeadSchema);
