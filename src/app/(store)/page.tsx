import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Droplets, FileText, Headset, PackageCheck, ShieldCheck } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Banner } from "@/models/Banner";
import { Brand } from "@/models/Brand";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { img, plain } from "@/lib/utils";
import { FINISHES, STORE } from "@/lib/store";
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import FAQSection from "@/components/FaqSection";
import TestimonialSection from "@/components/Testimonial";

export const metadata = { title: STORE.name };

export default async function Home() {
  await connectDB();
  const [banners, cats, featured, latest, brandRows] = await Promise.all([
    Banner.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
    Category.find({ isActive: true, parent: null }).sort({ sortOrder: 1 }).limit(8).lean(),
    Product.find({ status: "published", featured: true }).populate("brand", "name").limit(8).lean(),
    Product.find({ status: "published" }).populate("brand", "name").sort({ createdAt: -1 }).limit(8).lean(),
    Brand.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);
  const hero = plain(banners) as never[];
  const categories = plain(cats) as { _id: string; name: string; slug: string; image?: { url?: string } }[];
  const arrivals = plain(latest) as never[];
  const trending = plain(featured) as never[];
  const companies = plain(brandRows) as { _id: string; name: string; slug: string; image?: { url?: string } }[];
  const leadProduct = (trending.length ? trending : arrivals)[0] as { slug: string; title: string; images?: { url?: string }[] } | undefined;

  return (
    <>
      {hero.length > 0 ? (
        <HeroSlider banners={hero} fallbackImage={leadProduct?.images?.[0]?.url} />
      ) : (
        <section className="store-hero relative isolate overflow-hidden bg-enamel text-white">
          <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border-[80px] border-white/[0.035]" />
            <div className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full border border-white/[0.08]" />
          </div>
          <div className="mx-auto grid min-h-[760px] max-w-7xl items-center gap-10 px-4 py-28 sm:py-32 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
            <div className="animate-rise">
          <p className="mb-5 text-sm font-medium uppercase tracking-[0.08em] text-white/90">
            Thoughtful hardware for every room
          </p>
          <h1 className="max-w-2xl text-white">
            Make room for better details.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-[1.6] text-white/90">
            Discover considered bathroom fittings and everyday hardware, chosen to bring lasting style and function to your space.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/products" className="btn-primary rounded-full px-7 py-3">
              Explore the collection <ArrowRight size={17} />
            </Link>
            <Link href="/about" className="btn-ghost rounded-full border-white/25 bg-white/10 px-7 py-3 text-white hover:bg-white/15 hover:text-white">
              Get to know us
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/80">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-[#D2A18B]" /> Genuine brands</span>
            <span className="inline-flex items-center gap-2"><PackageCheck size={17} className="text-[#D2A18B]" /> Carefully packed</span>
          </div>
            </div>

            <div className="relative mx-auto w-full max-w-[540px] animate-rise lg:justify-self-end" style={{ animationDelay: "120ms" }}>
          <div className="relative aspect-[1.05/1] overflow-hidden rounded-[2rem] border border-white/70 bg-gradient-to-br from-[#F5F3ED] to-[#D9DED4] p-5 shadow-[0_30px_90px_-40px_rgba(0,0,0,0.5)] sm:p-8">
            <div aria-hidden="true" className="absolute -right-8 -top-10 h-48 w-48 rounded-full border-[36px] border-[#98563D]/15" />
            <div aria-hidden="true" className="absolute -bottom-20 -left-12 h-60 w-60 rounded-full bg-[#243E32]/[0.06]" />
            <div className="absolute left-6 top-6 z-10 inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-2 text-xs font-semibold text-ink shadow-sm backdrop-blur sm:left-8 sm:top-8">
              <span className="h-2 w-2 rounded-full bg-brass" /> Made for everyday living
            </div>
            <div className="relative z-[1] grid h-full place-items-center">
              {leadProduct?.images?.[0]?.url ? (
                <Image
                  src={img(leadProduct.images[0].url, 800)}
                  alt={leadProduct.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 45vw"
                  className="animate-float object-contain p-8 pt-14 sm:p-12 sm:pt-16"
                />
              ) : (
                <div className="animate-float text-center">
                  <div className="mx-auto grid h-40 w-40 place-items-center rounded-full border border-white/80 bg-white/60 text-enamel-dark shadow-inner sm:h-52 sm:w-52">
                    <Droplets size={82} strokeWidth={1.2} />
                  </div>
                  <p className="mt-5 font-display text-xl font-bold text-ink">A considered finishing touch</p>
                </div>
              )}
            </div>
            {leadProduct && (
              <Link href={`/product/${leadProduct.slug}`} className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/90 p-4 shadow-lg backdrop-blur transition-transform hover:-translate-y-1 sm:bottom-6 sm:left-6 sm:right-6">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-enamel-dark">A little inspiration</p>
                  <p className="mt-1 truncate text-sm font-semibold text-ink">{leadProduct.title}</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-enamel text-white"><ArrowRight size={18} /></span>
              </Link>
            )}
          </div>
          <div aria-hidden="true" className="absolute -bottom-5 -right-4 -z-10 h-32 w-32 rounded-full border-[18px] border-brass/30 sm:-right-8" />
            </div>
          </div>
          <div className="mx-auto max-w-7xl px-4 pb-7 text-[11px] font-medium tracking-wide text-white/60">
            <span className="text-white">HOME</span><span className="mx-2">/</span> HARDWARE, WITH A LITTLE MORE HEART
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section id="collections" className="bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.08em] text-enamel-dark">Find your starting point</p>
                <h2 className="mt-5 max-w-xl font-display text-5xl font-normal leading-[1.02] tracking-[-0.05em] text-enamel-dark sm:text-6xl lg:text-7xl">
                  Room for<br />what matters.
                </h2>
              </div>
              <Link href="/products" className="btn-ghost mb-1 rounded-full border-enamel-dark/50 px-7 py-3 text-base font-normal text-enamel-dark hover:bg-enamel-light">
                Explore all products <ArrowRight size={17} />
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-2 items-start gap-4 sm:gap-6 lg:grid-cols-4">
              {categories.slice(0, 4).map((c, index) => (
                <Link
                  key={c._id}
                  href={`/products?category=${c.slug}`}
                  className={`group relative aspect-[4/5] overflow-hidden rounded-xl bg-[#E8E7E0] shadow-sm ${index === 1 ? "lg:mt-20" : index === 2 ? "lg:mt-10" : ""}`}
                >
                  <Image src={img(c.image?.url, 700)} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#202820]/65 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 sm:p-5">
                    <span className="font-body text-xl font-medium text-white sm:text-2xl">{c.name}</span>
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-enamel-dark transition-transform group-hover:rotate-45">
                      <ArrowRight size={18} />
                    </span>
                  </div>
                </Link>
              ))}
              {categories.length < 4 && (
                <Link href="/products" className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-xl bg-enamel p-5 text-white sm:p-6">
                  <span className="text-sm uppercase tracking-[0.08em] text-white/75">The full collection</span>
                  <span>
                    <span className="block font-display text-2xl font-normal leading-tight sm:text-3xl">Find the right finishing touch.</span>
                    <span className="mt-5 grid h-10 w-10 place-items-center rounded-full bg-white text-enamel-dark transition-transform group-hover:translate-x-1">
                      <ArrowRight size={18} />
                    </span>
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {arrivals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.08em] text-enamel-dark">Fresh from the collection</p>
              <h2 className="mt-4 font-display text-4xl font-normal tracking-[-0.045em] text-enamel-dark sm:text-5xl">New arrivals</h2>
            </div>
            <Link href="/products?sort=new" className="group inline-flex items-center gap-2 pb-1 text-sm font-medium text-enamel-dark">
              Explore new arrivals <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-9 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{arrivals.slice(0, 4).map((p: { _id: string }, index: number) => <div key={p._id} className="animate-rise" style={{ animationDelay: `${index * 70}ms` }}><ProductCard p={p as never} /></div>)}</div>
        </section>
      )}


        {companies.length > 0 && (
        <section className="border-y border-chrome/60 bg-[#f7f6f2] py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-8 text-center sm:mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Our partners</p>
              <h2 className="mt-3 font-display text-3xl font-normal tracking-[-0.04em] text-enamel-dark sm:text-4xl">Brands we work with</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
              {companies.map((company, index) => (
                <Link
                  key={company._id}
                  href={`/products?brand=${encodeURIComponent(company.slug)}`}
                  className="animate-rise group flex min-h-28 flex-col items-center justify-center rounded-2xl border border-[#e9e5df] bg-white px-4 py-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#d8c0b5] hover:shadow-md"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  {company.image?.url && (
                    <span className="relative mb-3 h-12 w-full">
                      <Image
                        src={img(company.image.url, 300)}
                        alt={`${company.name} logo`}
                        fill
                        sizes="(max-width: 640px) 40vw, (max-width: 1280px) 25vw, 16vw"
                        className="object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </span>
                  )}
                  <span className="text-sm font-semibold text-ink transition-colors group-hover:text-enamel-dark sm:text-base">{company.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {trending.length > 0 && (
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.08em] text-enamel-dark">Trending products in many categories</p>
                <h2 className="mt-4 font-display text-4xl font-normal tracking-[-0.045em] text-enamel-dark sm:text-5xl">Trending items</h2>
              </div>
              <Link href="/products" className="group inline-flex items-center gap-2 pb-1 text-sm font-medium text-enamel-dark">
                Explore all pieces <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-9 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{trending.slice(0, 4).map((p: { _id: string }, index: number) => <div key={p._id} className="animate-rise" style={{ animationDelay: `${index * 70}ms` }}><ProductCard p={p as never} /></div>)}</div>
          </div>
        </section>
      )}

      

      <section className="relative isolate overflow-hidden bg-[#f7f6f2] py-14 sm:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border-[54px] border-enamel/[0.035]" />
        <div className="relative mx-auto max-w-[1920px] px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">A better way to shop hardware</p>
              <h2 className="mt-3 font-display text-3xl font-normal tracking-[-0.04em] text-enamel-dark sm:text-4xl">The details are taken care of.</h2>
            </div>
            <span aria-hidden="true" className="mb-1 hidden h-px w-24 bg-brass/50 sm:block" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {[
              [ShieldCheck, "Genuine brands", "Sourced directly from manufacturers"],
              [FileText, "GST invoice", "Input credit for contractors and builders"],
              [PackageCheck, "Secure packing", "Chrome and ceramic ship cushioned"],
              [Headset, "Bulk and dealer pricing", "Call us for project quantities"],
            ].map(([Icon, t, d], index) => {
              const I = Icon as typeof ShieldCheck;
              return (
                <div
                  key={t as string}
                  className="group relative flex min-h-40 overflow-hidden rounded-2xl border border-[#e9e5df] bg-white p-5 shadow-[0_8px_24px_rgba(36,62,50,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#d8c0b5] hover:shadow-[0_18px_36px_rgba(36,62,50,0.11)] sm:gap-5 sm:p-6"
                  style={{ animation: `rise-in 700ms cubic-bezier(0.2, 0.7, 0.2, 1) ${index * 100}ms both` }}
                >
                  <span aria-hidden="true" className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#dec6bd]/20 transition-transform duration-500 group-hover:scale-150" />
                  <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] origin-left scale-x-0 rounded-full bg-brass transition-transform duration-500 group-hover:scale-x-100" />
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#dec6bd] text-enamel-dark transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110 sm:h-16 sm:w-16">
                    <I size={26} strokeWidth={1.8} />
                  </span>
                  <div className="relative self-center">
                    <p className="text-lg font-semibold leading-tight text-ink sm:text-xl">{t as string}</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">{d as string}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

    
      {/* <section className="mx-auto max-w-7xl px-4 py-20 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.08em] text-enamel-dark">Finishing touches</p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[-0.045em] text-enamel-dark sm:text-5xl">Find your finish</h2>
          </div>
          <Link href="/products" className="group inline-flex items-center gap-2 pb-1 text-sm font-medium text-enamel-dark">
            Browse all finishes <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {FINISHES.map((f) => (
            <Link key={f.name} href={`/products?finish=${encodeURIComponent(f.name)}`} className="card lift-card group flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-black/10 shadow-inner transition-transform duration-300 group-hover:scale-110" style={{ background: `radial-gradient(circle at 30% 30%, #fff8 0%, transparent 45%), ${f.color}` }}>
                <span className="sr-only">{f.name} finish swatch</span>
              </span>
              <span className="font-semibold leading-tight group-hover:text-enamel-dark">{f.name}</span>
            </Link>
          ))}
        </div>
      </section> */}

      <FAQSection />
      <TestimonialSection />
    </>
  );
}
