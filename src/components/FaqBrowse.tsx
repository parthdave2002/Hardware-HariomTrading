"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { STORE } from "@/lib/store";

type Topic = {
  id: string;
  title: string;
  description: string;
  questions: { question: string; answer: ReactNode }[];
};

const topics: Topic[] = [
  {
    id: "products-sizing",
    title: "Products & sizing",
    description: "A closer look at choosing the right pieces.",
    questions: [
      {
        question: "Where can I find product dimensions?",
        answer: "Open the product page and look for the specifications or dimensions section. If a measurement you need is not listed, send us the product link through the contact form and we will check it for you.",
      },
      {
        question: "How do I choose the right size?",
        answer: "Compare the product measurements with the space and fittings you already have. For plumbing or installation compatibility, confirm the measurements with your installer before ordering.",
      },
      {
        question: "Why are some measurements not shown?",
        answer: "We are continuing to add specifications to the catalogue. If a product page does not include a detail you need, contact us before placing your order.",
      },
      {
        question: "Where can I find available materials and finishes?",
        answer: "Available finishes are shown on each product page. Product specifications list material details when they are available for that item.",
      },
    ],
  },
  {
    id: "materials-care",
    title: "Materials & care",
    description: "Simple guidance for looking after your hardware.",
    questions: [
      {
        question: "How should I care for my bathroom fittings?",
        answer: "Wipe fittings with a soft damp cloth and dry them after cleaning. Avoid abrasive pads, harsh chemicals, and cleaners that are not suitable for the product finish.",
      },
      {
        question: "Can I use the same cleaner on every finish?",
        answer: "Not always. Finishes can have different care requirements, so check the product instructions and test any suitable cleaner on a small, inconspicuous area first.",
      },
      {
        question: "Can I request finish samples?",
        answer: "Sample availability depends on the product. Send us the product name and finish through the contact page and we will let you know what is possible.",
      },
    ],
  },
  {
    id: "orders-delivery",
    title: "Orders & delivery",
    description: "What to know about shopping with us.",
    questions: [
      {
        question: "Can I order the products shown here?",
        answer: "Products marked available can be added to your cart. Availability can change, so the latest stock shown on the product page is the best guide.",
      },
      {
        question: "What delivery charges apply?",
        answer: "Delivery is free on orders of ₹5,000 or more. Orders below that amount currently have a ₹99 shipping charge, shown during checkout.",
      },
      {
        question: "Where can I find cancellation information?",
        answer: <>See our <Link href="/cancellation-policy" className="underline underline-offset-2">Cancellation Policy</Link> for the current details. If you have a question about an order, <Link href="/contact" className="underline underline-offset-2">contact us</Link> with your order number.</>,
      },
    ],
  },
  {
    id: "about-contact",
    title: "About & contact",
    description: "A few details about our store and how to reach us.",
    questions: [
      {
        question: "How can I get in touch with the team?",
        answer: <>Use our <Link href="/contact" className="underline underline-offset-2">contact form</Link>, call us, or email <a href={`mailto:${STORE.email}`} className="underline underline-offset-2">{STORE.email}</a>.</>,
      },
      {
        question: "Do you provide a GST invoice?",
        answer: "Yes. A GST invoice is provided with every order.",
      },
      {
        question: "Can I ask about project or bulk quantities?",
        answer: <>Yes. Choose “Trade and bulk orders” on the <Link href="/contact" className="underline underline-offset-2">contact form</Link> and include the products, quantities, and delivery city you have in mind.</>,
      },
    ],
  },
];

export default function FaqBrowse() {
  const [selected, setSelected] = useState("all");
  const visibleTopics = selected === "all" ? topics : topics.filter((topic) => topic.id === selected);
  const totalQuestions = topics.reduce((sum, topic) => sum + topic.questions.length, 0);

  return (
    <div className="border-t border-chrome/80 pt-6 sm:pt-8">
      <h1 className="sr-only">Frequently asked questions</h1>
      <div className="grid gap-8 md:grid-cols-[150px_minmax(0,1fr)] md:gap-8 lg:grid-cols-[195px_minmax(0,1fr)] lg:gap-12">
        <aside>
          <h2 className="mb-3 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">Browse by topic</h2>
          <nav aria-label="FAQ topics" className="grid grid-cols-2 gap-1 md:grid-cols-1">
            <button type="button" aria-pressed={selected === "all"} onClick={() => setSelected("all")}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition ${selected === "all" ? "border-chrome bg-[#f7f7f5] text-ink" : "border-transparent text-slate-600 hover:bg-[#f7f7f5]"}`}>
              <span>All questions</span><span className="text-[10px] text-slate-500">{totalQuestions}</span>
            </button>
            {topics.map((topic) => (
              <button key={topic.id} type="button" aria-pressed={selected === topic.id} onClick={() => setSelected(topic.id)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition ${selected === topic.id ? "border-chrome bg-[#f7f7f5] text-ink" : "border-transparent text-slate-600 hover:bg-[#f7f7f5]"}`}>
                <span>{topic.title}</span><span className="text-[10px] text-slate-500">{topic.questions.length}</span>
              </button>
            ))}
          </nav>
          <div className="mt-5 border-t border-chrome pt-4">
            <p className="text-[10px] font-medium text-ink">About this store</p>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">We offer bathroom fittings and hardware. Product photos and finishes may vary slightly from the actual item.</p>
          </div>
        </aside>

        <div className="space-y-6">
          {visibleTopics.map((topic) => (
            <section key={topic.id} aria-labelledby={`${topic.id}-heading`}>
              <div className="mb-3">
                <h2 id={`${topic.id}-heading`} className="font-display text-xl font-normal tracking-[-0.035em] text-ink sm:text-2xl">{topic.title}</h2>
                <p className="mt-1 text-[10px] text-slate-500">{topic.description}</p>
              </div>
              <div className="divide-y divide-chrome rounded-2xl border border-chrome/80 bg-white/75 px-3 shadow-[0_8px_24px_rgba(38,40,36,0.035)] sm:px-4">
                {topic.questions.map((faq) => (
                  <details key={faq.question} className="group py-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xs leading-5 text-ink [&::-webkit-details-marker]:hidden sm:text-[13px]">
                      {faq.question}
                      <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-chrome text-sm leading-none transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-2 max-w-3xl pr-8 text-xs leading-5 text-slate-600">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
