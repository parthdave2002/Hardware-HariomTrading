import Link from "next/link";
import { connectDB } from "@/lib/db";
import { ImportJob } from "@/models/ImportJob";
import { Product } from "@/models/Product";
import { plain } from "@/lib/utils";
import ImportUploader from "@/components/ImportUploader";
import ImportJobActions from "@/components/ImportJobActions";

export const maxDuration = 300;

export default async function Imports() {
  await connectDB();
  const jobs = plain(await ImportJob.find().sort({ createdAt: -1 }).limit(20).lean()) as { _id: string; fileName: string; status: string; productCount: number; updatedCount?: number; skippedCount?: number; error?: string; createdAt: string }[];
  const drafts = await Promise.all(jobs.map((j) => Product.countDocuments({ importJob: j._id, status: "draft" })));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><h1 className="text-2xl font-bold">PDF import</h1><p className="text-slate-600">Upload a brochure to extract each distinct catalog product into drafts. Nothing goes live until you publish it.</p></div>
      <ImportUploader />
      <section>
        <h2 className="mb-3 text-lg font-bold">Import history</h2>
        <ul className="space-y-3">
          {jobs.map((j, i) => (
            <li key={j._id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-semibold">{j.fileName}</p><p className="text-sm text-slate-500">{new Date(j.createdAt).toLocaleString("en-IN")} · {j.productCount} added · {j.updatedCount || 0} updated · {j.skippedCount || 0} unchanged skipped · {drafts[i]} drafts left</p></div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${j.status === "failed" ? "bg-red-50 text-red-800" : j.status === "published" || j.status === "completed" ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{j.status}</span>
              </div>
              {j.error && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{j.error}</p>}
              {j.status === "review" && drafts[i] > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-chrome/60 pt-3">
                  <Link href="/admin/products?status=draft" className="btn-ghost py-1.5">Review drafts</Link>
                  <ImportJobActions id={j._id} />
                </div>
              )}
            </li>
          ))}
          {!jobs.length && <li className="card p-8 text-center text-slate-500">No imports yet.</li>}
        </ul>
      </section>
    </div>
  );
}
