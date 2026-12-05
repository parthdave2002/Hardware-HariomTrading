import { STORE } from "@/lib/store";

export default function PolicyNotice({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="mt-5 leading-relaxed text-slate-700">
        This policy page has not been configured yet. Please contact us for the current details that apply to your
        order or personal information.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={`mailto:${STORE.email}`} className="btn-primary">Email us</a>
        <a href={`tel:${STORE.phone}`} className="btn-ghost">Call {STORE.phone}</a>
      </div>
    </div>
  );
}
