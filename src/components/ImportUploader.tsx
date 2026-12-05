"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { uploadToCloudinary, type Asset } from "@/lib/upload-client";
import type { ExtractedProduct } from "@/lib/pdf-import";
import { MAX_PDF_BYTES, PDF_IMPORT_CHUNK_BYTES } from "@/lib/pdf-import-constants";

const MAX_PAGE_IMAGE_BYTES = 9_500_000;
const PRODUCT_IMAGE_SIZE = 1200;
const PRODUCT_IMAGE_BACKGROUND = "#f0efeb";

type Stage = "idle" | "uploading" | "reading" | "rendering" | "saving";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "PDF import failed.";
}

function sameCrop(
  first: NonNullable<ExtractedProduct["imageCrop"]>,
  second: NonNullable<ExtractedProduct["imageCrop"]>
) {
  return first.x === second.x && first.y === second.y && first.width === second.width && first.height === second.height;
}

async function postJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === "string" ? result.error : "Request failed.";
    throw new Error(message);
  }
  if (!isRecord(result)) throw new Error("The server returned an invalid response.");
  return result;
}

async function deletePdfChunks(uploadId: string): Promise<void> {
  const response = await fetch("/api/admin/import/upload", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uploadId }),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === "string" ? result.error : "Could not clean up the temporary PDF upload.";
    throw new Error(message);
  }
}

async function uploadPdfInChunks(file: File, onProgress: (completed: number, total: number) => void) {
  const uploadId = crypto.randomUUID();
  const chunkCount = Math.ceil(file.size / PDF_IMPORT_CHUNK_BYTES);

  try {
    for (let chunkIndex = 0; chunkIndex < chunkCount; chunkIndex++) {
      const start = chunkIndex * PDF_IMPORT_CHUNK_BYTES;
      const response = await fetch("/api/admin/import/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Import-Upload-Id": uploadId,
          "X-Import-Chunk-Index": String(chunkIndex),
          "X-Import-Chunk-Count": String(chunkCount),
        },
        body: file.slice(start, Math.min(start + PDF_IMPORT_CHUNK_BYTES, file.size)),
      });
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        const message = isRecord(result) && typeof result.error === "string" ? result.error : "PDF chunk upload failed.";
        throw new Error(message);
      }
      onProgress(chunkIndex + 1, chunkCount);
    }
    return { uploadId, chunkCount };
  } catch (error) {
    try {
      await deletePdfChunks(uploadId);
    } catch (cleanupError) {
      throw new Error(`${errorMessage(error)} ${errorMessage(cleanupError)}`);
    }
    throw error;
  }
}

async function renderAndUploadProductImages(
  file: File,
  products: ExtractedProduct[],
  onProgress: (completed: number, total: number) => void
): Promise<{ productImages: Record<string, Asset>; variantImages: Record<string, Record<string, Asset>> }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const productImages: Record<string, Asset> = {};
  const variantImages: Record<string, Record<string, Asset>> = {};
  const imageJobs: {
    productIndex: number;
    variantIndex?: number;
    page: number;
    crop: NonNullable<ExtractedProduct["imageCrop"]>;
  }[] = products.flatMap((product, productIndex) => [
    ...(product.imageCrop ? [{ productIndex, page: product.page, crop: product.imageCrop }] : []),
    ...product.variants.flatMap((variant, variantIndex) => {
      const crop = variant.imageCrop ?? (product.variants.length === 1 ? product.imageCrop : null);
      return crop ? [{ productIndex, variantIndex, page: variant.imagePage ?? product.page, crop }] : [];
    }),
  ]);
  let completed = 0;

  try {
    const pages = Array.from(new Set(imageJobs.map((job) => job.page))).sort((a, b) => a - b);
    for (const pageNumber of pages) {
      if (pageNumber > document.numPages) {
        throw new Error(`Gemini returned page ${pageNumber}, but this PDF has only ${document.numPages} pages.`);
      }

      const page = await document.getPage(pageNumber);
      const originalViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(3, 2400 / Math.max(originalViewport.width, originalViewport.height));
      const viewport = page.getViewport({ scale });
      const pageCanvas = window.document.createElement("canvas");
      pageCanvas.width = Math.ceil(viewport.width);
      pageCanvas.height = Math.ceil(viewport.height);
      const context = pageCanvas.getContext("2d");
      if (!context) throw new Error("Could not create a canvas to render a PDF page.");

      try {
        await page.render({ canvasContext: context, viewport }).promise;

        for (const job of imageJobs) {
          if (job.page !== pageNumber) continue;
          const crop = job.crop;
          const x = Math.floor(crop.x * pageCanvas.width);
          const y = Math.floor(crop.y * pageCanvas.height);
          const right = Math.min(pageCanvas.width, Math.ceil((crop.x + crop.width) * pageCanvas.width));
          const bottom = Math.min(pageCanvas.height, Math.ceil((crop.y + crop.height) * pageCanvas.height));
          const width = right - x;
          const height = bottom - y;
          const product = products[job.productIndex];
          if (width <= 0 || height <= 0) throw new Error(`Gemini returned an invalid image crop for product ${product.title}.`);

          const imageCanvas = window.document.createElement("canvas");
          imageCanvas.width = PRODUCT_IMAGE_SIZE;
          imageCanvas.height = PRODUCT_IMAGE_SIZE;
          const imageContext = imageCanvas.getContext("2d");
          if (!imageContext) throw new Error("Could not create a canvas to crop a product image.");
          try {
            let asset: Asset;
            if (
              job.variantIndex !== undefined &&
              product.imageCrop &&
              productImages[String(job.productIndex)] &&
              job.page === product.page &&
              sameCrop(job.crop, product.imageCrop)
            ) {
              asset = productImages[String(job.productIndex)];
            } else {
              imageContext.fillStyle = PRODUCT_IMAGE_BACKGROUND;
              imageContext.fillRect(0, 0, PRODUCT_IMAGE_SIZE, PRODUCT_IMAGE_SIZE);
              const padding = PRODUCT_IMAGE_SIZE * 0.06;
              const fitScale = Math.min(
                (PRODUCT_IMAGE_SIZE - padding * 2) / width,
                (PRODUCT_IMAGE_SIZE - padding * 2) / height
              );
              const outputWidth = width * fitScale;
              const outputHeight = height * fitScale;
              imageContext.drawImage(
                pageCanvas,
                x,
                y,
                width,
                height,
                (PRODUCT_IMAGE_SIZE - outputWidth) / 2,
                (PRODUCT_IMAGE_SIZE - outputHeight) / 2,
                outputWidth,
                outputHeight
              );
              const imageBlob = await new Promise<Blob>((resolve, reject) => {
                imageCanvas.toBlob(
                  (blob) => blob ? resolve(blob) : reject(new Error(`Could not encode the image for ${product.title}.`)),
                  "image/jpeg",
                  0.94
                );
              });
              if (imageBlob.size > MAX_PAGE_IMAGE_BYTES) {
                throw new Error(`The image for ${product.title} is too large for Cloudinary.`);
              }

              const imageFile = new File([imageBlob], `product-${job.productIndex + 1}.jpg`, { type: "image/jpeg" });
              asset = await uploadToCloudinary(imageFile, "products");
            }
            if (job.variantIndex === undefined) {
              productImages[String(job.productIndex)] = asset;
            } else {
              variantImages[String(job.productIndex)] ??= {};
              variantImages[String(job.productIndex)][String(job.variantIndex)] = asset;
            }
          } finally {
            imageCanvas.width = 0;
            imageCanvas.height = 0;
          }
          onProgress(++completed, imageJobs.length);
        }
      } finally {
        pageCanvas.width = 0;
        pageCanvas.height = 0;
        page.cleanup();
      }
    }
    return { productImages, variantImages };
  } finally {
    await document.destroy();
  }
}

export default function ImportUploader() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState("");
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");

  async function onFile(file?: File) {
    if (!file) return;
    setErr("");
    setNotice("");
    setProgress("");
    if (file.type !== "application/pdf") {
      setErr("Please choose a PDF file.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setErr("PDF brochures must be no larger than 100 MB.");
      return;
    }

    try {
      setStage("uploading");
      const upload = await uploadPdfInChunks(file, (completed, total) => {
        setProgress(`Uploading PDF chunk ${completed} of ${total}…`);
      });

      setStage("reading");
      let extraction: Record<string, unknown>;
      try {
        extraction = await postJson("/api/admin/import/extract", {
          uploadId: upload.uploadId,
          fileName: file.name,
          size: file.size,
          chunkCount: upload.chunkCount,
        });
      } catch (error) {
        try {
          await deletePdfChunks(upload.uploadId);
        } catch (cleanupError) {
          throw new Error(`${errorMessage(error)} ${errorMessage(cleanupError)}`);
        }
        throw error;
      }
      if (!Array.isArray(extraction.products) || extraction.products.length === 0) {
        throw new Error("Gemini did not find any products in this PDF.");
      }
      const products = extraction.products as ExtractedProduct[];

      setStage("rendering");
      const { productImages, variantImages } = await renderAndUploadProductImages(file, products, (completed, total) => {
        setProgress(`Extracting and uploading product image ${completed} of ${total}…`);
      });

      setStage("saving");
      const saved = await postJson("/api/admin/import", { fileName: file.name, products, productImages, variantImages });
      const added = typeof saved.count === "number" ? saved.count : 0;
      const updated = typeof saved.updated === "number" ? saved.updated : 0;
      const skipped = typeof saved.skipped === "number" ? saved.skipped : 0;
      const cleanupWarning = typeof saved.cleanupWarning === "string" ? ` ${saved.cleanupWarning}` : "";
      setNotice(`${added} new product(s) added; ${updated} existing product(s) updated; ${skipped} unchanged product(s) skipped.${cleanupWarning}`);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "PDF import failed.");
    } finally {
      setStage("idle");
      setProgress("");
      if (ref.current) ref.current.value = "";
    }
  }

  const stageLabel: Record<Stage, string> = {
    idle: "Upload a brochure or catalogue PDF",
    uploading: "Uploading PDF securely…",
    reading: "Reading the brochure with Gemini…",
    rendering: "Extracting product images…",
    saving: "Saving draft products…",
  };

  return (
    <div className="card p-6">
      <button disabled={stage !== "idle"} onClick={() => ref.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-chrome py-10 text-slate-600 hover:border-enamel hover:text-enamel disabled:opacity-60">
        <FileUp size={28} />
        <span className="font-semibold">{stageLabel[stage]}</span>
        <span className="text-sm">PDFs up to 100 MB are split for processing. The PDF is deleted after processing; only product photos are kept.</span>
      </button>
      <input ref={ref} type="file" accept="application/pdf" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {progress && <p className="mt-3 text-sm text-slate-600">{progress}</p>}
      {err && <p role="alert" className="mt-3 rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      {notice && <p role="status" className="mt-3 rounded bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    </div>
  );
}
