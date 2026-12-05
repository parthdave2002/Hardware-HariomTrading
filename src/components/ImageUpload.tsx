"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, X } from "lucide-react";
import { uploadToCloudinary, type Asset } from "@/lib/upload-client";
import { img } from "@/lib/utils";

type Props = { folder: string; multiple?: boolean; value: Asset[] | Asset | undefined; onChange: (v: never) => void };

export default function ImageUpload({ folder, multiple, value, onChange }: Props) {
  const list: Asset[] = multiple ? ((value as Asset[]) || []) : value && (value as Asset).url ? [value as Asset] : [];
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr("");
    try {
      const up: Asset[] = [];
      for (const f of Array.from(files)) {
        if (f.size > 10 * 1024 * 1024) throw new Error(`${f.name} is larger than 10 MB`);
        up.push(await uploadToCloudinary(f, folder));
      }
      onChange((multiple ? [...list, ...up] : up[0]) as never);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
    if (ref.current) ref.current.value = "";
  }
  const remove = (i: number) => onChange((multiple ? list.filter((_, k) => k !== i) : undefined) as never);

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {list.map((a, i) => (
          <div key={a.url} className="relative h-24 w-24 overflow-hidden rounded-md border border-chrome bg-white">
            <Image src={img(a.url, 200)} alt="" fill sizes="96px" className="object-contain" />
            <button type="button" onClick={() => remove(i)} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-white p-0.5 shadow"><X size={14} /></button>
            {multiple && i === 0 && <span className="absolute bottom-0 left-0 right-0 bg-enamel text-center text-[10px] font-semibold text-ink">Main</span>}
          </div>
        ))}
        {(multiple || !list.length) && (
          <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="grid h-24 w-24 place-items-center rounded-md border-2 border-dashed border-chrome text-xs text-slate-500 hover:border-enamel hover:text-enamel">
            <span className="flex flex-col items-center gap-1"><ImagePlus size={20} />{busy ? "Uploading…" : "Add image"}</span>
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => pick(e.target.files)} />
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}
