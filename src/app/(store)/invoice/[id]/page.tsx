import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getSession, isStaff } from "@/lib/auth";
import { Order } from "@/models/Order";
import { STORE } from "@/lib/store";
import { inr, plain } from "@/lib/utils";
import PrintButton from "@/components/PrintButton";

type O = {
  _id: string; orderNo: string; invoiceNo: string; user: string; createdAt: string;
  items: { title: string; sku: string; variantLabel?: string; hsnCode?: string; gstRate: number; price: number; qty: number }[];
  address: { name: string; phone: string; line1: string; line2?: string; city: string; state: string; pincode: string; gstin?: string };
  payment: { method: string; status: string }; totals: { subtotal: number; tax: number; shipping: number; total: number };
};

export const metadata = { title: "Invoice" };

export default async function Invoice({ params }: { params: { id: string } }) {
  const s = await getSession();
  await connectDB();
  const raw = await Order.findById(params.id).lean().catch(() => null);
  if (!raw) notFound();
  const o = plain(raw) as unknown as O;
  if (!isStaff(s) && o.user !== s?.id) notFound();

  // Same state as the seller: CGST + SGST. Different state: IGST.
  const intra = o.address.state.trim().toLowerCase() === STORE.state.toLowerCase();
  const round = (n: number) => Math.round(n * 100) / 100;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-4 flex justify-end"><PrintButton /></div>
      <div className="rounded-lg border border-chrome bg-white p-8 text-sm print:border-0 print:p-0">
        <div className="flex justify-between border-b border-chrome pb-5">
          <div><h1 className="font-display text-2xl font-extrabold text-enamel">{STORE.name}</h1><p className="mt-1 max-w-xs text-slate-600">{STORE.address}</p><p className="text-slate-600">GSTIN: {STORE.gstin}</p></div>
          <div className="text-right"><p className="text-lg font-bold">Tax invoice</p><p>{o.invoiceNo}</p><p>Order {o.orderNo}</p><p>{new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}</p></div>
        </div>
        <div className="grid grid-cols-2 gap-6 py-5">
          <div><p className="font-semibold">Bill to / Ship to</p><p>{o.address.name}</p><p>{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}</p><p>{o.address.city}, {o.address.state} {o.address.pincode}</p><p>Phone: {o.address.phone}</p>{o.address.gstin && <p>GSTIN: {o.address.gstin}</p>}</div>
          <div className="text-right"><p className="font-semibold">Payment</p><p className="capitalize">{o.payment.method === "cod" ? "Cash on delivery" : "Online"} ({o.payment.status})</p></div>
        </div>
        <table className="w-full border-t border-chrome">
          <thead><tr className="border-b border-chrome text-left text-slate-600"><th className="py-2">Item</th><th>HSN</th><th className="text-right">Qty</th><th className="text-right">Rate (incl. GST)</th><th className="text-right">GST</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            {o.items.map((i, k) => (
              <tr key={k} className="border-b border-chrome/50 align-top">
                <td className="py-2">{i.title}<br /><span className="text-xs text-slate-500">{i.sku} {i.variantLabel}</span></td>
                <td>{i.hsnCode || "-"}</td><td className="text-right">{i.qty}</td><td className="text-right">{inr(i.price)}</td><td className="text-right">{i.gstRate}%</td><td className="text-right">{inr(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-5 w-72 space-y-1">
          <div className="flex justify-between"><span>Taxable value</span><span>{inr(round(o.totals.subtotal - o.totals.tax))}</span></div>
          {intra ? (
            <><div className="flex justify-between"><span>CGST</span><span>{inr(round(o.totals.tax / 2))}</span></div><div className="flex justify-between"><span>SGST</span><span>{inr(round(o.totals.tax / 2))}</span></div></>
          ) : (
            <div className="flex justify-between"><span>IGST</span><span>{inr(round(o.totals.tax))}</span></div>
          )}
          <div className="flex justify-between"><span>Delivery</span><span>{o.totals.shipping ? inr(o.totals.shipping) : "Free"}</span></div>
          <div className="flex justify-between border-t border-chrome pt-2 text-base font-bold"><span>Total</span><span>{inr(o.totals.total)}</span></div>
        </div>
        <p className="mt-8 text-xs text-slate-500">This is a computer-generated invoice. Prices are inclusive of GST.</p>
      </div>
    </div>
  );
}
