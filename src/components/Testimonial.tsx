"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";

const reviews = [
  {
    name: "Nishant Kumar",
    company: "Long-term business customer",
    rating: 5,
    description: "We have been doing business with this team for nearly 10 years. Reliable support and a smooth experience throughout.",
  },
  {
    name: "Vandit Mehta",
    company: "Hardware retailer",
    rating: 5,
    description: "Good service, prompt responses, and products arrived in good condition. We have not had any issues with our items.",
  },
  {
    name: "Rahul Sharma",
    company: "Building contractor",
    rating: 5,
    description: "A dependable dealer for our regular hardware requirements. Looking forward to continuing our business together.",
  },
  {
    name: "Amit Patel",
    company: "Project business",
    rating: 5,
    description: "Helpful service and good product quality. The team made it easy to get the fittings we needed for our project.",
  },
  {
    name: "Mahesh Joshi",
    company: "Interior design firm",
    rating: 4,
    description: "A good range of products and a helpful team. Our order arrived as expected, and we would be happy to work with them again.",
  },
  {
    name: "Suresh Reddy",
    company: "Local hardware shop",
    rating: 5,
    description: "We appreciate the consistent service and clear communication. A good dealer to work with for business orders.",
  },
  {
    name: "Anil Kumar",
    company: "Construction business",
    rating: 5,
    description: "The products have worked well for our requirements, and the service has been good. We look forward to future orders.",
  },
  {
    name: "Suraj Shah",
    company: "Trade customer",
    rating: 5,
    description: "A reliable business partner with friendly service. We have had a positive experience and recommend them to other businesses.",
  },
];

export default function TestimonialSection() {
  const [activeReview, setActiveReview] = useState(0);
  const review = reviews[activeReview];

  function showPrevious() {
    setActiveReview((current) => (current - 1 + reviews.length) % reviews.length);
  }

  function showNext() {
    setActiveReview((current) => (current + 1) % reviews.length);
  }

  return (
    <section aria-labelledby="reviews-heading" className="relative isolate overflow-hidden bg-enamel py-16 sm:py-24">
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-96 w-96 rounded-full border-[1px] border-white/[0.08]" />
        <div className="absolute -bottom-48 -right-32 h-[28rem] w-[28rem] rounded-full border-[64px] border-brass/[0.12]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/65">Words from our customers</p>
          <h2 id="reviews-heading" className="mt-3 font-display text-4xl font-normal leading-[1.05] tracking-[-0.05em] text-white sm:text-5xl">
            Testimonials
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/70">
            Customer feedback is important to us. Here are some of the comments we have received from our business customers over the years.
          </p>
        </header>

        <div className="relative mx-auto mt-10 max-w-4xl px-10 sm:px-14">
          <div className="rounded-2xl border border-white/70 bg-porcelain px-5 py-8 shadow-[0_24px_70px_-35px_rgba(0,0,0,0.55)] sm:px-10 sm:py-10">
            <div key={activeReview} aria-live="polite" aria-atomic="true" className="mx-auto max-w-2xl text-center">
              <Quote aria-hidden="true" size={30} className="mx-auto text-brass/60" />
              <div className="mt-4 flex justify-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    size={16}
                    aria-hidden="true"
                    className={index < review.rating ? "fill-brass text-brass" : "text-chrome"}
                  />
                ))}
              </div>
              <blockquote className="mt-5 font-display text-lg leading-relaxed tracking-[-0.02em] text-ink sm:text-2xl">
                “{review.description}”
              </blockquote>
              <div className="mt-7 border-t border-chrome pt-5">
                <p className="text-sm font-semibold text-ink">{review.name}</p>
                <p className="mt-1 text-xs text-slate-500">{review.company}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous review"
            className="absolute left-0 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-enamel-dark text-white transition-colors hover:border-brass hover:bg-brass"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={showNext}
            aria-label="Next review"
            className="absolute right-0 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-enamel-dark text-white transition-colors hover:border-brass hover:bg-brass"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="mt-6 flex justify-center gap-2" aria-label="Choose a review">
          {reviews.map((item, index) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setActiveReview(index)}
              aria-label={`Show review ${index + 1}`}
              aria-current={index === activeReview ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all ${
                index === activeReview ? "w-7 bg-brass" : "w-2.5 bg-white/35 hover:bg-white/65"
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-white/60">{activeReview + 1} of {reviews.length}</p>
      </div>
    </section>
  );
}
