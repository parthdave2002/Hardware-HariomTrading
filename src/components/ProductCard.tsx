import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { img, inr } from "@/lib/utils";
import { FINISHES } from "@/lib/store";

type P = {
  slug: string; title: string; images?: { url: string }[];
  variants: { price: number; mrp?: number; finish?: string }[];
};

export default function ProductCard({ p }: { p: P }) {
  const min = Math.min(...p.variants.map((v) => v.price));
  const best = p.variants.find((v) => v.price === min);
  const finishes = Array.from(new Set(p.variants.map((v) => v.finish).filter((finish): finish is string => Boolean(finish))));
  return (
    <Link href={`/product/${p.slug}`} className="group block min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#f0efeb]">
        <Image src={img(p.images?.[0]?.url, 600)} alt={p.title} fill sizes="(max-width:768px) 50vw, (max-width:1280px) 33vw, 25vw" className="object-contain transition-transform duration-500 group-hover:scale-[1.035]" />
      </div>
      <div className="pt-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-normal leading-snug text-ink transition-colors group-hover:text-enamel-dark sm:text-[15px]">{p.title}</h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-medium text-ink">{p.variants.length > 1 ? "From " : ""}{inr(min)}</span>
          {best?.mrp && best.mrp > min && <span className="text-xs text-slate-400 line-through">{inr(best.mrp)}</span>}
        </div>
        <div className="mt-2 flex min-h-6 items-center justify-between gap-2">
          {finishes.length > 0 ? (
            <span className="flex items-center gap-1.5" role="img" aria-label={`Available finishes: ${finishes.join(", ")}`}>
              {finishes.slice(0, 4).map((finish) => {
                const color = FINISHES.find((option) => option.name.toLowerCase() === finish.toLowerCase())?.color ?? "#c9c7bf";
                return <span key={finish} title={finish} className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: color }} />;
              })}
              {finishes.length > 1 && <span className="ml-1 text-[10px] text-slate-500">{finishes.length} finishes</span>}
            </span>
          ) : <span />}
          <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#edf1ed] text-enamel-dark transition group-hover:bg-enamel group-hover:text-white">
            <ArrowUpRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
