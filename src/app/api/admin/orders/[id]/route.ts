import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";

const FLOW = ["placed", "confirmed", "shipped", "delivered", "cancelled"];

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  const { status, paymentStatus } = await req.json();
  const order = await Order.findById(params.id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (status) {
    if (!FLOW.includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    // Return stock when an order is cancelled
    if (status === "cancelled" && order.status !== "cancelled") {
      for (const it of order.items)
        await Product.updateOne({ _id: it.product, "variants.sku": it.sku }, { $inc: { "variants.$.stock": it.qty } });
    }
    order.status = status;
    if (status === "delivered" && order.payment.method === "cod") order.payment.status = "paid";
  }
  if (paymentStatus) order.payment.status = paymentStatus;
  await order.save();
  return NextResponse.json(order);
}
