import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Product } from "@/models/Product";
import { Order } from "@/models/Order";
import { nextSeq } from "@/models/Counter";

const schema = z.object({
  items: z.array(z.object({ productId: z.string(), sku: z.string(), qty: z.number().int().min(1).max(100) })).min(1),
  address: z.object({
    name: z.string().min(2),
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
    gstin: z.string().optional(),
  }),
  paymentMethod: z.enum(["cod"]).default("cod"), // add "online" when Razorpay is wired in
});

const FREE_SHIPPING_ABOVE = 5000;
const SHIPPING_FEE = 99;

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please log in to place an order" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { items, address, paymentMethod } = parsed.data;

  await connectDB();

  // 1. Re-price everything on the server. Never trust prices from the browser.
  const lines = [];
  for (const it of items) {
    const p = await Product.findOne({ _id: it.productId, status: "published" });
    const v = p?.variants.find((x: { sku: string }) => x.sku === it.sku);
    if (!p || !v) return NextResponse.json({ error: "An item in your cart is no longer available" }, { status: 400 });
    lines.push({ p, v, qty: it.qty });
  }

  // 2. Reserve stock atomically so two buyers can't take the last unit.
  const reserved: { id: unknown; sku: string; qty: number }[] = [];
  for (const l of lines) {
    const r = await Product.updateOne(
      { _id: l.p._id, variants: { $elemMatch: { sku: l.v.sku, stock: { $gte: l.qty } } } },
      { $inc: { "variants.$.stock": -l.qty } }
    );
    if (!r.modifiedCount) {
      for (const x of reserved) await Product.updateOne({ _id: x.id, "variants.sku": x.sku }, { $inc: { "variants.$.stock": x.qty } });
      return NextResponse.json({ error: `Only limited stock left for ${l.p.title}. Please reduce the quantity.` }, { status: 409 });
    }
    reserved.push({ id: l.p._id, sku: l.v.sku, qty: l.qty });
  }

  // 3. Totals. Prices are GST-inclusive, so tax is the part of the price that is GST.
  let subtotal = 0, tax = 0;
  const orderItems = lines.map(({ p, v, qty }) => {
    const lineTotal = v.price * qty;
    subtotal += lineTotal;
    tax += lineTotal - lineTotal / (1 + (p.gstRate || 0) / 100);
    return {
      product: p._id, title: p.title, image: p.images?.[0]?.url, sku: v.sku,
      variantLabel: [v.finish, v.size].filter(Boolean).join(" / "),
      hsnCode: p.hsnCode, gstRate: p.gstRate, price: v.price, qty,
    };
  });
  const shipping = subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  const seq = await nextSeq("order");
  const inv = await nextSeq("invoice");
  const year = new Date().getFullYear();

  const order = await Order.create({
    orderNo: `ORD-${year}-${String(seq).padStart(5, "0")}`,
    invoiceNo: `INV-${year}-${String(inv).padStart(5, "0")}`,
    user: session.id,
    items: orderItems,
    address,
    payment: { method: paymentMethod, status: "pending" },
    totals: { subtotal, tax: Math.round(tax * 100) / 100, shipping, total },
  });

  return NextResponse.json({ id: String(order._id), orderNo: order.orderNo }, { status: 201 });
}
