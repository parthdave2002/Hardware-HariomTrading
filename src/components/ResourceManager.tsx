"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Pencil, Trash2, Plus } from "lucide-react";
import ImageUpload from "./ImageUpload";
import { img } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Field = {
  name: string; label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "image" | "select";
  required?: boolean; folder?: string; optionsFrom?: string; onlyTopLevel?: boolean; help?: string;
};
export type Column = { key: string; label: string; type?: "text" | "image" | "bool" | "ref"; refFrom?: string };

export default function ResourceManager({ title, endpoint, fields, columns, noun }: { title: string; endpoint: string; fields: Field[]; columns: Column[]; noun: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [lookups, setLookups] = useState<Record<string, any[]>>({});
  const [form, setForm] = useState<any | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/${endpoint}`).then((x) => x.json());
    setRows(r); setLoading(false);
    const need = new Set<string>([...fields.filter((f) => f.optionsFrom).map((f) => f.optionsFrom!), ...columns.filter((c) => c.refFrom).map((c) => c.refFrom!)]);
    const out: Record<string, any[]> = {};
    for (const n of need) out[n] = n === endpoint ? r : await fetch(`/api/admin/${n}`).then((x) => x.json());
    setLookups(out);
  }, [endpoint, fields, columns]);
  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const { _id, ...data } = form;
    const res = await fetch(`/api/admin/${endpoint}${_id ? `/${_id}` : ""}`, { method: _id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const j = await res.json();
    if (!res.ok) return setErr(j.error);
    setForm(null); load();
  }
  async function del(id: string) {
    if (!confirm(`Delete this ${noun}? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/${endpoint}/${id}`, { method: "DELETE" });
    if (!res.ok) alert((await res.json()).error);
    load();
  }
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const cell = (r: any, c: Column) => {
    const v = r[c.key];
    if (c.type === "image") return v?.url ? <span className="relative block h-10 w-14 overflow-hidden rounded bg-porcelain"><Image src={img(v.url, 120)} alt="" fill sizes="56px" className="object-cover" /></span> : <span className="text-slate-400">-</span>;
    if (c.type === "bool") return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${v ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-600"}`}>{v ? "Active" : "Hidden"}</span>;
    if (c.type === "ref") return lookups[c.refFrom!]?.find((x) => x._id === v)?.name || <span className="text-slate-400">-</span>;
    return v ?? "-";
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{title}</h1>
        <button className="btn-primary" onClick={() => { setErr(""); setForm(Object.fromEntries(fields.map((f) => [f.name, f.type === "checkbox" ? true : f.type === "number" ? 0 : ""]))); }}><Plus size={16} /> Add {noun}</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-chrome bg-porcelain text-slate-600"><tr>{columns.map((c) => <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>)}<th className="w-24" /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} className="border-b border-chrome/50 last:border-0">
                {columns.map((c) => <td key={c.key} className="px-4 py-2.5">{cell(r, c)}</td>)}
                <td className="px-4 py-2.5"><div className="flex justify-end gap-1">
                  <button aria-label="Edit" className="rounded p-1.5 hover:bg-enamel-light" onClick={() => { setErr(""); setForm({ ...r }); }}><Pencil size={16} /></button>
                  <button aria-label="Delete" className="rounded p-1.5 text-red-700 hover:bg-red-50" onClick={() => del(r._id)}><Trash2 size={16} /></button>
                </div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={columns.length + 1} className="px-4 py-12 text-center text-slate-500">{loading ? "Loading…" : `No ${noun}s yet. Add your first one.`}</td></tr>}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label={`${form._id ? "Edit" : "Add"} ${noun}`}>
          <form onSubmit={save} className="card w-full max-w-lg space-y-4 p-6">
            <h2 className="text-lg font-bold">{form._id ? "Edit" : "Add"} {noun}</h2>
            {fields.map((f) => (
              <div key={f.name}>
                {f.type !== "checkbox" && <label className="label" htmlFor={f.name}>{f.label}</label>}
                {f.type === "text" && <input id={f.name} className="input" required={f.required} value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />}
                {f.type === "number" && <input id={f.name} type="number" className="input" value={form[f.name] ?? 0} onChange={(e) => set(f.name, Number(e.target.value))} />}
                {f.type === "textarea" && <textarea id={f.name} rows={3} className="input" value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />}
                {f.type === "checkbox" && <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={!!form[f.name]} onChange={(e) => set(f.name, e.target.checked)} /> {f.label}</label>}
                {f.type === "image" && <ImageUpload folder={f.folder || "products"} value={form[f.name]} onChange={(v) => set(f.name, v)} />}
                {f.type === "select" && (
                  <select id={f.name} className="input" value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                    <option value="">None</option>
                    {(lookups[f.optionsFrom!] || []).filter((o) => o._id !== form._id && (!f.onlyTopLevel || !o.parent)).map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
                  </select>
                )}
                {f.help && <p className="mt-1 text-xs text-slate-500">{f.help}</p>}
              </div>
            ))}
            {err && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary">Save {noun}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
