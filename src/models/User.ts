import mongoose, { Schema, models, model } from "mongoose";

const AddressSchema = new Schema(
  { name: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String, gstin: String },
  { _id: true }
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin", "manager"], default: "customer", index: true },
    addresses: [AddressSchema],
  },
  { timestamps: true }
);

export const User = models.User || model("User", UserSchema);
