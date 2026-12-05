"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"];

export default function OrderActions({ id, status, paymentStatus }: { id: string; status: string; paymentStatus: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function update(body: object) {
    if (body && "status" in body && (body as { status: string }).status === "cancelled" && !confirm("Cancel this order? Stock will be returned.")) return;
    setBusy(true);
    await fetch(`/api/admin/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false); router.refresh();
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div><label className="label" htmlFor="st">Order status</label><select id="st" disabled={busy} className="input capitalize" value={status} onChange={(e) => update({ status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div><label className="label" htmlFor="ps">Payment status</label><select id="ps" disabled={busy} className="input capitalize" value={paymentStatus} onChange={(e) => update({ paymentStatus: e.target.value })}>{["pending", "paid", "failed", "refunded"].map((s) => <option key={s}>{s}</option>)}</select></div>
    </div>
  );
}
