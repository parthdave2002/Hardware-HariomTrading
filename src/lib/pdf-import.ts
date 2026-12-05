import { z } from "zod";
import { PDFDocument } from "pdf-lib";
import { MAX_GEMINI_PDF_BYTES } from "@/lib/pdf-import-constants";

export { MAX_PDF_BYTES } from "@/lib/pdf-import-constants";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com";
const MAX_GEMINI_PAGES = 2;

const NormalizedImageCropSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.001).max(1),
  height: z.number().min(0.001).max(1),
}).refine((crop) => crop.x + crop.width <= 1 && crop.y + crop.height <= 1);
const ImageCropSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().positive(),
  height: z.number().positive(),
}).transform((crop) => {
  // Gemini may use a 1000-point page grid instead of normalized crop fractions.
  const normalize = (coordinate: number) => coordinate > 1 ? coordinate / 1000 : coordinate;
  const x = normalize(crop.x);
  const y = normalize(crop.y);
  return {
    x,
    y,
    width: Math.min(normalize(crop.width), 1 - x),
    height: Math.min(normalize(crop.height), 1 - y),
  };
}).pipe(NormalizedImageCropSchema);

export const ExtractedProductSchema = z.object({
  title: z.string(),
  description: z.string().nullish(),
  category: z.string().nullish(),
  brand: z.string().nullish(),
  hsnCode: z.string().nullish(),
  gstRate: z.number().nullish(),
  page: z.number().int().positive(),
  imageCrop: ImageCropSchema.nullish(),
  specs: z.array(z.object({ key: z.string(), value: z.string() })).default([]),
  variants: z
    .array(
      z.object({
        sku: z.string(),
        finish: z.string().nullish(),
        size: z.string().nullish(),
        price: z.number().default(0),
        mrp: z.number().nullish(),
        stock: z.number().default(0),
        imagePage: z.number().int().positive().nullish(),
        imageCrop: ImageCropSchema.nullish(),
      })
    )
    .default([]),
});
export type ExtractedProduct = z.infer<typeof ExtractedProductSchema>;

export type GeminiPdfPart = { pdf: Uint8Array; startPage: number; pageCount: number };

export async function splitPdfForGemini(pdf: Uint8Array): Promise<GeminiPdfPart[]> {
  const source = await PDFDocument.load(pdf);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("The uploaded PDF does not contain any pages.");

  const parts: GeminiPdfPart[] = [];
  async function addRange(startPage: number, endPage: number): Promise<void> {
    const part = await PDFDocument.create();
    const pages = await part.copyPages(
      source,
      Array.from({ length: endPage - startPage }, (_, index) => startPage + index)
    );
    pages.forEach((page) => part.addPage(page));

    const bytes = await part.save();
    if (bytes.byteLength <= MAX_GEMINI_PDF_BYTES && endPage - startPage <= MAX_GEMINI_PAGES) {
      parts.push({ pdf: bytes, startPage, pageCount: endPage - startPage });
      return;
    }

    if (endPage - startPage <= 1) {
      throw new Error(`PDF page ${startPage + 1} is too large to process as a single Gemini file.`);
    }
    const midpoint = startPage + Math.floor((endPage - startPage) / 2);
    await addRange(startPage, midpoint);
    await addRange(midpoint, endPage);
  }

  await addRange(0, pageCount);
  return parts;
}

export function mergeExtractedProducts(products: ExtractedProduct[]): ExtractedProduct[] {
  const merged = new Map<string, ExtractedProduct>();

  for (const product of products) {
    const key = product.title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, {
        ...product,
        specs: [...product.specs],
        variants: product.variants.map((variant) => ({ ...variant })),
      });
      continue;
    }

    existing.page = Math.min(existing.page, product.page);
    existing.description ??= product.description;
    existing.category ??= product.category;
    existing.brand ??= product.brand;
    existing.hsnCode ??= product.hsnCode;
    existing.gstRate ??= product.gstRate;
    existing.imageCrop ??= product.imageCrop;

    const specs = new Set(existing.specs.map((spec) => `${spec.key.trim().toLowerCase()}\0${spec.value.trim().toLowerCase()}`));
    for (const spec of product.specs) {
      const specKey = `${spec.key.trim().toLowerCase()}\0${spec.value.trim().toLowerCase()}`;
      if (!specs.has(specKey)) {
        existing.specs.push(spec);
        specs.add(specKey);
      }
    }

    const variants = new Map(existing.variants.map((variant, index) => [
      [variant.sku.trim().toLowerCase(), variant.finish?.trim().toLowerCase() || "", variant.size?.trim().toLowerCase() || ""].join("\0"),
      index,
    ]));
    for (const variant of product.variants) {
      const skuKey = variant.sku.trim().toLowerCase();
      const variantKey = [skuKey, variant.finish?.trim().toLowerCase() || "", variant.size?.trim().toLowerCase() || ""].join("\0");
      const existingIndex = skuKey ? variants.get(variantKey) : undefined;
      if (existingIndex === undefined) {
        existing.variants.push({ ...variant });
        if (skuKey) variants.set(variantKey, existing.variants.length - 1);
        continue;
      }

      const existingVariant = existing.variants[existingIndex];
      existingVariant.finish ??= variant.finish;
      existingVariant.size ??= variant.size;
      existingVariant.price ||= variant.price;
      existingVariant.mrp ??= variant.mrp;
      existingVariant.imageCrop ??= variant.imageCrop;
      existingVariant.imagePage ??= variant.imagePage;
    }
  }

  const mergedProducts = [...merged.values()];
  const removed = new Set<number>();
  const titleWords = (title: string) => new Set(
    title.normalize("NFKC").toLowerCase()
      .replace(/\b(?:jinangi|hardware|products?|collection|bathroom|black|white|chrome|c\.?p\.?|stainless|steel)\b/g, " ")
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 1)
  );
  const allWords = mergedProducts.map((product) => titleWords(product.title));

  for (let sourceIndex = 0; sourceIndex < mergedProducts.length; sourceIndex++) {
    if (removed.has(sourceIndex)) continue;
    const source = mergedProducts[sourceIndex];
    for (let targetIndex = 0; targetIndex < sourceIndex; targetIndex++) {
      if (removed.has(targetIndex)) continue;
      const target = mergedProducts[targetIndex];
      const sameFinishSku = source.variants.some((sourceVariant) =>
        sourceVariant.sku && sourceVariant.finish && target.variants.some((targetVariant) =>
          targetVariant.sku.trim().toLowerCase() === sourceVariant.sku.trim().toLowerCase() &&
          targetVariant.finish && targetVariant.finish.trim().toLowerCase() !== sourceVariant.finish?.trim().toLowerCase()
        )
      );
      if (!sameFinishSku || ![...allWords[sourceIndex]].some((word) => allWords[targetIndex].has(word))) continue;

      const variantKeys = new Set(target.variants.map((variant) => [
        variant.sku.trim().toLowerCase(),
        variant.finish?.trim().toLowerCase() || "",
        variant.size?.trim().toLowerCase() || "",
      ].join("\0")));
      for (const variant of source.variants) {
        const key = [
          variant.sku.trim().toLowerCase(),
          variant.finish?.trim().toLowerCase() || "",
          variant.size?.trim().toLowerCase() || "",
        ].join("\0");
        if (!variantKeys.has(key)) {
          target.variants.push(variant);
          variantKeys.add(key);
        }
      }
      target.description ??= source.description;
      target.category ??= source.category;
      target.brand ??= source.brand;
      target.hsnCode ??= source.hsnCode;
      target.gstRate ??= source.gstRate;
      target.imageCrop ??= source.imageCrop;
      removed.add(sourceIndex);
      break;
    }
  }

  const remainingProducts = mergedProducts.filter((_, index) => !removed.has(index));
  const productsBySku = new Map<string, number[]>();
  remainingProducts.forEach((product, productIndex) => {
    for (const variant of product.variants) {
      const key = variant.sku.trim().toLowerCase();
      if (!key) continue;
      const indexes = productsBySku.get(key) ?? [];
      indexes.push(productIndex);
      productsBySku.set(key, indexes);
    }
  });

  for (const [sku, indexes] of productsBySku) {
    if (new Set(indexes).size < 2) continue;
    for (const productIndex of new Set(indexes)) {
      const product = remainingProducts[productIndex];
      const suffix = product.title.toLowerCase()
        .replace(/\b(?:jinangi|collection)\b/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      for (const variant of product.variants) {
        if (variant.sku.trim().toLowerCase() === sku) variant.sku = `${variant.sku}-${suffix}`;
      }
    }
  }

  return remainingProducts.map((product) => {
    const skuGroups = new Map<string, number[]>();
    product.variants.forEach((variant, index) => {
      const key = variant.sku.trim().toLowerCase();
      if (!key) return;
      const indexes = skuGroups.get(key) ?? [];
      indexes.push(index);
      skuGroups.set(key, indexes);
    });

    for (const indexes of skuGroups.values()) {
      if (indexes.length < 2) continue;
      const duplicateVariants = indexes.map((index) => product.variants[index]);
      const hasDifferentSizes = new Set(duplicateVariants.map((variant) => variant.size?.trim().toLowerCase()).filter(Boolean)).size > 1;
      const hasDifferentFinishes = new Set(duplicateVariants.map((variant) => variant.finish?.trim().toLowerCase()).filter(Boolean)).size > 1;
      for (const index of indexes) {
        const variant = product.variants[index];
        const suffixParts = [
          ...(hasDifferentFinishes && variant.finish ? [variant.finish] : []),
          ...(hasDifferentSizes && variant.size ? [variant.size] : []),
        ];
        const suffix = suffixParts.join("-").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
        variant.sku = `${variant.sku}-${suffix || index + 1}`;
      }
    }

    return product;
  });
}

export async function splitPdfForGeminiInHalf(pdf: Uint8Array): Promise<GeminiPdfPart[]> {
  const source = await PDFDocument.load(pdf);
  const pageCount = source.getPageCount();
  if (pageCount <= 1) return [];

  const midpoint = Math.floor(pageCount / 2);
  const parts: GeminiPdfPart[] = [];
  for (const [startPage, endPage] of [[0, midpoint], [midpoint, pageCount]]) {
    const part = await PDFDocument.create();
    const pages = await part.copyPages(
      source,
      Array.from({ length: endPage - startPage }, (_, index) => startPage + index)
    );
    pages.forEach((page) => part.addPage(page));
    parts.push({ pdf: await part.save(), startPage, pageCount: endPage - startPage });
  }
  return parts;
}

const ExtractedProductsSchema = z.array(ExtractedProductSchema);
const MAX_GENERATE_ATTEMPTS = 5;
const RETRYABLE_GENERATE_STATUSES = new Set([429, 500, 502, 503, 504]);

export class GeminiResponseFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiResponseFormatError";
  }
}

function retryDelayMs(response: Response, attempt: number) {
  const retryAfter = response.headers.get("retry-after");
  let serverDelay = 0;
  if (retryAfter) {
    const seconds = Number(retryAfter);
    serverDelay = Number.isFinite(seconds)
      ? seconds * 1000
      : Math.max(0, Date.parse(retryAfter) - Date.now());
  }
  const backoff = Math.min(8000, 1000 * 2 ** attempt);
  return Math.min(20_000, Math.max(backoff, serverDelay)) + Math.floor(Math.random() * 250);
}

async function waitBeforeRetry(response: Response, attempt: number) {
  await response.body?.cancel();
  await new Promise((resolve) => setTimeout(resolve, retryDelayMs(response, attempt)));
}

async function generateContentWithRetries(url: string, request: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < MAX_GENERATE_ATTEMPTS; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, request);
    } catch (error) {
      if (attempt === MAX_GENERATE_ATTEMPTS - 1) {
        throw new Error(`Gemini product extraction request failed after ${MAX_GENERATE_ATTEMPTS} attempts: ${error instanceof Error ? error.message : "network error"}`);
      }
      await new Promise((resolve) => setTimeout(resolve, Math.min(8000, 1000 * 2 ** attempt)));
      continue;
    }

    if (response.ok || !RETRYABLE_GENERATE_STATUSES.has(response.status)) return response;
    if (attempt === MAX_GENERATE_ATTEMPTS - 1) return response;
    await waitBeforeRetry(response, attempt);
  }
  throw new Error("Gemini product extraction did not return a response.");
}

const PROMPT = `You are extracting a product catalogue for a bathroom and hardware e-commerce store from a brochure PDF.

Return ONLY a JSON array (no markdown fences, no commentary). Each element is one sellable product:
{
  "title": string,
  "description": string (1-3 sentences, only from the brochure),
  "category": string (e.g. "Faucets", "Shower Systems", "Towel Rails", "Door Handles"),
  "brand": string | null,
  "hsnCode": string | null,
  "gstRate": number | null,
  "page": number (1-based PDF page where the product appears),
  "imageCrop": {"x": number, "y": number, "width": number, "height": number} | null (normalized 0-1 bounds of only this product's photo on the page, with the origin at the top-left),
  "specs": [{"key": string, "value": string}] (material, dimensions, warranty, etc.),
  "variants": [{"sku": string, "finish": string | null, "size": string | null, "price": number, "mrp": number | null, "stock": 0, "imagePage": number | null, "imageCrop": {"x": number, "y": number, "width": number, "height": number} | null}]
}
Rules:
- A collection is a category, not one product. Return a separate product for every distinct model/article code shown, including multiple models on the same page. Never return only one product for an entire collection page.
- Include the collection name in the product title when present so similarly named products from different collections remain distinct.
- Use the printed model/article code as the SKU. Combine finishes or sizes as variants only when they clearly belong to the same model; do not merge different models.
- All imageCrop coordinates must be normalized fractions between 0 and 1 relative to the full page width and height (not pixels or page points). width and height must not extend past the page edge.
- When a finish-specific product photo exists, set that variant's imagePage and imageCrop to the page and tight normalized crop of that photo. Otherwise set both to null. Set product imageCrop to a representative photo of the model, or null if none exists.
- Prices are numbers without currency symbols; use 0 if no price is printed. Never invent data that is not in the document. Skip pages that are not products (cover, contact, terms). Crops must exclude nearby text and other products.`;

const GeminiFileSchema = z.object({
  name: z.string(),
  uri: z.string(),
  mimeType: z.string().optional(),
  state: z.string().optional(),
  error: z.object({ message: z.string() }).optional(),
});

async function geminiError(response: Response, action: string): Promise<never> {
  const body = await response.text();
  let message = body || response.statusText;
  try {
    const parsed = JSON.parse(body);
    message = parsed.error?.message || message;
  } catch {
    // Keep the response body when Gemini does not return JSON.
  }
  const retryHint = response.status === 503
    ? " Gemini is temporarily experiencing high demand. Wait about a minute, then try the import again."
    : "";
  throw new Error(`Gemini ${action} failed (HTTP ${response.status}): ${message}${retryHint}`);
}

function getApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY environment variable.");
  return apiKey;
}

export async function createGeminiUploadSession(fileName: string, size: number): Promise<string> {
  if (!Number.isSafeInteger(size) || size <= 0) throw new Error("Invalid PDF size.");
  if (size > MAX_GEMINI_PDF_BYTES) {
    throw new Error("The PDF part is too large for Gemini. Split it into smaller page ranges and try again.");
  }

  const response = await fetch(`${GEMINI_API_BASE}/upload/v1beta/files`, {
    method: "POST",
    headers: {
      "x-goog-api-key": getApiKey(),
      "X-Goog-Upload-Protocol": "resumable",
      "X-Goog-Upload-Command": "start",
      "X-Goog-Upload-Header-Content-Length": String(size),
      "X-Goog-Upload-Header-Content-Type": "application/pdf",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ file: { display_name: fileName } }),
  });
  if (!response.ok) return geminiError(response, "file upload initialization");

  const uploadUrl = response.headers.get("x-goog-upload-url");
  if (!uploadUrl) throw new Error("Gemini did not return a resumable upload URL.");
  const parsedUrl = new URL(uploadUrl);
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "generativelanguage.googleapis.com") {
    throw new Error("Gemini returned an invalid upload URL.");
  }
  return uploadUrl;
}

export async function uploadPdfToGemini(
  fileName: string,
  pdf: Uint8Array
): Promise<{ name: string; uri: string }> {
  if (pdf.byteLength === 0) throw new Error("The uploaded PDF is empty.");
  if (pdf.byteLength > MAX_GEMINI_PDF_BYTES) {
    throw new Error("The PDF part is too large for Gemini. Split it into smaller page ranges and try again.");
  }

  const uploadUrl = await createGeminiUploadSession(fileName, pdf.byteLength);
  const body = new ArrayBuffer(pdf.byteLength);
  new Uint8Array(body).set(pdf);
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/pdf",
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body,
  });
  if (!response.ok) return geminiError(response, "PDF upload");

  const result = z.object({ file: GeminiFileSchema }).parse(await response.json());
  return { name: result.file.name, uri: result.file.uri };
}

export async function deleteGeminiFile(name: string): Promise<void> {
  const apiKey = getApiKey();
  if (!/^files\/[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error("Invalid Gemini file name.");
  }

  const response = await fetch(
    `${GEMINI_API_BASE}/v1beta/${name}?key=${encodeURIComponent(apiKey)}`,
    { method: "DELETE" }
  );
  if (!response.ok) return geminiError(response, "temporary file cleanup");
}

function getGeminiFileName(fileUri: string) {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(fileUri);
  } catch {
    throw new Error("Invalid Gemini file URI.");
  }
  const prefix = "/v1beta/";
  const name = parsedUrl.pathname.startsWith(prefix) ? parsedUrl.pathname.slice(prefix.length) : "";
  if (
    parsedUrl.origin !== GEMINI_API_BASE ||
    parsedUrl.search ||
    parsedUrl.hash ||
    !/^files\/[A-Za-z0-9_-]+$/.test(name)
  ) {
    throw new Error("Invalid Gemini file URI.");
  }
  return name;
}

async function getGeminiFile(name: string, apiKey: string) {
  const response = await fetch(`${GEMINI_API_BASE}/v1beta/${name}?key=${encodeURIComponent(apiKey)}`);
  if (!response.ok) return geminiError(response, "file status check");
  return GeminiFileSchema.parse(await response.json());
}

function parseGeminiProducts(result: unknown): ExtractedProduct[] {
  const candidates = z.object({
    candidates: z.array(z.object({
      finishReason: z.string().optional(),
      content: z.object({
        parts: z.array(z.object({ text: z.string().optional() })).optional(),
      }).optional(),
    })).optional(),
  }).parse(result).candidates ?? [];
  const candidate = candidates[0];
  if (!candidate) throw new GeminiResponseFormatError("Gemini returned no product data.");
  if (candidate.finishReason === "MAX_TOKENS") {
    throw new GeminiResponseFormatError("Gemini reached its output limit while extracting this PDF section.");
  }
  const text = candidate.content?.parts?.map((part) => part.text || "").join("") || "";
  const json = text.slice(text.indexOf("["), text.lastIndexOf("]") + 1);
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new GeminiResponseFormatError("Gemini's response was not valid JSON.");
  }
  const parsed = ExtractedProductsSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".") || "product"}: ${issue.message}`)
      .join("; ");
    throw new GeminiResponseFormatError(`The extracted data did not match the expected format. ${details}`);
  }
  return parsed.data;
}

export async function extractProductsFromGeminiFile(fileUri: string): Promise<ExtractedProduct[]> {
  const apiKey = getApiKey();
  const fileName = getGeminiFileName(fileUri);
  let file = await getGeminiFile(fileName, apiKey);

  for (let attempt = 0; file.state === "PROCESSING" && attempt < 90; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    file = await getGeminiFile(file.name, apiKey);
  }
  if (file.state !== "ACTIVE") {
    throw new Error(file.error?.message || "Gemini could not process the uploaded PDF.");
  }

  const primaryModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.6-flash";
  const models = primaryModel === fallbackModel ? [primaryModel] : [primaryModel, fallbackModel];
  const request: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { file_data: { mime_type: file.mimeType || "application/pdf", file_uri: file.uri } },
            { text: PROMPT },
          ],
        }],
        generationConfig: { responseMimeType: "application/json", maxOutputTokens: 65_536 },
      }),
  };
  let usedModel = primaryModel;
  let formatError: GeminiResponseFormatError | undefined;
  for (let index = 0; index < models.length; index++) {
    usedModel = models[index];
    const url = `${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(usedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await generateContentWithRetries(url, request);
    if (!response.ok) {
      if (RETRYABLE_GENERATE_STATUSES.has(response.status) && index < models.length - 1) {
        await response.body?.cancel();
        continue;
      }
      const action = RETRYABLE_GENERATE_STATUSES.has(response.status)
        ? `product extraction with ${usedModel} after ${MAX_GENERATE_ATTEMPTS} attempts`
        : `product extraction with ${usedModel}`;
      return geminiError(response, action);
    }

    try {
      return parseGeminiProducts(await response.json());
    } catch (error) {
      if (!(error instanceof GeminiResponseFormatError)) throw error;
      formatError = error;
      if (index === models.length - 1) throw error;
    }
  }
  throw formatError || new Error("Gemini product extraction did not return a response.");
}
