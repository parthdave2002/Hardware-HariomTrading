import Link from "next/link";
import { IndianRupee, ShoppingBag, Users, Package } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { User } from "@/models/User";
import { inr, plain } from "@/lib/utils";

export default async function Dashboard() {
  await connectDB();
  const live = { status: { $ne: "cancelled" } };
  const since = new Date(); since.setDate(since.getDate() - 13); since.setHours(0, 0, 0, 0);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);

  const [rev, month, orders, customers, products, byStatus, daily, top, low, recent] = await Promise.all([
    Order.aggregate([{ $match: live }, { $group: { _id: null, t: { $sum: "$totals.total" } } }]),
    Order.aggregate([{ $match: { ...live, createdAt: { $gte: monthStart } } }, { $group: { _id: null, t: { $sum: "$totals.total" } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Product.countDocuments({ status: "published" }),
    Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...live, createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, t: { $sum: "$totals.total" } } }]),
    Order.aggregate([{ $match: live }, { $unwind: "$items" }, { $group: { _id: "$items.title", qty: { $sum: "$items.qty" }, t: { $sum: { $multiply: ["$items.price", "$items.qty"] } } } }, { $sort: { t: -1 } }, { $limit: 5 }]),
    Product.aggregate([{ $match: { status: "published" } }, { $unwind: "$variants" }, { $match: { "variants.stock": { $lte: 5 } } }, { $sort: { "variants.stock": 1 } }, { $limit: 6 }, { $project: { title: 1, sku: "$variants.sku", stock: "$variants.stock" } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(since); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });
  const map = new Map(daily.map((d: { _id: string; t: number }) => [d._id, d.t]));
  const series = days.map((d) => ({ d, t: (map.get(d) as number) || 0 }));
  const peak = Math.max(...series.map((s) => s.t), 1);
  const stat = (l: string, v: string, I: typeof Package, sub?: string) => (
    <div className="card flex items-center gap-4 p-5"><span className="grid h-11 w-11 place-items-center rounded-lg bg-enamel-light text-enamel"><I size={22} /></span><div><p className="text-sm text-slate-600">{l}</p><p className="text-2xl font-bold">{v}</p>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div></div>
  );
  const recents = plain(recent) as { _id: string; orderNo: string; status: string; address: { name: string }; totals: { total: number } }[];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stat("Total revenue", inr(rev[0]?.t || 0), IndianRupee, `${inr(month[0]?.t || 0)} this month`)}
        {stat("Orders", String(orders), ShoppingBag)}
        {stat("Customers", String(customers), Users)}
        {stat("Live products", String(products), Package)}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-bold">Revenue, last 14 days</h2>
          <div className="mt-4 flex h-48 items-end gap-1.5" role="img" aria-label="Bar chart of daily revenue for the last 14 days">
            {series.map((s) => (
              <div key={s.d} className="group relative flex flex-1 flex-col items-center justify-end">
                <span className="pointer-events-none absolute -top-6 hidden whitespace-nowrap rounded bg-ink px-2 py-0.5 text-xs text-white group-hover:block">{inr(s.t)}</span>
                <div className="w-full rounded-t bg-enamel" style={{ height: `${Math.max((s.t / peak) * 100, s.t ? 3 : 1)}%`, opacity: s.t ? 1 : 0.2 }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-slate-500"><span>{series[0].d.slice(5)}</span><span>{series[13].d.slice(5)}</span></div>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Orders by status</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {["placed", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
              <li key={s} className="flex justify-between capitalize"><Link href={`/admin/orders?status=${s}`} className="hover:text-enamel">{s}</Link><span className="font-semibold">{byStatus.find((b: { _id: string }) => b._id === s)?.n || 0}</span></li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="font-bold">Top products</h2>
          <ul className="mt-3 divide-y divide-chrome/50 text-sm">{top.map((t: { _id: string; qty: number; t: number }) => <li key={t._id} className="flex justify-between gap-3 py-2"><span className="line-clamp-1">{t._id}</span><span className="shrink-0 font-semibold">{inr(t.t)} <span className="font-normal text-slate-500">({t.qty})</span></span></li>)}{!top.length && <li className="py-6 text-center text-slate-500">No sales yet</li>}</ul>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Low stock</h2>
          <ul className="mt-3 divide-y divide-chrome/50 text-sm">{low.map((l: { _id: string; title: string; sku: string; stock: number }, i: number) => <li key={i} className="flex justify-between gap-3 py-2"><Link href={`/admin/products/${l._id}`} className="line-clamp-1 hover:text-enamel">{l.title} <span className="text-slate-500">{l.sku}</span></Link><span className={`shrink-0 font-semibold ${l.stock === 0 ? "text-red-700" : "text-amber-700"}`}>{l.stock}</span></li>)}{!low.length && <li className="py-6 text-center text-slate-500">All stocked up</li>}</ul>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Recent orders</h2>
          <ul className="mt-3 divide-y divide-chrome/50 text-sm">{recents.map((o) => <li key={o._id} className="flex justify-between gap-3 py-2"><Link href={`/admin/orders/${o._id}`} className="hover:text-enamel">{o.orderNo} <span className="text-slate-500">{o.address.name}</span></Link><span className="shrink-0 font-semibold">{inr(o.totals.total)}</span></li>)}{!recents.length && <li className="py-6 text-center text-slate-500">No orders yet</li>}</ul>
        </section>
      </div>
    </div>
  );
}
