import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { inr, plain } from "@/lib/utils";

const STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"];
const tone: Record<string, string> = { placed: "bg-blue-50 text-blue-800", confirmed: "bg-indigo-50 text-indigo-800", shipped: "bg-amber-50 text-amber-800", delivered: "bg-green-50 text-green-800", cancelled: "bg-red-50 text-red-800" };

export default async function AdminOrders({ searchParams }: { searchParams: { status?: string } }) {
  await connectDB();
  const rows = plain(await Order.find(searchParams.status ? { status: searchParams.status } : {}).sort({ createdAt: -1 }).limit(200).lean()) as { _id: string; orderNo: string; createdAt: string; status: string; address: { name: string; city: string }; totals: { total: number }; payment: { method: string; status: string } }[];
  const tab = (s: string | undefined, l: string) => <Link key={l} href={s ? `/admin/orders?status=${s}` : "/admin/orders"} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${searchParams.status === s ? "bg-enamel text-ink" : "bg-white hover:bg-enamel-light"}`}>{l}</Link>;
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Orders</h1>
      <div className="mb-4 flex flex-wrap gap-2">{tab(undefined, "All")}{STATUSES.map((s) => tab(s, s))}</div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-chrome bg-porcelain text-slate-600"><tr><th className="px-4 py-3">Order</th><th>Date</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o._id} className="border-b border-chrome/50 last:border-0 hover:bg-porcelain/60">
                <td className="px-4 py-2.5 font-semibold"><Link href={`/admin/orders/${o._id}`} className="hover:text-enamel">{o.orderNo}</Link></td>
                <td>{new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                <td>{o.address.name}, {o.address.city}</td>
                <td className="capitalize">{o.payment.method} · {o.payment.status}</td>
                <td className="font-semibold">{inr(o.totals.total)}</td>
                <td><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone[o.status]}`}>{o.status}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
