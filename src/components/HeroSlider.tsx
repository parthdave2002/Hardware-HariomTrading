"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { img } from "@/lib/utils";

type B = { _id: string; title: string; subtitle?: string; buttonText?: string; link?: string; image?: { url?: string } };

export default function HeroSlider({ banners, fallbackImage }: { banners: B[]; fallbackImage?: string }) {
  const [i, setI] = useState(0);
  const n = banners.length;
  useEffect(() => {
    if (n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n]);

  return (
    <section className="store-hero relative overflow-hidden bg-enamel" aria-roledescription="carousel">
      <div className="relative h-screen w-full">
        {banners.map((b, k) => (
          <div key={b._id} className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={k !== i}>
            {b.image?.url ? (
              <Image src={img(b.image.url, 1600)} alt="" fill priority={k === 0} sizes="100vw" className={`object-cover transition-transform duration-[7000ms] ease-out ${k === i ? "scale-100" : "scale-105"}`} />
            ) : fallbackImage ? (
              <Image src={img(fallbackImage, 1600)} alt="" fill priority={k === 0} sizes="100vw" className="scale-110 object-cover opacity-35 blur-[3px]" />
            ) : null}
            {!b.image?.url && fallbackImage && (
              <div aria-hidden="true" className="absolute inset-y-0 right-0 z-[3] hidden w-[48%] overflow-hidden rounded-l-[45%] bg-[#F1EFE8] lg:block">
                <Image src={img(fallbackImage, 1000)} alt="" fill sizes="48vw" className="object-contain p-12 xl:p-16" />
              </div>
            )}
            <div className={`absolute inset-0 z-[2] bg-gradient-to-r ${b.image?.url ? "from-[#243E32]/90 via-[#243E32]/55 to-[#243E32]/10" : "from-[#243E32]/90 via-[#243E32]/75 to-[#243E32]/60"}`} />
            <div className={`relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-start px-4 pt-28 sm:pt-32 lg:justify-center lg:pt-0 ${k === i ? "animate-rise" : ""}`}>
              <p className="mb-5 text-sm font-medium uppercase tracking-[0.08em] text-white/90">Fittings, with character</p>
              <h2 className="max-w-2xl text-white">{b.title}</h2>
              {b.subtitle && <p className="mt-5 max-w-md text-lg leading-[1.6] text-white/90">{b.subtitle}</p>}
              <Link href={b.link || "/products"} className="btn-primary mt-7 w-fit px-7 py-3 text-base">{b.buttonText || "Shop now"}</Link>
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button onClick={() => setI((i - 1 + n) % n)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 hover:bg-white" aria-label="Previous slide"><ChevronLeft /></button>
          <button onClick={() => setI((i + 1) % n)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 hover:bg-white" aria-label="Next slide"><ChevronRight /></button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((b, k) => <button key={b._id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-brass" : "w-2 bg-white/70"}`} />)}
          </div>
        </>
      )}
    </section>
  );
}
