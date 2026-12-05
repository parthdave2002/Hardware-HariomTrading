"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { inr } from "@/lib/utils";
import { useCart } from "@/components/CartProvider";

const F = (p: { name: string; label: string; req?: boolean; span?: boolean; v: Record<string, string>; set: (k: string, v: string) => void; type?: string; inputMode?: "numeric" | "tel" }) => (
  <div className={p.span ? "sm:col-span-2" : ""}>
    <label className="label" htmlFor={p.name}>{p.label}</label>
    <input id={p.name} className="input" required={p.req} type={p.type} inputMode={p.inputMode} value={p.v[p.name] || ""} onChange={(e) => p.set(p.name, e.target.value)} />
  </div>
);

export default function Checkout() {
  const { items, subtotal, clear, ready } = useCart();
  const router = useRouter();
  const [a, setA] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setA((s) => ({ ...s, [k]: v }));
  const shipping = subtotal >= 5000 ? 0 : 99;

  if (ready && !items.length)
    return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-bold">Nothing to check out</h1><Link href="/products" className="btn-primary mt-5">Browse products</Link></div>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, sku: i.sku, qty: i.qty })), address: a, paymentMethod: "cod" }),
    });
    const data = await res.json();
    if (!res.ok) { setErr(data.error || "Could not place the order"); setBusy(false); return; }
    clear();
    router.push(`/account/orders?placed=${data.orderNo}`);
  }

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Checkout</h1>
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-bold">Delivery address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <F name="name" label="Full name" req v={a} set={set} />
            <F name="phone" label="Mobile number" req inputMode="tel" v={a} set={set} />
            <F name="line1" label="House / building, street" req span v={a} set={set} />
            <F name="line2" label="Area, landmark (optional)" span v={a} set={set} />
            <F name="city" label="City" req v={a} set={set} />
            <F name="state" label="State" req v={a} set={set} />
            <F name="pincode" label="Pincode" req inputMode="numeric" v={a} set={set} />
            <F name="gstin" label="GSTIN (optional, for business invoice)" v={a} set={set} />
          </div>
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-lg font-bold">Payment</h2>
          <label className="flex items-center gap-3 rounded-md border border-enamel bg-enamel-light p-4"><input type="radio" checked readOnly /> <span><span className="font-semibold">Cash on delivery</span><span className="block text-sm text-slate-600">Pay when your order arrives. Online payment (UPI, cards) can be added with Razorpay.</span></span></label>
        </section>
      </div>
      <aside className="card h-fit space-y-3 p-5">
        <h2 className="text-lg font-bold">Order summary</h2>
        <ul className="divide-y divide-chrome/60 text-sm">{items.map((i) => <li key={i.productId + i.sku} className="flex justify-between gap-3 py-2"><span>{i.title} {i.variantLabel && <span className="text-slate-500">({i.variantLabel})</span>} × {i.qty}</span><span className="shrink-0">{inr(i.price * i.qty)}</span></li>)}</ul>
        <div className="flex justify-between text-sm"><span>Delivery</span><span>{shipping ? inr(shipping) : "Free"}</span></div>
        <div className="flex justify-between border-t border-chrome pt-3 text-lg font-bold"><span>Total</span><span>{inr(subtotal + shipping)}</span></div>
        {err && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="btn-primary w-full py-3">{busy ? "Placing order…" : "Place order"}</button>
      </aside>
    </form>
  );
}
