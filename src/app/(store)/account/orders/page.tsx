import Link from "next/link";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Order } from "@/models/Order";
import { inr, plain } from "@/lib/utils";

export const metadata = { title: "My orders" };

const tone: Record<string, string> = { placed: "bg-blue-50 text-blue-800", confirmed: "bg-indigo-50 text-indigo-800", shipped: "bg-amber-50 text-amber-800", delivered: "bg-green-50 text-green-800", cancelled: "bg-red-50 text-red-800" };

export default async function MyOrders({ searchParams }: { searchParams: { placed?: string } }) {
  const s = await getSession();
  await connectDB();
  const orders = plain(await Order.find({ user: s!.id }).sort({ createdAt: -1 }).lean()) as { _id: string; orderNo: string; status: string; createdAt: string; totals: { total: number }; items: { title: string; qty: number; variantLabel?: string }[] }[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {searchParams.placed && (
        <div role="status" className="mb-6 rounded-lg bg-green-50 p-4 text-green-900"><p className="font-semibold">Order {searchParams.placed} placed.</p><p className="text-sm">We will confirm it shortly. You can download the invoice below.</p></div>
      )}
      <h1 className="mb-6 text-3xl font-bold">My orders</h1>
      {orders.length === 0 ? (
        <div className="card p-10 text-center"><p>You have not placed any orders yet.</p><Link href="/products" className="btn-primary mt-4">Start shopping</Link></div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-bold">{o.orderNo}</p><p className="text-sm text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${tone[o.status]}`}>{o.status}</span>
              </div>
              <ul className="mt-3 text-sm text-slate-700">{o.items.map((i, k) => <li key={k}>{i.title} {i.variantLabel && `(${i.variantLabel})`} × {i.qty}</li>)}</ul>
              <div className="mt-4 flex items-center justify-between border-t border-chrome/60 pt-3">
                <span className="font-bold">{inr(o.totals.total)}</span>
                <Link href={`/invoice/${o._id}`} className="btn-ghost py-1.5">View invoice</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
