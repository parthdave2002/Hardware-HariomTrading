import ContactForm from "@/components/ContactForm";

const faqs = [
  {
    question: "What should I include in my message?",
    answer: "Share the product name or link, the finish or size you are interested in, and your quantity. For project enquiries, include your city and timeline too.",
  },
  {
    question: "Where can I find sizes and materials?",
    answer: "Product pages include the specifications we have available. If you need a measurement or material detail that is not listed, send us the product link and we will check it for you.",
  },
  {
    question: "Can I order in bulk for a project?",
    answer: "Yes. Choose “Trade and bulk orders” in the form and include an approximate quantity and delivery location so our team can help.",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12">
      <section className="grid items-start gap-8 md:grid-cols-[minmax(280px,0.72fr)_minmax(360px,1fr)] md:gap-12">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">Contact us</p>
          <h1 className="mt-3 font-display text-4xl font-normal leading-none tracking-[-0.055em] text-ink sm:text-5xl">Let’s talk.</h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
            A question about a piece, a material, or the details that make a room yours? We’d love to hear it.
          </p>
          <a href="#good-to-know" className="mt-4 inline-flex items-center gap-2 text-xs text-ink transition hover:text-enamel">
            A few helpful answers <span aria-hidden="true" className="text-base">↓</span>
          </a>

          <figure className="mt-8">
            <div role="img" aria-label="A material study of warm timber, woven fabric and product line drawings" className="relative aspect-[1.5] overflow-hidden rounded-xl bg-[#e7e0d4]">
              <svg viewBox="0 0 800 520" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
                <defs>
                  <linearGradient id="paper" x2="1" y2="1"><stop stopColor="#f2eee5" /><stop offset="1" stopColor="#d7ccbb" /></linearGradient>
                  <linearGradient id="timber" x2="0.9" y2="1"><stop stopColor="#c99d69" /><stop offset="1" stopColor="#8e6544" /></linearGradient>
                  <pattern id="weave" width="9" height="9" patternUnits="userSpaceOnUse">
                    <path d="M0 2h9M2 0v9" stroke="#fff" strokeOpacity=".22" strokeWidth="1" />
                    <path d="M0 7h9M7 0v9" stroke="#67594b" strokeOpacity=".1" strokeWidth=".7" />
                  </pattern>
                  <filter id="soft-shadow" x="-.2" y="-.2" width="1.5" height="1.5">
                    <feGaussianBlur stdDeviation="11" />
                  </filter>
                </defs>
                <rect width="800" height="520" fill="url(#paper)" />
                <path d="M0 370 570 40l230 280v200H0Z" fill="#b9a98f" opacity=".17" />
                <ellipse cx="350" cy="408" rx="300" ry="64" fill="#574535" opacity=".16" filter="url(#soft-shadow)" />
                <path d="M0 94 310 0l178 93-309 190L0 225Z" fill="#f3eee4" />
                <path d="M0 94 310 0l178 93-309 190L0 225Z" fill="url(#weave)" />
                <path d="m0 221 185-112 223 122-193 116L0 267Z" fill="#53634f" />
                <path d="m0 221 185-112 223 122-193 116L0 267Z" fill="url(#weave)" opacity=".72" />
                <path d="m0 323 166-100 176 98-173 104L0 379Z" fill="#d5c9b5" />
                <path d="m0 323 166-100 176 98-173 104L0 379Z" fill="url(#weave)" />
                <path d="M520 42h230l50 39v133H561l-41-34Z" fill="url(#timber)" />
                <path d="M561 214h239v146H599l-38-35Z" fill="#70513d" />
                <g fill="none" stroke="#e6c497" strokeOpacity=".42">
                  <path d="M535 75h205M548 94h207M561 115h210M564 139h200M580 164h190" />
                  <path d="M581 240h195M592 262h195M603 286h185M608 312h180M625 335h160" />
                </g>
                <path d="m270 350 248-150 282 162v158H238Z" fill="#f5f1e8" />
                <path d="m270 350 248-150 282 162v158H238Z" fill="url(#weave)" opacity=".25" />
                <g fill="none" stroke="#52665a" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M392 371h125c31 0 49 17 49 43v18H421c-21 0-34 11-34 30v18" strokeWidth="5" opacity=".8" />
                  <path d="M438 371v-19c0-14 11-25 25-25h76" strokeWidth="4" opacity=".8" />
                  <path d="M389 479v20m154-67v22" strokeWidth="4" opacity=".8" />
                </g>
                <g transform="rotate(-39 704 407)">
                  <rect x="686" y="301" width="18" height="178" rx="5" fill="#294333" />
                  <path d="M686 301h18l-9-28Z" fill="#d4b28b" />
                  <path d="m695 273 4 12h-8Z" fill="#30322d" />
                  <rect x="686" y="454" width="18" height="14" fill="#bf896d" />
                </g>
              </svg>
              <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1.5 text-[10px] text-ink shadow-sm">The finer details.</span>
            </div>
            <figcaption className="mt-2 flex justify-between text-[10px] text-slate-500">
              <span>Texture, finish &amp; form</span><span>Material study</span>
            </figcaption>
          </figure>
        </div>

        <ContactForm />
      </section>

      <section id="good-to-know" className="mt-10 border-t border-chrome pt-8 sm:mt-12 sm:pt-10">
        <div className="grid gap-6 md:grid-cols-[minmax(280px,0.72fr)_minmax(360px,1fr)] md:gap-12">
          <div>
            <h2 className="font-display text-4xl font-normal leading-none tracking-[-0.055em] text-ink sm:text-5xl">Good to know.</h2>
            <p className="mt-4 text-xs text-slate-500">A few details before we start a conversation.</p>
          </div>
          <div className="divide-y divide-chrome rounded-2xl border border-chrome/80 bg-white/70 px-4 sm:px-5">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xs text-ink [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-chrome text-sm leading-none transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-xs leading-5 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
