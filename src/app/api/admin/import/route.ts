import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { ImportJob } from "@/models/ImportJob";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Brand } from "@/models/Brand";
import { destroyAsset } from "@/lib/cloudinary";
import { ExtractedProductSchema } from "@/lib/pdf-import";
import { uniqueSlug } from "@/lib/utils";

const ImportRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  products: z.array(ExtractedProductSchema).min(1),
  productImages: z.record(z.string().regex(/^(0|[1-9]\d*)$/), z.object({
    url: z.string().url().refine((value) => new URL(value).hostname === "res.cloudinary.com"),
    publicId: z.string().regex(/^hardware-store\/products\/[A-Za-z0-9._/-]+$/),
  })).default({}),
  variantImages: z.record(
    z.string().regex(/^(0|[1-9]\d*)$/),
    z.record(z.string().regex(/^(0|[1-9]\d*)$/), z.object({
      url: z.string().url().refine((value) => new URL(value).hostname === "res.cloudinary.com"),
      publicId: z.string().regex(/^hardware-store\/products\/[A-Za-z0-9._/-]+$/),
    }))
  ).default({}),
});

type ProductImage = { url: string; publicId: string };
type ExistingImportProduct = {
  _id: string;
  title: string;
  images: ProductImage[];
  category?: unknown;
  brand?: unknown;
  variants: {
    sku: string;
    finish?: string;
    size?: string;
    price: number;
    mrp?: number;
    stock: number;
    image?: ProductImage;
  }[];
};

function normalizeKey(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

function canonicalCategory(value: string) {
  const name = normalizeKey(value);
  if (/\btowel rod/.test(name)) return "Towel Rods";
  if (/\btowel|folding rack/.test(name)) return "Towel Rails & Racks";
  if (/\bnapkin ring/.test(name)) return "Napkin Rings";
  if (/\brobe hook|\bhooks?\b|\bkhuti\b/.test(name)) return "Robe Hooks";
  if (/\bsoap dish/.test(name)) return "Soap Dishes";
  if (/\bsoap dispenser|\bliquid soap/.test(name)) return "Soap Dispensers";
  if (/\btumbler holder/.test(name)) return "Tumbler Holders";
  if (/\bpaper holder/.test(name)) return "Paper Holders";
  if (/\bcombo holder|\bbathroom sets?\b/.test(name)) return "Bathroom Sets";
  if (/\bgrab bars?\b/.test(name)) return "Bathroom Safety";
  if (/\b(?:shelf|shelves)\b/.test(name)) return "Bathroom Shelves";
  if (/\bcabinets?\b/.test(name)) return "Bathroom Cabinets";
  if (/\bbathroom accessories|\baccessories\b/.test(name)) return "Bathroom Accessories";
  return value.trim();
}

function exactMatch(value: string) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped}$`, "i");
}

export async function POST(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;

  const input = ImportRequestSchema.safeParse(await req.json());
  if (!input.success) {
    return NextResponse.json({ error: "The extracted products or product images were invalid." }, { status: 400 });
  }

  await connectDB();
  const job = await ImportJob.create({ fileName: input.data.fileName, createdBy: g.session.id });

  try {
    const products = input.data.products;
    const titles = Array.from(new Set(products.map((product) => product.title.trim()).filter(Boolean)));
    const skus = Array.from(new Set(products.flatMap((product) => product.variants.map((variant) => variant.sku.trim()).filter(Boolean))));
    const duplicateConditions: (
      | { title: { $in: RegExp[] } }
      | { "variants.sku": { $in: RegExp[] } }
    )[] = [];
    if (titles.length) duplicateConditions.push({ title: { $in: titles.map(exactMatch) } });
    if (skus.length) duplicateConditions.push({ "variants.sku": { $in: skus.map(exactMatch) } });
    const existing: ExistingImportProduct[] = duplicateConditions.length
      ? await Product.find({ $or: duplicateConditions }).select("title images category brand variants").lean<ExistingImportProduct[]>()
      : [];
    const existingTitles = new Map(existing.map((product) => [normalizeKey(product.title), product]));
    const existingSkus = new Map<string, ExistingImportProduct>();
    for (const product of existing) {
      for (const variant of product.variants) {
        const key = normalizeKey(variant.sku);
        if (key) existingSkus.set(key, product);
      }
    }
    const accepted: { product: (typeof products)[number]; index: number }[] = [];
    const mergeTargets: { product: (typeof products)[number]; index: number; existing: ExistingImportProduct }[] = [];
    const skippedIndexes: number[] = [];
    const acceptedTitles = new Set<string>();
    const acceptedSkus = new Set<string>();

    products.forEach((product, index) => {
      const titleKey = normalizeKey(product.title);
      const skuKeys = product.variants.map((variant) => normalizeKey(variant.sku)).filter(Boolean);
      const matches = new Set([
        ...skuKeys.map((sku) => existingSkus.get(sku)).filter((match): match is ExistingImportProduct => !!match),
        existingTitles.get(titleKey),
      ].filter((match): match is ExistingImportProduct => !!match));
      if (matches.size > 1) {
        skippedIndexes.push(index);
        return;
      }
      const existingProduct = [...matches][0];
      if (existingProduct) {
        mergeTargets.push({ product, index, existing: existingProduct });
        return;
      }
      if (acceptedTitles.has(titleKey) || skuKeys.some((sku) => acceptedSkus.has(sku))) {
        skippedIndexes.push(index);
        return;
      }

      accepted.push({ product, index });
      acceptedTitles.add(titleKey);
      skuKeys.forEach((sku) => acceptedSkus.add(sku));
    });

    const [cats, brands] = await Promise.all([Category.find().lean(), Brand.find().lean()]);
    const categoryByName = new Map(cats.map((category) => [normalizeKey(category.name), category._id]));
    const categoryNames = new Set(products.map((product) => product.category ? canonicalCategory(product.category) : ""));
    for (const name of categoryNames) {
      if (!name || categoryByName.has(normalizeKey(name))) continue;
      const category = await Category.create({ name, slug: uniqueSlug(name) });
      categoryByName.set(normalizeKey(name), category._id);
    }
    const find = (list: { _id: unknown; name: string }[], n?: string | null) =>
      n ? list.find((x) => x.name.toLowerCase() === n.toLowerCase())?._id : undefined;
    const findCategory = (name?: string | null) => name ? categoryByName.get(normalizeKey(canonicalCategory(name))) : undefined;
    const usedImageIds = new Set<string>();
    const updatedProductIds = new Set<string>();

    for (const { product, index, existing: target } of mergeTargets) {
      const productImage = input.data.productImages[String(index)];
      const variantImages = input.data.variantImages[String(index)] ?? {};
      const baseImage = productImage ?? Object.values(variantImages)[0];
      const setFields: Record<string, unknown> = {};
      const newVariants: ExistingImportProduct["variants"] = [];
      let variantsChanged = false;

      if (!target.images?.length && baseImage) {
        setFields.images = [baseImage];
        usedImageIds.add(baseImage.publicId);
        target.images = [baseImage];
      }
      if (!target.category) {
        const category = findCategory(product.category);
        if (category) setFields.category = category;
      }
      if (!target.brand) {
        const brand = find(brands as never, product.brand);
        if (brand) setFields.brand = brand;
      }

      for (let variantIndex = 0; variantIndex < product.variants.length; variantIndex++) {
        const variant = product.variants[variantIndex];
        const image = variantImages[String(variantIndex)];
        const existingIndex = target.variants.findIndex(
          (existingVariant) => normalizeKey(existingVariant.sku) === normalizeKey(variant.sku)
        );
        if (existingIndex < 0) {
          newVariants.push({
            sku: variant.sku,
            finish: variant.finish ?? undefined,
            size: variant.size ?? undefined,
            price: variant.price,
            mrp: variant.mrp ?? undefined,
            stock: variant.stock,
            ...(image ? { image } : {}),
          });
          if (image) usedImageIds.add(image.publicId);
          continue;
        }

        const existingVariant = target.variants[existingIndex];
        if (image && !existingVariant.image?.url) {
          existingVariant.image = image;
          usedImageIds.add(image.publicId);
          variantsChanged = true;
        }
        if (!existingVariant.finish && variant.finish) {
          existingVariant.finish = variant.finish;
          variantsChanged = true;
        }
        if (!existingVariant.size && variant.size) {
          existingVariant.size = variant.size;
          variantsChanged = true;
        }
        if (existingVariant.price <= 0 && variant.price > 0) {
          existingVariant.price = variant.price;
          variantsChanged = true;
        }
        if (!existingVariant.mrp && variant.mrp) {
          existingVariant.mrp = variant.mrp;
          variantsChanged = true;
        }
      }

      if (newVariants.length) {
        target.variants.push(...newVariants);
        variantsChanged = true;
        for (const variant of newVariants) {
          const sku = normalizeKey(variant.sku);
          if (sku) existingSkus.set(sku, target);
        }
      }
      if (variantsChanged) setFields.variants = target.variants;

      if (Object.keys(setFields).length) {
        await Product.updateOne({ _id: target._id }, { $set: setFields });
        updatedProductIds.add(String(target._id));
      } else {
        skippedIndexes.push(index);
      }
    }
    const updatedCount = updatedProductIds.size;

    const docs = accepted.map(({ product: e, index }) => {
      const productImage = input.data.productImages[String(index)];
      const variantImages = input.data.variantImages[String(index)] ?? {};
      const baseImage = productImage ?? Object.values(variantImages)[0];
      if (baseImage) usedImageIds.add(baseImage.publicId);
      return {
        title: e.title,
        slug: uniqueSlug(e.title),
        description: e.description,
        category: findCategory(e.category),
        brand: find(brands as never, e.brand),
        specs: e.specs,
        variants: e.variants.length ? e.variants.map((variant, variantIndex) => {
          const image = variantImages[String(variantIndex)];
          if (image) usedImageIds.add(image.publicId);
          return {
            sku: variant.sku,
            finish: variant.finish ?? undefined,
            size: variant.size ?? undefined,
            price: variant.price,
            mrp: variant.mrp ?? undefined,
            stock: variant.stock,
            ...(image ? { image } : {}),
          };
        }) : [{ sku: `IMP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, price: 0, stock: 0 }],
        gstRate: e.gstRate ?? 18,
        hsnCode: e.hsnCode ?? undefined,
        images: baseImage ? [baseImage] : [],
        status: "draft",
        source: "import",
        importJob: job._id,
        importMeta: { suggestedCategory: e.category, suggestedBrand: e.brand, page: e.page },
      };
    });

    if (docs.length) await Product.insertMany(docs);
    job.status = docs.length ? "review" : "completed";
    job.productCount = docs.length;
    job.skippedCount = skippedIndexes.length;
    job.set("updatedCount", updatedCount);
    await job.save();

    const staleImages = products.flatMap((_, index) => [
      input.data.productImages[String(index)],
      ...Object.values(input.data.variantImages[String(index)] ?? {}),
    ]).filter((image): image is NonNullable<typeof image> => !!image && !usedImageIds.has(image.publicId));
    const cleanupResults = await Promise.allSettled(staleImages.map((image) => destroyAsset(image.publicId)));
    const failedCleanupCount = cleanupResults.filter((result) =>
      result.status === "rejected" || (result.status === "fulfilled" && result.value.result !== "ok" && result.value.result !== "not found")
    ).length;

    return NextResponse.json({
      id: String(job._id),
      count: docs.length,
      updated: updatedCount,
      skipped: skippedIndexes.length,
      ...(failedCleanupCount ? { cleanupWarning: `${failedCleanupCount} unused duplicate product image(s) could not be removed from Cloudinary.` } : {}),
    });
  } catch (e) {
    job.status = "failed";
    job.error = (e as Error).message;
    await job.save();
    return NextResponse.json({ error: job.error }, { status: 500 });
  }
}
