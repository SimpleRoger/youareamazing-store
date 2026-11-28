"use client";

import { useState } from "react";
import { subscribe } from "@/lib/subscribe";

export default function WaitlistPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSending(true);
    setError("");
    try {
      await subscribe(email, "waitlist");
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <h1 className="text-[13px] uppercase tracking-widest font-medium mb-2">waitlist</h1>
      <p className="text-[12px] text-gray-500 mb-8">
        Be the first to know about new drops and restocks.
      </p>

      {submitted ? (
        <p className="text-[12px] text-black">you&apos;re on the list ✓</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="email"
            required
            placeholder="your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="flex-1 border border-gray-300 px-3 py-2 text-[12px] outline-none focus:border-black placeholder:text-gray-400"
          />
          <button
            type="submit"
            disabled={sending}
            className="border border-black px-4 py-2 text-[11px] uppercase tracking-wider font-medium hover:bg-black hover:text-white transition-colors disabled:opacity-50"
          >
            {sending ? "…" : "Join"}
          </button>
        </form>
      )}
      {error && <p className="text-[11px] text-red-600 mt-3">{error}</p>}
    </div>
  );
}
