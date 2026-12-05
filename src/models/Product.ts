import { Schema, models, model } from "mongoose";

const VariantSchema = new Schema(
  {
    sku: { type: String, required: true },
    finish: String, // Chrome, Matte Black, Brass...
    size: String,
    price: { type: Number, required: true, min: 0 }, // GST-inclusive selling price
    mrp: { type: Number, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    image: { url: String, publicId: String },
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    category: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    subcategory: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    brand: { type: Schema.Types.ObjectId, ref: "Brand", index: true },
    images: [{ url: String, publicId: String }],
    specs: [{ key: String, value: String, _id: false }],
    variants: { type: [VariantSchema], validate: (v: unknown[]) => v.length > 0 },
    gstRate: { type: Number, default: 18 },
    hsnCode: String,
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    source: { type: String, enum: ["manual", "import"], default: "manual" },
    importJob: { type: Schema.Types.ObjectId, ref: "ImportJob", index: true },
    importMeta: { type: Schema.Types.Mixed }, // suggested category, source page etc.
  },
  { timestamps: true }
);

ProductSchema.index({ title: "text", description: "text" });

export const Product = models.Product || model("Product", ProductSchema);
