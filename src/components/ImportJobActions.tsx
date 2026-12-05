"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ImportJobActions({ id }: { id: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function publish() {
    const j = await fetch(`/api/admin/import/${id}/publish`, { method: "POST" }).then((r) => r.json());
    setMsg(`${j.published} published. ${j.remaining} still need a category or price.`);
    router.refresh();
  }
  async function discard() {
    if (!confirm("Delete all draft products from this import?")) return;
    await fetch(`/api/admin/import/${id}/publish`, { method: "DELETE" });
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn-primary py-1.5" onClick={publish}>Publish ready drafts</button>
      <button className="btn-danger py-1.5" onClick={discard}>Discard drafts</button>
      {msg && <span role="status" className="text-sm text-slate-600">{msg}</span>}
    </div>
  );
}
