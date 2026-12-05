import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { Brand } from "@/models/Brand";
import { plain } from "@/lib/utils";
import { FINISHES } from "@/lib/store";
import ProductCard from "@/components/ProductCard";

type SP = { q?: string; category?: string; brand?: string; finish?: string; min?: string; max?: string; sort?: string };
const PAGE = 24;

export const metadata = { title: "All products" };

export default async function Products({ searchParams }: { searchParams: SP & { page?: string } }) {
  await connectDB();
  const { q, category, brand, finish, min, max, sort } = searchParams;
  const page = Math.max(1, Number(searchParams.page) || 1);

  const filter: Record<string, unknown> = { status: "published" };
  const and: Record<string, unknown>[] = [];

  let activeCat: { _id: unknown; name: string } | null = null;
  if (category) {
    activeCat = (await Category.findOne({ slug: category }).lean()) as { _id: unknown; name: string } | null;
    if (activeCat) {
      // the category itself plus every descendant
      const ids = (await Category.find({ $or: [{ _id: activeCat._id }, { ancestors: activeCat._id }] }).select("_id").lean()).map((c) => c._id);
      and.push({ $or: [{ category: { $in: ids } }, { subcategory: { $in: ids } }] });
    }
  }
  if (brand) {
    const b = await Brand.findOne({ slug: brand }).lean<{ _id: unknown }>();
    if (b) filter.brand = b._id;
  }
  if (q) filter.$text = { $search: q };
  if (finish) filter["variants.finish"] = finish;
  if (min || max) filter["variants.price"] = { ...(min ? { $gte: Number(min) } : {}), ...(max ? { $lte: Number(max) } : {}) };
  if (and.length) filter.$and = and;

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    new: { createdAt: -1 }, "price-asc": { "variants.0.price": 1 }, "price-desc": { "variants.0.price": -1 },
  };
  const [rows, total, cats, brands] = await Promise.all([
    Product.find(filter).populate("brand", "name").sort(sortMap[sort || "new"] || { createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(),
    Product.countDocuments(filter),
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Brand.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);
  const products = plain(rows) as { _id: string }[];
  const cs = plain(cats) as { _id: string; name: string; slug: string; parent?: string | null }[];
  const bs = plain(brands) as { _id: string; name: string; slug: string }[];
  const pages = Math.ceil(total / PAGE);
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ ...searchParams, ...o }).forEach(([k, v]) => v && p.set(k, v));
    return `/products?${p.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:py-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-chrome/80 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-enamel-dark">The collection</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{q ? `Results for “${q}”` : activeCat ? activeCat.name : "All products"}</h1>
          <p className="mt-1 text-sm text-slate-600">{total} product{total === 1 ? "" : "s"} to explore</p>
        </div>
        <form className="flex items-center gap-2 text-sm">
          {Object.entries(searchParams).filter(([k]) => k !== "sort" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={v as string} />)}
          <label htmlFor="sort" className="text-slate-600">Sort by</label>
          <select id="sort" name="sort" defaultValue={sort || "new"} className="input w-auto">
            <option value="new">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
          </select>
          <button className="btn-ghost py-2">Apply</button>
        </form>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_1fr] lg:gap-8">
        <aside className="space-y-6 rounded-2xl border border-chrome/70 bg-white p-5 text-sm shadow-sm lg:sticky lg:top-40">
          <div>
            <h2 className="mb-2 font-display text-base font-bold">Categories</h2>
            <ul className="space-y-1">
              {cs.filter((c) => !c.parent).map((c) => (
                <li key={c._id}>
                  <Link href={qs({ category: c.slug, page: undefined })} className={`block rounded px-2 py-1 hover:bg-enamel-light ${category === c.slug ? "bg-enamel-light font-semibold text-enamel" : ""}`}>{c.name}</Link>
                  <ul className="ml-3 border-l border-chrome pl-2">
                    {cs.filter((s) => s.parent === c._id).map((s) => <li key={s._id}><Link href={qs({ category: s.slug, page: undefined })} className={`block rounded px-2 py-0.5 text-slate-600 hover:text-enamel ${category === s.slug ? "font-semibold text-enamel" : ""}`}>{s.name}</Link></li>)}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 font-display text-base font-bold">Finish</h2>
            <div className="flex flex-wrap gap-2">
              {FINISHES.map((f) => (
                <Link key={f.name} href={qs({ finish: finish === f.name ? undefined : f.name, page: undefined })} title={f.name} aria-label={f.name}
                  className={`h-8 w-8 rounded-full border-2 ${finish === f.name ? "border-enamel ring-2 ring-enamel/30" : "border-white shadow ring-1 ring-black/10"}`} style={{ background: f.color }} />
              ))}
            </div>
          </div>
          {bs.length > 0 && (
            <div>
              <h2 className="mb-2 font-display text-base font-bold">Brand</h2>
              <ul className="space-y-1">{bs.map((b) => <li key={b._id}><Link href={qs({ brand: brand === b.slug ? undefined : b.slug, page: undefined })} className={`block rounded px-2 py-1 hover:bg-enamel-light ${brand === b.slug ? "bg-enamel-light font-semibold text-enamel" : ""}`}>{b.name}</Link></li>)}</ul>
            </div>
          )}
          <form>
            <h2 className="mb-2 font-display text-base font-bold">Price (₹)</h2>
            {Object.entries(searchParams).filter(([k]) => !["min", "max", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v as string} />)}
            <div className="flex items-center gap-2"><input name="min" defaultValue={min} placeholder="Min" inputMode="numeric" className="input" /><input name="max" defaultValue={max} placeholder="Max" inputMode="numeric" className="input" /></div>
            <button className="btn-ghost mt-2 w-full py-2">Apply price</button>
          </form>
          {(category || brand || finish || min || max || q) && <Link href="/products" className="text-enamel underline">Clear all filters</Link>}
        </aside>

        <div>
          {products.length === 0 ? (
            <div className="card p-12 text-center"><p className="font-semibold">No products match these filters.</p><Link href="/products" className="btn-primary mt-4">See all products</Link></div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{products.map((p) => <ProductCard key={p._id} p={p as never} />)}</div>
          )}
          {pages > 1 && (
            <nav className="mt-8 flex justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={qs({ page: String(n) })} className={`grid h-9 w-9 place-items-center rounded-md border text-sm ${n === page ? "border-enamel bg-enamel text-ink" : "border-chrome bg-white hover:border-enamel"}`}>{n}</Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
