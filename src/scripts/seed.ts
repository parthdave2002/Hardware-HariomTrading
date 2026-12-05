import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { Brand } from "../models/Brand";
import { Banner } from "../models/Banner";
import { Product } from "../models/Product";

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();

  if (!(await User.findOne({ email }))) {
    await User.create({ name: "Store Admin", email, phone: "9000000000", role: "admin", passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || "ChangeMe@123", 11) });
    console.log(`Admin created: ${email}`);
  } else console.log("Admin already exists");

  if (await Category.countDocuments()) return console.log("Catalog already has data, skipping sample data.") ?? mongoose.disconnect();

  const mk = async (name: string, parent?: any) => Category.create({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), parent: parent?._id ?? null, ancestors: parent ? [parent._id] : [] });
  const faucets = await mk("Faucets");
  const showers = await mk("Showers");
  const racks = await mk("Towel Rails & Racks");
  await mk("Basin Mixers", faucets); await mk("Bib Cocks", faucets); await mk("Overhead Showers", showers); await mk("Hand Showers", showers);
  const brand = await Brand.create({ name: "AquaForm", slug: "aquaform" });

  const mkp = (title: string, category: any, price: number, finishes: string[]) =>
    Product.create({
      title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), category: category._id, brand: brand._id, status: "published", featured: true,
      description: `${title} in solid brass with a long-lasting finish. Ceramic disc cartridge, 5 year warranty.`,
      specs: [{ key: "Material", value: "Brass" }, { key: "Warranty", value: "5 years" }], gstRate: 18, hsnCode: "8481",
      variants: finishes.map((f, i) => ({ sku: `${title.slice(0, 3).toUpperCase()}-${f.slice(0, 2).toUpperCase()}${i}`, finish: f, price: price + i * 400, mrp: Math.round(price * 1.3), stock: 20 })),
    });
  await mkp("Cascade Single Lever Basin Mixer", faucets, 3200, ["Chrome", "Matte Black", "Brushed Brass"]);
  await mkp("Rain 8 inch Overhead Shower", showers, 2400, ["Chrome", "Matte Black"]);
  await mkp("Linea 24 inch Towel Rail", racks, 1800, ["Chrome", "Matte Black", "Rose Gold"]);
  await Banner.create({ title: "Fittings that finish the bathroom properly", subtitle: "Faucets, showers and rails in chrome, matte black and brass.", link: "/products", sortOrder: 0 });
  console.log("Sample catalog created. Replace banner image from Admin > Hero banners.");
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
