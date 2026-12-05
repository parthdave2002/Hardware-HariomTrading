import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { STORE } from "@/lib/store";

const whatsappNumber = STORE.phone.replace(/\D/g, "");
const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi ${STORE.name}, I need help with a product.`)}`;

export const metadata = { title: "Privacy Policy" };
  const faqs = [
    {
      question: "Do you provide a GST invoice?",
      answer: "Yes. A GST invoice is provided with every order.",
    },
    {
      question: "Can I get pricing for bulk or dealer orders?",
      answer: <>Yes. Contact us by phone or <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-enamel underline">WhatsApp</a> to discuss project and dealer quantities.</>,
    },
    {
      question: "How do I find products in New arrivals?",
      answer: <>Use the “New arrivals” section above, or browse a product page to see its available finishes.</>,
    },
    {
      question: "Where can I check my order?",
      answer: <>Sign in and visit <Link href="/account/orders" className="font-semibold text-enamel underline">My orders</Link> to view your orders.</>,
    },
  ];

export default function FAQSection() {
  return (
    <section aria-labelledby="faq-heading" className="bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(240px,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
        <div className="lg:pt-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">A little clarity</p>
          <h2 id="faq-heading" className="mt-3 font-display text-4xl font-normal leading-[1.05] tracking-[-0.05em] text-enamel-dark sm:text-5xl">
            Good to know.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
            Quick answers to common questions about shopping with {STORE.name}.
          </p>
          <Link href="/faq" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-enamel-dark transition-colors hover:text-brass">
            Browse all questions <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-chrome rounded-2xl border border-chrome/80 bg-porcelain px-4 sm:px-6">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink marker:hidden sm:text-base [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-chrome text-enamel transition-colors group-open:border-enamel group-open:bg-enamel group-open:text-white">
                  <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                </span>
              </summary>
              <div className="mt-3 max-w-2xl pr-10 text-sm leading-6 text-slate-600">{faq.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}