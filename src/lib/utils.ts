import clsx, { type ClassValue } from "clsx";

export const cn = (...i: ClassValue[]) => clsx(i);

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const uniqueSlug = (s: string) => `${slugify(s)}-${Math.random().toString(36).slice(2, 6)}`;

/** Convert Mongoose docs / lean results to plain JSON that can cross the server to client boundary. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const plain = (d: unknown): any => JSON.parse(JSON.stringify(d));

/** Cloudinary delivery URL with auto format/quality. */
export function img(url?: string, w = 600) {
  if (!url) return "/placeholder.svg";
  return url.includes("/upload/") ? url.replace("/upload/", `/upload/f_auto,q_auto,w_${w}/`) : url;
}
