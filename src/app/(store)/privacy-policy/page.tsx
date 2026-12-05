import { STORE } from "@/lib/store";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPolicy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-bold">Privacy Policy</h1>
      <p className="mt-4 text-sm text-slate-500">How we handle information you share with Hariom Trading Co.</p>

      <div className="mt-8 space-y-7 leading-relaxed text-slate-700">
        <section>
          <h2 className="text-xl font-semibold text-ink">Information you provide</h2>
          <p className="mt-2">When you contact us, we collect the email address you provide, your message, and any optional name or enquiry topic. If you place an order, we also use the details needed to process and deliver it.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">How we use it</h2>
          <p className="mt-2">We use contact enquiries to respond to questions, provide product and order support, and follow up on your request. Enquiry records are stored in our database and are available to authorized store staff for these purposes.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">Retention and requests</h2>
          <p className="mt-2">We keep enquiry information for as long as needed to respond and maintain our business records. For questions about your information or to request its removal, contact us at <a className="underline underline-offset-2" href={`mailto:${STORE.email}`}>{STORE.email}</a>.</p>
        </section>
      </div>
    </div>
  );
}
