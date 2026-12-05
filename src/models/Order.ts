import { Schema, models, model } from "mongoose";

const ItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    // Snapshot: later product edits never change old orders / invoices
    title: String,
    image: String,
    sku: String,
    variantLabel: String,
    hsnCode: String,
    gstRate: Number,
    price: Number, // unit price, GST-inclusive
    qty: Number,
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderNo: { type: String, unique: true },
    invoiceNo: String,
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    items: [ItemSchema],
    address: { name: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String, gstin: String },
    payment: {
      method: { type: String, enum: ["cod", "online"], default: "cod" },
      status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
      transactionId: String,
    },
    status: {
      type: String,
      enum: ["placed", "confirmed", "shipped", "delivered", "cancelled"],
      default: "placed",
      index: true,
    },
    totals: { subtotal: Number, tax: Number, shipping: Number, total: Number },
    notes: String,
  },
  { timestamps: true }
);

export const Order = models.Order || model("Order", OrderSchema);
