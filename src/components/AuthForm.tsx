"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { STORE } from "@/lib/store";

export default function AuthForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [mode, setMode] = useState<"login" | "register">(next?.startsWith("/checkout") ? "register" : "login");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json();
    if (!res.ok) { setErr(data.error); setBusy(false); return; }
    router.push(next || (data.role === "customer" ? "/" : "/admin"));
    router.refresh();
  }
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14">
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
        <aside className="relative isolate flex flex-col justify-between overflow-hidden rounded-2xl bg-enamel px-6 py-8 text-white sm:px-9 sm:py-10">
          <div aria-hidden="true" className="absolute -right-20 -top-20 -z-10 h-72 w-72 rounded-full border-[48px] border-white/[0.06]" />
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/65">{STORE.name}</p>
            <h1 className="mt-5 max-w-lg font-display text-4xl font-normal leading-[1.05] tracking-[-0.05em] sm:text-5xl">
              A little closer to the details you love.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/75">
              Sign in or create an account to make checkout easier and keep your orders close at hand.
            </p>
          </div>
          <ul className="mt-9 space-y-4 text-sm text-white/85">
            <li className="flex items-center gap-3"><Check size={17} className="shrink-0 text-brass" /> Keep track of your orders</li>
            <li className="flex items-center gap-3"><Check size={17} className="shrink-0 text-brass" /> Get through checkout with ease</li>
            <li className="flex items-center gap-3"><Check size={17} className="shrink-0 text-brass" /> Find help when you need it</li>
          </ul>
        </aside>

        <div className="rounded-2xl border border-chrome/80 bg-white p-5 shadow-[0_12px_35px_rgba(38,40,36,0.045)] sm:p-8 lg:p-10">
          <div className="mb-6">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-enamel-light text-enamel">
              <LockKeyhole size={19} aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-display text-3xl font-normal tracking-[-0.05em] text-enamel-dark">
              {mode === "login" ? "Welcome back." : "Create your account."}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {mode === "login" ? "Log in to continue to your account." : "A few details and you’ll be ready to go."}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-full border border-chrome bg-porcelain p-1 text-sm font-semibold" role="tablist" aria-label="Account access">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                aria-controls="auth-form-panel"
                onClick={() => { setMode(m); setErr(""); }}
                className={`rounded-full px-3 py-2.5 transition-colors ${mode === m ? "bg-enamel text-white shadow-sm" : "text-slate-600 hover:text-enamel-dark"}`}
              >
                {m === "login" ? "Log in" : "Create account"}
              </button>
            ))}
          </div>

          <div id="auth-form-panel" role="tabpanel">
            {next?.startsWith("/checkout") && (
              <p className="mb-5 rounded-xl border border-enamel/10 bg-enamel-light p-3 text-sm leading-5 text-enamel-dark">
                Create an account to complete your order. Your cart is saved.
              </p>
            )}
            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="label" htmlFor="name">Full name</label>
                    <input id="name" className="input rounded-xl" placeholder="Your name" required autoComplete="name" {...bind("name")} />
                  </div>
                  <div>
                    <label className="label" htmlFor="phone">Mobile number</label>
                    <input id="phone" className="input rounded-xl" placeholder="10-digit mobile number" required inputMode="tel" autoComplete="tel-national" maxLength={10} {...bind("phone")} />
                  </div>
                </>
              )}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" className="input rounded-xl" placeholder="you@example.com" required autoComplete="email" {...bind("email")} />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input id="password" type="password" className="input rounded-xl" placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"} required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} {...bind("password")} />
              </div>
              {err && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-5 text-red-700">{err}</p>}
              <button disabled={busy} className="btn-primary w-full justify-between rounded-xl px-5 py-3">
                <span>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</span>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                  <ArrowRight size={17} aria-hidden="true" />
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
