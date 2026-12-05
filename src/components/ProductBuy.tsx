"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Minus, Plus, Ruler } from "lucide-react";
import { img, inr } from "@/lib/utils";
import { useCart } from "./CartProvider";

type V = { sku: string; finish?: string; size?: string; price: number; mrp?: number; stock: number; image?: { url: string } };
type Spec = { key: string; value: string };
type P = {
  _id: string;
  slug: string;
  title: string;
  description?: string;
  images: { url: string }[];
  variants: V[];
  specs: Spec[];
  hsnCode?: string;
  category?: { name: string };
  subcategory?: { name: string };
  brand?: { name: string };
};

function finishColor(finish?: string) {
  const value = finish?.toLowerCase() ?? "";
  if (value.includes("black")) return "#292b29";
  if (value.includes("white")) return "#f7f6f1";
  if (value.includes("chrome") || value.includes("silver") || value.includes("steel")) return "#bfc9c7";
  if (value.includes("brass") || value.includes("gold")) return "#b99a61";
  if (value.includes("bronze") || value.includes("copper")) return "#98644d";
  if (value.includes("oak") || value.includes("wood") || value.includes("beige") || value.includes("ivory")) return "#c9b99c";
  return "#c9c7bf";
}

export default function ProductBuy({ p }: { p: P }) {
  const { add } = useCart();
  const [vi, setVi] = useState(Math.max(0, p.variants.findIndex((v) => v.stock > 0)));
  const [ii, setIi] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = p.variants[vi];
  const label = [v.finish, v.size].filter(Boolean).join(" / ");
  const off = v.mrp && v.mrp > v.price ? Math.round(((v.mrp - v.price) / v.mrp) * 100) : 0;
  const dimensions = (p.specs ?? []).filter((spec) => /(width|depth|height|length|diameter|dimension)/i.test(spec.key)).slice(0, 4);
  const displaySpecs = dimensions.length > 0 ? dimensions : (p.specs ?? []).slice(0, 4);
  const specCardTitle = dimensions.length > 0 ? "Dimensions" : "Product specifications";
  const detailSpecs = (p.specs ?? []).filter((spec) => !displaySpecs.includes(spec));
  const finishOnly = p.variants.length > 1 && p.variants.every((variant) => variant.finish && !variant.size);
  const finishes = finishOnly
    ? p.variants.map((variant, index) => ({ variant, index })).filter(({ variant }, index, all) =>
        all.findIndex(({ variant: other }) => other.finish === variant.finish) === index)
    : [];
  const shortDescription = p.description?.trim();
  const images = v.image ? [v.image, ...p.images.filter((image) => image.url !== v.image?.url)] : p.images;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.95fr)] lg:gap-10 xl:gap-16">
      <div className="min-w-0">
        <div className="relative aspect-square overflow-hidden rounded-[18px] bg-[#f0efeb]">
          <Image src={img(images[ii]?.url, 1200)} alt={p.title} fill priority sizes="(max-width:1024px) 100vw, 58vw" className="object-contain p-4 sm:p-8" />
        </div>
        {images.length > 1 && (
          <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
            {images.map((im, k) => (
              <button key={k} onClick={() => setIi(k)} aria-label={`Show product image ${k + 1}`} aria-pressed={k === ii} className={`relative h-[70px] w-[70px] shrink-0 overflow-hidden rounded-lg border bg-[#f0efeb] transition ${k === ii ? "border-enamel ring-1 ring-enamel" : "border-transparent hover:border-chrome"}`}>
                <Image src={img(im.url, 180)} alt="" fill sizes="70px" className="object-contain p-1" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0 lg:pt-0.5">
        {(p.brand?.name || p.category?.name) && (
          <p className="mb-3 text-xs font-medium tracking-wide text-[#718078]">
            {[p.brand?.name, p.category?.name].filter(Boolean).join(" · ")}
          </p>
        )}
        <h1 className="font-display text-[36px] font-normal leading-[1.04] tracking-[-0.05em] text-enamel-dark sm:text-[44px]">{p.title}</h1>

        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-xl font-medium text-enamel-dark">{inr(v.price)}</span>
          {v.mrp && v.mrp > v.price && <><span className="text-sm text-slate-400 line-through">{inr(v.mrp)}</span><span className="text-sm font-medium text-green-800">{off}% off</span></>}
        </div>
        <p className="mt-1 text-xs text-slate-500">Inclusive of GST</p>
        {shortDescription && <p className="mt-4 max-w-md text-sm leading-6 text-[#68736d]">{shortDescription}</p>}

        {finishes.length > 0 ? (
          <div className="mt-5">
            <p className="mb-2 text-xs text-[#68736d]">Finish: <span className="font-medium text-enamel-dark">{label || "Select a finish"}</span></p>
            <div className="flex flex-wrap items-center gap-2.5">
              {finishes.map(({ variant, index }) => (
                <button key={variant.sku} type="button" onClick={() => { setVi(index); setIi(0); setQty(1); }} disabled={variant.stock < 1}
                  aria-label={`Select ${variant.finish} finish`} aria-pressed={variant.finish === v.finish}
                  className={`grid h-8 w-8 place-items-center rounded-full border transition ${variant.finish === v.finish ? "border-enamel ring-1 ring-enamel ring-offset-2" : "border-transparent hover:border-chrome"} disabled:cursor-not-allowed disabled:opacity-40`}>
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: finishColor(variant.finish) }} />
                </button>
              ))}
            </div>
          </div>
        ) : p.variants.length > 1 ? (
          <div className="mt-5">
            <p className="mb-2 text-xs text-[#68736d]">Choose option: <span className="font-medium text-enamel-dark">{label}</span></p>
            <div className="flex flex-wrap gap-2">
              {p.variants.map((x, k) => (
                <button key={x.sku} type="button" onClick={() => { setVi(k); setIi(0); setQty(1); }} disabled={x.stock < 1} aria-pressed={k === vi}
                  className={`rounded-full border px-3 py-2 text-xs transition ${k === vi ? "border-enamel bg-enamel-light font-medium text-enamel" : "border-chrome bg-white hover:border-enamel"} disabled:cursor-not-allowed disabled:text-slate-400 disabled:line-through`}>
                  {[x.finish, x.size].filter(Boolean).join(" / ") || x.sku}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          <div className="flex h-11 shrink-0 items-center overflow-hidden rounded-full border border-chrome bg-white">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-full w-9 place-items-center text-slate-500 transition hover:bg-[#f5f5f1]" aria-label="Decrease quantity"><Minus size={13} /></button>
            <span className="w-7 text-center text-xs" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty(Math.min(v.stock || 1, qty + 1))} className="grid h-full w-9 place-items-center text-slate-500 transition hover:bg-[#f5f5f1]" aria-label="Increase quantity"><Plus size={13} /></button>
          </div>
          <button type="button" disabled={v.stock < 1} className="btn-primary h-11 flex-1 rounded-full text-xs font-semibold"
            onClick={() => {
              add({ productId: p._id, sku: v.sku, slug: p.slug, title: p.title, image: images[ii]?.url, variantLabel: label, price: v.price, mrp: v.mrp, qty });
              setAdded(true); setTimeout(() => setAdded(false), 1800);
            }}>
            {added ? <><Check size={16} /> Added to cart</> : "Add to cart"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className={v.stock > 0 ? "text-green-800" : "text-red-700"}>{v.stock > 0 ? (v.stock < 5 ? `Only ${v.stock} left` : "In stock") : "Out of stock"}</span>
          <span>SKU {v.sku}</span>
        </div>

        {displaySpecs.length > 0 && (
          <section aria-labelledby="product-dimensions" className="mt-5 rounded-[14px] border border-chrome bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="product-dimensions" className="text-xs font-medium text-enamel-dark">{specCardTitle}</h2>
              <Ruler size={15} strokeWidth={1.5} className="text-[#829087]" aria-hidden="true" />
            </div>
            <dl className="grid grid-cols-2">
              {displaySpecs.map((spec, index) => (
                <div key={spec.key} className={`min-w-0 px-2 py-2 ${index % 2 === 0 ? "border-r border-chrome" : ""} ${index > 1 ? "border-t border-chrome" : ""}`}>
                  <dt className="text-[11px] text-[#829087]">{spec.key}</dt>
                  <dd className="mt-1 break-words font-display text-xl leading-tight text-enamel-dark">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <details className="group mt-3 rounded-[14px] border border-chrome bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-medium text-enamel-dark [&::-webkit-details-marker]:hidden">
            Product details &amp; care
            <Plus size={15} className="text-[#829087] transition-transform group-open:rotate-45" aria-hidden="true" />
          </summary>
          <div className="border-t border-chrome px-4 py-3 text-xs leading-5 text-[#68736d]">
            {p.description && <p className="whitespace-pre-line">{p.description}</p>}
            {detailSpecs.length > 0 && (
              <dl className={p.description ? "mt-3 space-y-1.5" : "space-y-1.5"}>
                {detailSpecs.map((spec) => <div key={spec.key} className="flex gap-2"><dt className="font-medium text-enamel-dark">{spec.key}:</dt><dd>{spec.value}</dd></div>)}
              </dl>
            )}
            {p.hsnCode && <p className="mt-2">HSN code: {p.hsnCode}</p>}
            {!p.description && detailSpecs.length === 0 && !p.hsnCode && <p>Product details have not been added yet.</p>}
            <Link href="/cart" className="mt-3 inline-block font-medium text-enamel-dark underline underline-offset-2">View your cart</Link>
          </div>
        </details>
      </div>
    </div>
  );
}
