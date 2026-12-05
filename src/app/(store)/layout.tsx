import Link from "next/link";
import { FaBars, FaChevronDown, FaMagnifyingGlass, FaUser, FaWhatsapp } from "react-icons/fa6";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { getSession } from "@/lib/auth";
import { STORE } from "@/lib/store";
import { plain } from "@/lib/utils";
import CartLink from "@/components/CartLink";
import LogoutButton from "@/components/LogoutButton";
import StoreHeader from "@/components/StoreHeader";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  await connectDB();
  const [cats, session] = await Promise.all([Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(), getSession()]);
  const all = plain(cats) as { _id: string; name: string; slug: string; parent?: string | null }[];
  const tops = all.filter((c) => !c.parent);
  const whatsappNumber = STORE.phone.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi ${STORE.name}, I would like to know more about your products.`)}`;

  return (
    <>
      <StoreHeader>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 md:gap-6">
          <details className="store-menu group relative md:hidden">
            <summary aria-label="Open shop navigation" className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-full transition hover:bg-enamel-light [&::-webkit-details-marker]:hidden">
              <FaBars size={18} />
            </summary>
            <div className="absolute left-0 top-full z-[60] mt-2 max-h-[70vh] w-64 overflow-y-auto rounded-2xl border border-chrome bg-white p-3 shadow-xl">
              <Link href="/" className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-enamel-light">Home</Link>
              <Link href="/about" className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-enamel-light">About us</Link>
              <Link href="/faq" className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-enamel-light">FAQs</Link>
              <Link href="/contact" className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-enamel-light">Contact us</Link>
              {tops.map((c) => {
                const subs = all.filter((s) => s.parent === c._id);
                return (
                  <div key={c._id}>
                    <Link href={`/products?category=${c.slug}`} className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-enamel-light">{c.name}</Link>
                    {subs.map((s) => <Link key={s._id} href={`/products?category=${s.slug}`} className="block rounded-lg py-2 pl-6 pr-3 text-sm text-slate-600 hover:bg-enamel-light hover:text-enamel-dark">{s.name}</Link>)}
                  </div>
                );
              })}
            </div>
          </details>
          <Link href="/" className="store-logo shrink-0 whitespace-nowrap font-body text-[18px] font-normal tracking-[-0.04em] text-ink md:text-[28px]">
            {STORE.name}
          </Link>
          <div className="store-search-form hidden flex-1 justify-center px-4 md:flex">
            <form action="/products" className="relative w-full max-w-xl">
              <FaMagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input name="q" placeholder="Search products, finishes and brands" className="w-full rounded-full border border-chrome bg-porcelain/70 py-3 pl-11 pr-4 text-sm transition focus:border-enamel focus:bg-white focus:outline-none focus:ring-2 focus:ring-enamel/10" aria-label="Search products" />
            </form>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link href="/products" aria-label="Search products" className="store-search-link grid h-10 w-10 place-items-center rounded-full transition hover:bg-enamel-light md:hidden"><FaMagnifyingGlass size={17} /></Link>
            {session ? (
              <div className="group relative">
                <button aria-label={`Account: ${session.name}`} className="store-account flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition hover:bg-enamel-light"><FaUser size={17} /><span className="hidden xl:inline">{session.name.split(" ")[0]}</span></button>
                <div className="invisible absolute right-0 top-full w-48 rounded-xl border border-chrome bg-white py-1 opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <Link href="/account/orders" className="block px-4 py-2 text-sm hover:bg-enamel-light">My orders</Link>
                  {session.role !== "customer" && <Link href="/admin" className="block px-4 py-2 text-sm hover:bg-enamel-light">Admin panel</Link>}
                  <LogoutButton className="block w-full px-4 py-2 text-left text-sm hover:bg-enamel-light" />
                </div>
              </div>
            ) : (
              <Link href="/login" aria-label="Log in" className="store-account flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition hover:bg-enamel-light"><FaUser size={17} /><span className="hidden xl:inline">Account</span></Link>
            )}
            <CartLink />
          </div>
        </div>
        <nav aria-label="Main navigation" className="store-overlay-nav hidden">
          <ul className="flex items-center gap-5 whitespace-nowrap font-body text-sm font-medium xl:gap-8">
            <li><Link href="/" className="store-home-link rounded-full border border-white/20 bg-white/10 px-4 py-2 transition hover:bg-white/20">Home</Link></li>
            <li className="group relative">
              <Link href="/products" className="flex items-center gap-2 px-2 py-2 transition hover:text-white/75">Catalog <FaChevronDown size={12} /></Link>
              <ul className="invisible absolute left-0 top-full z-[60] min-w-48 rounded-xl border border-chrome bg-white py-2 text-ink opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                {tops.map((c) => <li key={c._id}><Link href={`/products?category=${c.slug}`} className="block whitespace-nowrap px-4 py-2 hover:bg-enamel-light">{c.name}</Link></li>)}
              </ul>
            </li>
            <li><Link href="/about" className="px-2 py-2 transition hover:text-white/75">About us</Link></li>
            <li><Link href="/faq" className="px-2 py-2 transition hover:text-white/75">FAQs</Link></li>
            <li><Link href="/contact" className="px-2 py-2 transition hover:text-white/75">Contact</Link></li>
          </ul>
        </nav>
        <nav aria-label="Product categories" className="store-categories hidden border-t border-chrome/70 bg-white md:block">
          <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 text-sm font-semibold [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <li><Link href="/" className="block whitespace-nowrap px-3 py-3 text-ink/75 transition hover:text-enamel">Home</Link></li>
            {tops.map((c) => {
              const subs = all.filter((s) => s.parent === c._id);
              return (
                <li key={c._id} className="group relative">
                  <Link href={`/products?category=${c.slug}`} className="flex items-center gap-2 whitespace-nowrap px-3 py-3 text-ink/75 transition hover:text-enamel">
                    {c.name}{subs.length > 0 && <FaChevronDown size={12} />}
                  </Link>
                  {subs.length > 0 && (
                    <ul className="invisible absolute left-0 top-full z-50 min-w-48 rounded-b-xl border border-chrome bg-white py-1 opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      {subs.map((s) => <li key={s._id}><Link href={`/products?category=${s.slug}`} className="block whitespace-nowrap px-4 py-2 hover:bg-enamel-light">{s.name}</Link></li>)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </StoreHeader>
      <main className="min-h-[60vh]">{children}</main>
      <footer className="mt-16 border-t border-brass/40 bg-enamel-dark text-sm text-white/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 sm:py-16 lg:grid-cols-[1.35fr_0.65fr_0.9fr_1.1fr] lg:gap-12">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-brass">Thoughtful hardware for every room</p>
            <p className="mt-3 font-display text-2xl font-medium tracking-[-0.04em] text-white">{STORE.name}</p>
            <p className="mt-3 max-w-sm leading-6">
              Bathroom accessories and hardware for homes, builders and contractors, with a GST invoice on every order.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white">Explore</p>
            <ul className="mt-4 space-y-3">
              <li><Link href="/" className="transition-colors hover:text-brass">Home</Link></li>
              <li><Link href="/about" className="transition-colors hover:text-brass">About us</Link></li>
              <li><Link href="/faq" className="transition-colors hover:text-brass">FAQs</Link></li>
              <li><Link href="/contact" className="transition-colors hover:text-brass">Contact us</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white">Shop</p>
            <ul className="mt-4 space-y-3">
              {tops.slice(0, 5).map((c) => (
                <li key={c._id}><Link href={`/products?category=${c.slug}`} className="transition-colors hover:text-brass">{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white">Contact</p>
            <ul className="mt-4 space-y-3">
              <li className="leading-6">{STORE.address}</li>
              <li><a href={`tel:${STORE.phone}`} className="transition-colors hover:text-brass">Call: {STORE.phone}</a></li>
              <li><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-brass">WhatsApp: {STORE.phone}</a></li>
              <li><a href={`mailto:${STORE.email}`} className="break-all transition-colors hover:text-brass">{STORE.email}</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs sm:px-6 md:flex-row md:items-center md:justify-between">
            <p>© {new Date().getFullYear()} {STORE.name}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/terms-and-conditions" className="transition-colors hover:text-brass">Terms &amp; Conditions</Link>
              <Link href="/cancellation-policy" className="transition-colors hover:text-brass">Cancellation Policy</Link>
              <Link href="/privacy-policy" className="transition-colors hover:text-brass">Privacy Policy</Link>
            </div>
          </div>
        </div>
      </footer>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-110"
      >
        <FaWhatsapp size={30} />
      </a>
    </>
  );
}
