"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, LoaderCircle, X } from "lucide-react";
import { leadSchema } from "@/lib/leads";

type Field = "name" | "email" | "topic" | "message";
type FormErrors = Partial<Record<Field, string>>;
type Toast = { kind: "success" | "error"; message: string };

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="mt-1 text-[11px] text-red-700">{message}</p> : null;
}

export default function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const parsed = leadSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === "name" || field === "email" || field === "topic" || field === "message") && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      setToast({ kind: "error", message: "Please review the highlighted fields." });
      return;
    }

    setErrors({});
    setBusy(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) {
        setToast({ kind: "error", message: result.error || "We couldn't send your message. Please try again." });
        return;
      }

      formRef.current?.reset();
      setMessage("");
      setTopic("");
      setToast({ kind: "success", message: result.message || "Thanks — your message has been sent." });
    } catch {
      setToast({ kind: "error", message: "We couldn't reach the server. Please check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form ref={formRef} onSubmit={submit} noValidate className="rounded-2xl border border-chrome/80 bg-white/80 p-5 shadow-[0_12px_35px_rgba(38,40,36,0.045)] sm:p-6">
        <h2 className="font-display text-2xl font-normal tracking-[-0.04em] text-enamel-dark">How can we help?</h2>
        <p className="mt-1 text-[11px] text-slate-500">Tell us a little about what you have in mind.</p>
        <p className="mt-3 text-[10px] text-slate-500">Fields marked with an asterisk (*) are required.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-name" className="mb-1 block text-[11px] text-ink">Name <span className="text-slate-500">(optional)</span></label>
            <input id="lead-name" name="name" autoComplete="name" maxLength={100} placeholder="Your name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "lead-name-error" : undefined}
              onChange={() => clearError("name")} className="w-full rounded-full border border-chrome bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:border-enamel focus:outline-none focus:ring-2 focus:ring-enamel/10" />
            <FieldError id="lead-name-error" message={errors.name} />
          </div>
          <div>
            <label htmlFor="lead-email" className="mb-1 block text-[11px] text-ink">Email <span aria-hidden="true">*</span></label>
            <input id="lead-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? "lead-email-error" : undefined}
              onChange={() => clearError("email")} className="w-full rounded-full border border-chrome bg-white px-3 py-2 text-xs placeholder:text-slate-400 focus:border-enamel focus:outline-none focus:ring-2 focus:ring-enamel/10" />
            <FieldError id="lead-email-error" message={errors.email} />
          </div>
        </div>

        <div className="mt-3">
          <label htmlFor="lead-topic" className="mb-1 block text-[11px] text-ink">What's it about? <span className="text-slate-500">(optional)</span></label>
          <select id="lead-topic" name="topic" value={topic} aria-invalid={!!errors.topic} aria-describedby={errors.topic ? "lead-topic-error" : undefined}
            onChange={(event) => { setTopic(event.target.value); clearError("topic"); }}
            className="w-full rounded-full border border-chrome bg-white px-3 py-2 text-xs text-ink focus:border-enamel focus:outline-none focus:ring-2 focus:ring-enamel/10">
            <option value="">Choose a topic</option>
            <option>Product information</option>
            <option>Orders and delivery</option>
            <option>Returns and warranty</option>
            <option>Trade and bulk orders</option>
            <option>Other</option>
          </select>
          <FieldError id="lead-topic-error" message={errors.topic} />
        </div>

        <div className="mt-3">
          <label htmlFor="lead-message" className="mb-1 block text-[11px] text-ink">Your message <span aria-hidden="true">*</span></label>
          <textarea id="lead-message" name="message" required maxLength={2000} rows={4} value={message} placeholder="What would you like to know?"
            aria-invalid={!!errors.message} aria-describedby={errors.message ? "lead-message-error" : "lead-message-help"}
            onChange={(event) => { setMessage(event.target.value); clearError("message"); }}
            className="w-full resize-y rounded-xl border border-chrome bg-white px-3 py-2 text-xs leading-5 placeholder:text-slate-400 focus:border-enamel focus:outline-none focus:ring-2 focus:ring-enamel/10" />
          <div className="mt-1 flex items-start justify-between gap-3 text-[10px] text-slate-500">
            <span id="lead-message-help">A product name or link is always helpful.</span>
            <span className="shrink-0">{message.length} / 2000</span>
          </div>
          <FieldError id="lead-message-error" message={errors.message} />
        </div>

        <button type="submit" disabled={busy} className="btn-primary mt-4 min-h-10 rounded-full bg-[#262824] px-5 text-xs hover:bg-[#3a3d38]">
          {busy ? <><LoaderCircle size={15} className="animate-spin" /> Sending…</> : <>Send message <ArrowRight size={15} /></>}
        </button>
        <p className="mt-3 text-[10px] text-slate-500">By sending this message, you agree to our <a href="/privacy-policy" className="underline underline-offset-2">Privacy Policy</a>.</p>
      </form>

      {toast && (
        <div role={toast.kind === "error" ? "alert" : "status"} className={`fixed bottom-5 right-5 z-[90] flex max-w-[calc(100vw-2.5rem)] items-start gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-xl ${toast.kind === "error" ? "bg-red-800" : "bg-enamel-dark"}`}>
          {toast.kind === "error" ? <X size={17} className="mt-0.5 shrink-0" /> : <Check size={17} className="mt-0.5 shrink-0" />}
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification" className="ml-1 rounded p-0.5 text-white/80 hover:text-white"><X size={15} /></button>
        </div>
      )}
    </>
  );
}
