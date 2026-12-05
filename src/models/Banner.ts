import { Schema, models, model } from "mongoose";

const BannerSchema = new Schema(
  {
    title: { type: String, required: true },
    subtitle: String,
    buttonText: { type: String, default: "Shop now" },
    link: { type: String, default: "/products" },
    image: { url: String, publicId: String },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Banner = models.Banner || model("Banner", BannerSchema);
