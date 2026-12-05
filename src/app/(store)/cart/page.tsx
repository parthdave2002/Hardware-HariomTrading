"use client";
import Link from "next/link";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { img, inr } from "@/lib/utils";
import { useCart } from "@/components/CartProvider";

export default function CartPage() {
  const { items, subtotal, setQty, remove, ready } = useCart();
  const shipping = subtotal >= 5000 || !items.length ? 0 : 99;

  if (!ready) return <div className="mx-auto max-w-7xl px-4 py-16">Loading cart…</div>;
  if (!items.length)
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-slate-600">Add fittings to your cart. You only need an account when you check out.</p>
        <Link href="/products" className="btn-primary mt-6">Browse products</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Your cart</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.productId + i.sku} className="card flex gap-4 p-4">
              <Link href={`/product/${i.slug}`} className="relative h-24 w-24 shrink-0 rounded bg-white"><Image src={img(i.image, 200)} alt={i.title} fill sizes="96px" className="object-contain" /></Link>
              <div className="flex-1">
                <Link href={`/product/${i.slug}`} className="font-semibold hover:text-enamel">{i.title}</Link>
                {i.variantLabel && <p className="text-sm text-slate-500">{i.variantLabel}</p>}
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex items-center rounded-md border border-chrome">
                    <button className="px-2.5 py-1" onClick={() => setQty(i.productId, i.sku, i.qty - 1)} aria-label="Decrease">−</button>
                    <span className="w-8 text-center text-sm">{i.qty}</span>
                    <button className="px-2.5 py-1" onClick={() => setQty(i.productId, i.sku, i.qty + 1)} aria-label="Increase">+</button>
                  </div>
                  <button onClick={() => remove(i.productId, i.sku)} className="flex items-center gap-1 text-sm text-red-700 hover:underline"><Trash2 size={15} /> Remove</button>
                </div>
              </div>
              <p className="font-bold">{inr(i.price * i.qty)}</p>
            </li>
          ))}
        </ul>
        <aside className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-bold">Order summary</h2>
          <div className="flex justify-between text-sm"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
          <div className="flex justify-between text-sm"><span>Delivery</span><span>{shipping ? inr(shipping) : "Free"}</span></div>
          <div className="flex justify-between border-t border-chrome pt-3 text-lg font-bold"><span>Total</span><span>{inr(subtotal + shipping)}</span></div>
          <p className="text-xs text-slate-500">Prices include GST. Final stock and price are confirmed at checkout.</p>
          <Link href="/checkout" className="btn-primary w-full py-3">Proceed to checkout</Link>
        </aside>
      </div>
    </div>
  );
}
