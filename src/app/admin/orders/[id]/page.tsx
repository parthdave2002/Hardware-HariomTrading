import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { User } from "@/models/User";
import { inr, plain } from "@/lib/utils";
import OrderActions from "@/components/OrderActions";

type O = { _id: string; orderNo: string; invoiceNo: string; createdAt: string; status: string; user?: { email: string; phone?: string }; items: { title: string; sku: string; variantLabel?: string; price: number; qty: number }[]; address: Record<string, string>; payment: { method: string; status: string }; totals: { subtotal: number; tax: number; shipping: number; total: number } };

export default async function AdminOrder({ params }: { params: { id: string } }) {
  await connectDB();
  void User;
  const raw = await Order.findById(params.id).populate("user", "email phone").lean().catch(() => null);
  if (!raw) notFound();
  const o = plain(raw) as unknown as O;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/admin/orders" className="text-sm text-enamel hover:underline">All orders</Link><h1 className="text-2xl font-bold">{o.orderNo}</h1><p className="text-sm text-slate-600">{new Date(o.createdAt).toLocaleString("en-IN")} · Invoice {o.invoiceNo}</p></div>
        <Link href={`/invoice/${o._id}`} className="btn-primary">Open invoice</Link>
      </div>
      <section className="card p-6"><OrderActions id={o._id} status={o.status} paymentStatus={o.payment.status} /></section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6 text-sm"><h2 className="mb-2 font-bold">Ship to</h2><p>{o.address.name}</p><p>{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}</p><p>{o.address.city}, {o.address.state} {o.address.pincode}</p><p>Phone: {o.address.phone}</p>{o.address.gstin && <p>GSTIN: {o.address.gstin}</p>}</section>
        <section className="card p-6 text-sm"><h2 className="mb-2 font-bold">Account</h2><p>{o.user?.email}</p><p>{o.user?.phone}</p><p className="mt-2 capitalize">Payment: {o.payment.method} ({o.payment.status})</p></section>
      </div>
      <section className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-chrome bg-porcelain text-slate-600"><tr><th className="px-4 py-3">Item</th><th>SKU</th><th>Qty</th><th>Price</th><th className="pr-4 text-right">Total</th></tr></thead>
          <tbody>{o.items.map((i, k) => <tr key={k} className="border-b border-chrome/50"><td className="px-4 py-2.5">{i.title} {i.variantLabel && <span className="text-slate-500">({i.variantLabel})</span>}</td><td>{i.sku}</td><td>{i.qty}</td><td>{inr(i.price)}</td><td className="pr-4 text-right">{inr(i.price * i.qty)}</td></tr>)}</tbody>
          <tfoot className="text-sm"><tr><td colSpan={4} className="px-4 pt-3 text-right">Delivery</td><td className="pr-4 pt-3 text-right">{inr(o.totals.shipping)}</td></tr><tr><td colSpan={4} className="px-4 py-2 text-right font-bold">Total (incl. {inr(o.totals.tax)} GST)</td><td className="pr-4 py-2 text-right font-bold">{inr(o.totals.total)}</td></tr></tfoot>
        </table>
      </section>
    </div>
  );
}
