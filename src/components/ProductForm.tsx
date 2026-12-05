"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import ImageUpload from "./ImageUpload";
import type { Asset } from "@/lib/upload-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Opt = { _id: string; name: string; parent?: string | null };
type Variant = { sku: string; finish?: string; size?: string; price: number; mrp?: number; stock: number; image?: Asset };
type State = {
  title: string; description: string; category: string; subcategory: string; brand: string; images: Asset[];
  specs: { key: string; value: string }[]; variants: Variant[]; gstRate: number; hsnCode: string;
  featured: boolean; status: "draft" | "published";
};

const blankVariant = (): Variant => ({ sku: "", finish: "", size: "", price: 0, mrp: 0, stock: 0 });

export default function ProductForm({ product, categories, brands }: { product?: any; categories: Opt[]; brands: Opt[] }) {
  const router = useRouter();
  const [s, setS] = useState<State>({
    title: product?.title ?? "", description: product?.description ?? "",
    category: product?.category ?? "", subcategory: product?.subcategory ?? "", brand: product?.brand ?? "",
    images: product?.images ?? [], specs: product?.specs ?? [], variants: product?.variants ?? [blankVariant()],
    gstRate: product?.gstRate ?? 18, hsnCode: product?.hsnCode ?? "", featured: product?.featured ?? false, status: product?.status ?? "published",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const up = <K extends keyof State>(k: K, v: State[K]) => setS((x) => ({ ...x, [k]: v }));
  const tops = categories.filter((c) => !c.parent);
  const subs = categories.filter((c) => c.parent === s.category);
  const hint = product?.importMeta?.suggestedCategory;

  const setVariant = (i: number, k: keyof Variant, v: string | number) => up("variants", s.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function save(status?: "draft" | "published") {
    setBusy(true); setErr("");
    const body = { ...s, status: status ?? s.status, specs: s.specs.filter((x) => x.key && x.value) };
    const res = await fetch(product ? `/api/admin/products/${product._id}` : "/api/admin/products", { method: product ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json();
    if (!res.ok) { setErr(j.error); setBusy(false); return; }
    router.push("/admin/products"); router.refresh();
  }
  async function remove() {
    if (!confirm("Delete this product permanently?")) return;
    await fetch(`/api/admin/products/${product._id}`, { method: "DELETE" });
    router.push("/admin/products"); router.refresh();
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{product ? "Edit product" : "New product"}</h1>
        {product?.source === "import" && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Imported from PDF. Please review.</span>}
      </div>

      <section className="card space-y-4 p-6">
        <div><label className="label" htmlFor="title">Product name</label><input id="title" className="input" required value={s.title} onChange={(e) => up("title", e.target.value)} /></div>
        <div><label className="label" htmlFor="desc">Description</label><textarea id="desc" rows={4} className="input" value={s.description} onChange={(e) => up("description", e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="cat">Category</label>
            <select id="cat" className="input" value={s.category} onChange={(e) => setS({ ...s, category: e.target.value, subcategory: "" })}>
              <option value="">Select category</option>{tops.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            {hint && !s.category && <p className="mt-1 text-xs text-amber-700">Brochure suggests: {hint}</p>}
          </div>
          <div>
            <label className="label" htmlFor="sub">Subcategory</label>
            <select id="sub" className="input" value={s.subcategory} onChange={(e) => up("subcategory", e.target.value)} disabled={!subs.length}>
              <option value="">{subs.length ? "None" : "No subcategories"}</option>{subs.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="brand">Brand</label>
            <select id="brand" className="input" value={s.brand} onChange={(e) => up("brand", e.target.value)}>
              <option value="">None</option>{brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-6">
        <h2 className="font-bold">Images</h2>
        <p className="text-sm text-slate-600">The first image is the main one. Use clean photos on a white background.</p>
        <ImageUpload folder="products" multiple value={s.images} onChange={(v: Asset[]) => up("images", v)} />
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between"><h2 className="font-bold">Variants, price and stock</h2><button type="button" className="btn-ghost py-1.5" onClick={() => up("variants", [...s.variants, blankVariant()])}><Plus size={15} /> Add variant</button></div>
        <p className="text-sm text-slate-600">One row per finish or size. Selling price should include GST. A variant image is shown when that finish is selected.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="text-left text-slate-600"><tr><th className="pb-1 font-medium">SKU</th><th className="font-medium">Finish</th><th className="font-medium">Size</th><th className="font-medium">Price ₹</th><th className="font-medium">MRP ₹</th><th className="font-medium">Stock</th><th className="font-medium">Variant image</th><th /></tr></thead>
            <tbody>
              {s.variants.map((v, i) => (
                <tr key={i}>
                  {(["sku", "finish", "size"] as const).map((k) => <td key={k} className="pr-2 pb-2"><input aria-label={k} className="input" required={k === "sku"} value={(v[k] as string) ?? ""} onChange={(e) => setVariant(i, k, e.target.value)} /></td>)}
                  {(["price", "mrp", "stock"] as const).map((k) => <td key={k} className="pr-2 pb-2"><input aria-label={k} type="number" min={0} className="input" value={(v[k] as number) ?? 0} onChange={(e) => setVariant(i, k, Number(e.target.value))} /></td>)}
                  <td className="pb-2"><ImageUpload folder="products" value={v.image} onChange={(image: Asset | undefined) => up("variants", s.variants.map((variant, j) => j === i ? { ...variant, image } : variant))} /></td>
                  <td className="pb-2">{s.variants.length > 1 && <button type="button" aria-label="Remove variant" className="rounded p-1.5 text-red-700 hover:bg-red-50" onClick={() => up("variants", s.variants.filter((_, j) => j !== i))}><Trash2 size={16} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <div><label className="label" htmlFor="gst">GST rate (%)</label><select id="gst" className="input" value={s.gstRate} onChange={(e) => up("gstRate", Number(e.target.value))}>{[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</select></div>
          <div><label className="label" htmlFor="hsn">HSN code</label><input id="hsn" className="input" value={s.hsnCode} onChange={(e) => up("hsnCode", e.target.value)} placeholder="e.g. 7324 or 8481" /></div>
        </div>
      </section>

      <section className="card space-y-3 p-6">
        <div className="flex items-center justify-between"><h2 className="font-bold">Specifications</h2><button type="button" className="btn-ghost py-1.5" onClick={() => up("specs", [...s.specs, { key: "", value: "" }])}><Plus size={15} /> Add row</button></div>
        {s.specs.map((sp, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label="Specification name" className="input" placeholder="Material" value={sp.key} onChange={(e) => up("specs", s.specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} />
            <input aria-label="Specification value" className="input" placeholder="Brass" value={sp.value} onChange={(e) => up("specs", s.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
            <button type="button" aria-label="Remove row" className="rounded p-2 text-red-700 hover:bg-red-50" onClick={() => up("specs", s.specs.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
          </div>
        ))}
      </section>

      <section className="card p-6"><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={s.featured} onChange={(e) => up("featured", e.target.checked)} /> Show in “Featured products” on the home page</label></section>

      {err && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-chrome bg-porcelain/95 py-4 backdrop-blur">
        <button disabled={busy} type="button" className="btn-primary" onClick={() => save("published")}>{s.status === "published" && product ? "Save changes" : "Publish product"}</button>
        <button disabled={busy} type="button" className="btn-ghost" onClick={() => save("draft")}>Save as draft</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>Cancel</button>
        {product && <button type="button" className="btn-danger ml-auto" onClick={remove}>Delete product</button>}
      </div>
    </form>
  );
}
