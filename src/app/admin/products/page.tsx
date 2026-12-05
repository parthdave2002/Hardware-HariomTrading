import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { img, inr, plain } from "@/lib/utils";

type Row = { _id: string; title: string; status: string; source: string; images: { url: string }[]; category?: { name: string }; variants: { price: number; stock: number }[] };

export default async function AdminProducts({ searchParams }: { searchParams: { status?: string; q?: string } }) {
  await connectDB();
  void Category;
  const filter: Record<string, unknown> = {};
  if (searchParams.status) filter.status = searchParams.status;
  if (searchParams.q) filter.title = { $regex: searchParams.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const rows = plain(await Product.find(filter).populate("category", "name").sort({ createdAt: -1 }).limit(200).lean()) as unknown as Row[];
  const tab = (s: string | undefined, l: string) => <Link href={s ? `/admin/products?status=${s}` : "/admin/products"} className={`rounded-md px-3 py-1.5 text-sm font-medium ${searchParams.status === s ? "bg-enamel text-ink" : "bg-white hover:bg-enamel-light"}`}>{l}</Link>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/admin/products/new" className="btn-primary"><Plus size={16} /> Add product</Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tab(undefined, "All")}{tab("published", "Published")}{tab("draft", "Drafts")}
        <form className="ml-auto"><input name="q" defaultValue={searchParams.q} placeholder="Search by name" className="input w-56" aria-label="Search products" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-chrome bg-porcelain text-slate-600"><tr><th className="px-4 py-3">Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((p) => {
              const stock = p.variants.reduce((n, v) => n + v.stock, 0);
              const min = Math.min(...p.variants.map((v) => v.price));
              return (
                <tr key={p._id} className="border-b border-chrome/50 last:border-0 hover:bg-porcelain/60">
                  <td className="px-4 py-2.5"><Link href={`/admin/products/${p._id}`} className="flex items-center gap-3 font-medium hover:text-enamel">
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-porcelain"><Image src={img(p.images[0]?.url, 100)} alt="" fill sizes="40px" className="object-contain" /></span>{p.title}
                  </Link></td>
                  <td>{p.category?.name ?? <span className="text-amber-700">Not set</span>}</td>
                  <td>{min ? inr(min) : <span className="text-amber-700">Not set</span>}{p.variants.length > 1 && " +"}</td>
                  <td className={stock < 5 ? "font-semibold text-red-700" : ""}>{stock}</td>
                  <td><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.status === "published" ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{p.status}{p.source === "import" && " · PDF"}</span></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-500">No products found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
