import Link from "next/link";
import { STORE } from "@/lib/store";

export const metadata = { title: "About us" };

const highlights = [
  {
    number: "01",
    title: "Products you can trust",
    description: "We source genuine products from manufacturers and authorised distributors.",
  },
  {
    number: "02",
    title: "Clear, simple orders",
    description: "Every order comes with a GST invoice, with the details you need in one place.",
  },
  {
    number: "03",
    title: "Here for bigger plans",
    description: "Planning a project or a bulk purchase? Get in touch to discuss your requirements.",
  },
];

const customers = [
  {
    title: "Homeowners",
    description: "Find bathroom accessories and hardware for the details that make a house feel like home.",
  },
  {
    title: "Builders",
    description: "Browse practical fittings and finishing hardware for new builds and renovations.",
  },
  {
    title: "Contractors",
    description: "Get in touch about project requirements, repeat orders, and the quantities you need.",
  },
];

const shoppingSteps = [
  {
    number: "01",
    title: "Explore the collection",
    description: "Browse products by category and discover fittings for different rooms and needs.",
  },
  {
    number: "02",
    title: "Compare the details",
    description: "Review product information and available finishes to help narrow down your options.",
  },
  {
    number: "03",
    title: "Ask us for help",
    description: "If you need a hand or have a project enquiry, contact our team before you order.",
  },
];

export default function About() {
  const whatsappUrl = `https://wa.me/${STORE.phone.replace(/\D/g, "")}`;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <section className="grid gap-6 py-10 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">A little about us</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-normal leading-[1.02] tracking-[-0.055em] text-enamel-dark sm:text-5xl lg:text-6xl">
            The details that make a space yours.
          </h1>
        </div>
        <div className="lg:pb-1">
          <p className="font-display text-xl font-medium text-ink">{STORE.name}</p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
            We supply bathroom accessories and hardware for homeowners, builders and contractors. From everyday fittings
            to finishing details for larger projects, we help you find what your space needs.
          </p>
        </div>
      </section>

      <section aria-labelledby="about-promise-heading" className="border-t border-chrome py-10 sm:py-14">
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">What you can expect</p>
          <h2 id="about-promise-heading" className="mt-3 font-display text-3xl font-normal tracking-[-0.05em] text-enamel-dark sm:text-4xl">
            Good products. Clear service.
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((highlight) => (
            <article key={highlight.number} className="rounded-2xl border border-chrome/80 bg-white/70 p-5 sm:p-6">
              <p className="text-[10px] font-medium tracking-[0.16em] text-brass">{highlight.number}</p>
              <h3 className="mt-5 font-display text-lg font-semibold text-ink">{highlight.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{highlight.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-customers-heading" className="rounded-2xl bg-white px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">Who we serve</p>
          <h2 id="about-customers-heading" className="mt-3 font-display text-3xl font-normal tracking-[-0.05em] text-enamel-dark sm:text-4xl">
            For homes, builds and projects.
          </h2>
        </div>
        <div className="mt-7 grid gap-6 sm:grid-cols-3 sm:gap-8">
          {customers.map((customer) => (
            <article key={customer.title} className="border-t border-chrome pt-4">
              <h3 className="font-display text-lg font-semibold text-ink">{customer.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{customer.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-shopping-heading" className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">A simple place to start</p>
          <h2 id="about-shopping-heading" className="mt-3 font-display text-3xl font-normal leading-[1.05] tracking-[-0.05em] text-enamel-dark sm:text-4xl">
            Find the right finishing touch.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
            Take your time exploring the range. If you have a question along the way, we are just a message away.
          </p>
          <Link href="/products" className="btn-primary mt-6">Explore products</Link>
        </div>
        <div className="divide-y divide-chrome rounded-2xl border border-chrome/80 bg-white px-5 sm:px-7">
          {shoppingSteps.map((step) => (
            <div key={step.number} className="flex gap-4 py-5 sm:gap-6">
              <p className="pt-1 text-[10px] font-medium tracking-[0.16em] text-brass">{step.number}</p>
              <div>
                <h3 className="font-display text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-projects-heading" className="relative isolate overflow-hidden rounded-2xl bg-enamel px-6 py-9 text-white sm:px-10 sm:py-12">
        <div aria-hidden="true" className="absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full border-[44px] border-white/[0.06]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/65">For trade and project orders</p>
            <h2 id="about-projects-heading" className="mt-3 font-display text-3xl font-normal tracking-[-0.05em] sm:text-4xl">
              Planning something bigger?
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/75">
              Contact us about bulk quantities, dealer orders or the hardware list for your next project.
            </p>
          </div>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost shrink-0 border-white/30 bg-white/10 text-white hover:bg-white/15 hover:text-white">
            Chat on WhatsApp
          </a>
        </div>
      </section>

      <section aria-labelledby="about-contact-heading" className="flex flex-col gap-6 border-t border-chrome py-8 sm:my-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">We are here to help</p>
          <h2 id="about-contact-heading" className="mt-2 font-display text-2xl font-normal tracking-[-0.04em] text-enamel-dark">
            Have a question?
          </h2>
          <p className="mt-2 text-sm text-slate-600">{STORE.address}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
          <a href={`tel:${STORE.phone}`} className="text-enamel-dark transition-colors hover:text-brass">{STORE.phone}</a>
          <a href={`mailto:${STORE.email}`} className="text-enamel-dark transition-colors hover:text-brass">{STORE.email}</a>
          <Link href="/contact" className="text-enamel-dark transition-colors hover:text-brass">Contact us</Link>
        </div>
      </section>
    </div>
  );
}