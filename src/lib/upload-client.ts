export type Asset = { url: string; publicId: string };

/** Direct browser → Cloudinary upload using a server-signed request (avoids serverless body-size limits). */
export async function uploadToCloudinary(file: File, folder: string): Promise<Asset> {
  const sig = await fetch("/api/upload/sign", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folder }),
  }).then((r) => r.json());
  if (sig.error) throw new Error(sig.error);

  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", sig.apiKey);
  fd.append("timestamp", String(sig.timestamp));
  fd.append("signature", sig.signature);
  fd.append("folder", sig.folder);

  const resourceType = folder === "brochures" ? "image" : "auto";
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${resourceType}/upload`, { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || "Upload failed");
  return { url: data.secure_url, publicId: data.public_id };
}
