"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "./Icons";
import { subscribe } from "@/lib/subscribe";

const STORAGE_KEY = "yaa_signup_seen";
const SHOW_AFTER_MS = 10_000;
const HIDDEN_ON_PATHS = ["/waitlist", "/cart"];
const WELCOME_PERCENT_OFF = 10;
// Off until Shopify is ready (customer scopes + WELCOME_DISCOUNT_CODE). Set to "true" on Railway to enable.
const SIGNUP_ENABLED = process.env.NEXT_PUBLIC_EMAIL_SIGNUP_ENABLED === "true";

// First-visit popup: email signup in exchange for a welcome discount code. Shown once per browser.
export default function EmailSignup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!SIGNUP_ENABLED || HIDDEN_ON_PATHS.includes(pathname)) return;
    try { if (localStorage.getItem(STORAGE_KEY)) return; } catch { return; }
    const t = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [pathname]);

  function close() {
    setOpen(false);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      setCode(await subscribe(email, "popup"));
      setStatus("done");
      try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
    } catch (err) {
      setError((err as Error).message);
      setStatus("idle");
    }
  }

  async function copyCode() {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); setCopied(true); } catch {}
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 p-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-title"
        className="relative w-full max-w-sm bg-white px-6 py-8 text-center shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={close} className="absolute top-3 right-3 text-gray-400 hover:text-black" aria-label="Close">
          <X size={18} />
        </button>

        {status === "done" ? (
          <>
            <h2 id="signup-title" className="text-[13px] uppercase tracking-widest font-medium mb-3">you&apos;re in ✓</h2>
            {code ? (
              <>
                <p className="text-[12px] text-gray-500 mb-4">Here&apos;s {WELCOME_PERCENT_OFF}% off your first order:</p>
                <button onClick={copyCode} className="w-full border border-dashed border-black py-3 text-sm font-medium tracking-widest">
                  {code}
                </button>
                <p className="text-[10px] text-gray-400 mt-2">{copied ? "Copied — paste it at checkout" : "Tap to copy · enter at checkout"}</p>
              </>
            ) : (
              <p className="text-[12px] text-gray-500">We&apos;ll be in touch with new drops.</p>
            )}
            <button onClick={close} className="mt-6 text-[11px] uppercase tracking-wider underline underline-offset-4">Keep shopping</button>
          </>
        ) : (
          <>
            <h2 id="signup-title" className="text-[13px] uppercase tracking-widest font-medium mb-2">{WELCOME_PERCENT_OFF}% off your first order</h2>
            <p className="text-[12px] text-gray-500 mb-6">Join the list for new drops, restocks and your code.</p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="border border-gray-300 px-3 py-3 text-[13px] outline-none focus:border-black placeholder:text-gray-400"
              />
              <button
                type="submit"
                disabled={status === "sending"}
                className="bg-black text-white py-3 text-[11px] uppercase tracking-wider font-medium hover:bg-gray-900 disabled:opacity-50"
              >
                {status === "sending" ? "Joining…" : "Get my code"}
              </button>
            </form>
            {error && <p className="text-[11px] text-red-600 mt-2">{error}</p>}
            <button onClick={close} className="mt-4 text-[10px] uppercase tracking-widest text-gray-400 hover:text-black">No thanks</button>
          </>
        )}
      </div>
    </div>
  );
}
