import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";
import { Category } from "@/models/Category";
import { plain } from "@/lib/utils";
import ProductBuy from "@/components/ProductBuy";
import ProductCard from "@/components/ProductCard";

type Doc = {
  _id: string; slug: string; title: string; description?: string; images: { url: string }[];
  variants: { sku: string; finish?: string; size?: string; price: number; mrp?: number; stock: number; image?: { url: string } }[];
  specs: { key: string; value: string }[]; hsnCode?: string; category?: { _id: string; name: string; slug: string };
  subcategory?: { name: string; slug: string }; brand?: { name: string };
};

async function load(slug: string) {
  await connectDB();
  void Category; // make sure model is registered for populate
  return Product.findOne({ slug, status: "published" }).populate("category subcategory", "name slug").populate("brand", "name").lean();
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = (await load(params.slug)) as unknown as Doc | null;
  return p ? { title: p.title, description: p.description?.slice(0, 155), openGraph: { images: p.images?.[0]?.url ? [p.images[0].url] : [] } } : {};
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const raw = await load(params.slug);
  if (!raw) notFound();
  const p = plain(raw) as unknown as Doc;
  const related = plain(await Product.find({ status: "published", category: p.category?._id, slug: { $ne: p.slug } }).populate("brand", "name").limit(4).lean()) as { _id: string }[];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.title, description: p.description,
    image: p.images.map((i) => i.url), brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: Math.min(...p.variants.map((v) => v.price)), offerCount: p.variants.length },
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-2 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-3 text-[11px] text-[#829087]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-enamel">Home</Link> / {p.category && <><Link href={`/products?category=${p.category.slug}`} className="hover:text-enamel">{p.category.name}</Link> / </>}
        {p.subcategory && <><Link href={`/products?category=${p.subcategory.slug}`} className="hover:text-enamel">{p.subcategory.name}</Link> / </>}
        <span className="text-ink">{p.title}</span>
      </nav>
      <ProductBuy p={p} />

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-bold">You may also need</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{related.map((r) => <ProductCard key={r._id} p={r as never} />)}</div>
        </section>
      )}
    </div>
  );
}
