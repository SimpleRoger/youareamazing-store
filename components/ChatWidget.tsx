"use client";

import { useEffect, useState } from "react";
import { X } from "./Icons";
import { ORDER_STATUS_TEXT, MAX_MESSAGE_LENGTH, OPEN_CHAT_EVENT, type ChatEntryView, type OrderStatusResult } from "@/lib/chat";

type View = "home" | "track" | "message" | "sent";

const INPUT = "w-full border border-gray-300 px-3 py-2.5 text-[13px] outline-none focus:border-black placeholder:text-gray-400";
const PRIMARY = "w-full bg-black text-white py-3 text-[11px] uppercase tracking-wider font-medium hover:bg-gray-900 disabled:opacity-50";
const LINK = "text-[11px] uppercase tracking-wider underline underline-offset-4";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong — please try again.");
  return json as T;
}

function ChatIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

// Site chat: self-serve order tracking, or a message that's emailed to the owner (reply-to = customer).
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("home");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [order, setOrder] = useState<OrderStatusResult | null>(null);

  function go(next: View) {
    setView(next);
    setError("");
    setOrder(null);
  }

  // Let other parts of the site (e.g. /support) open the chat on a specific screen.
  useEffect(() => {
    function onOpen(e: Event) {
      const view = (e as CustomEvent<{ view: ChatEntryView }>).detail?.view ?? "home";
      setView(view);
      setError("");
      setOrder(null);
      setOpen(true);
    }
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setOrder(null);
    try {
      setOrder(await post<OrderStatusResult>("/api/order-status", { orderNumber, email }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await post("/api/contact", { email, message, page: window.location.pathname, website: honeypot });
      setMessage("");
      go("sent");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div role="dialog" aria-label="Chat" className="w-[calc(100vw-2rem)] max-w-sm bg-white border border-gray-200 shadow-2xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <p className="text-[12px] uppercase tracking-widest font-medium">
              {view === "track" ? "Track my order" : view === "message" ? "Send a message" : "Hi ♥"}
            </p>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-black" aria-label="Close chat">
              <X size={16} />
            </button>
          </div>

          <div className="px-5 py-5 space-y-3">
            {view === "home" && (
              <>
                <p className="text-[13px] text-gray-600">How can we help?</p>
                <button onClick={() => go("track")} className={PRIMARY}>Track my order</button>
                <button onClick={() => go("message")} className="w-full border border-black py-3 text-[11px] uppercase tracking-wider font-medium hover:bg-black hover:text-white transition-colors">
                  Send a message
                </button>
              </>
            )}

            {view === "track" && (
              <>
                {!order ? (
                  <form onSubmit={lookup} className="space-y-2">
                    <input className={INPUT} inputMode="numeric" placeholder="Order number, e.g. 1876" value={orderNumber} onChange={e => setOrderNumber(e.target.value)} required />
                    <input className={INPUT} type="email" autoComplete="email" placeholder="Email you ordered with" value={email} onChange={e => setEmail(e.target.value)} required />
                    <button type="submit" disabled={busy} className={PRIMARY}>{busy ? "Checking…" : "Check status"}</button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-widest text-gray-500">
                      Order {order.orderName} · {new Date(order.placedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}
                    </p>
                    <p className="text-[14px]">{ORDER_STATUS_TEXT[order.status]}</p>
                    {order.tracking.map((t, i) => (
                      <a key={i} href={t.url ?? undefined} target="_blank" rel="noopener noreferrer" className="block border border-gray-200 px-3 py-2.5 hover:border-black">
                        <span className="block text-[11px] uppercase tracking-widest text-gray-500">{t.company ?? "Tracking"}</span>
                        <span className="block text-[13px] break-all">{t.number ?? "View tracking"} →</span>
                      </a>
                    ))}
                    <button onClick={() => go("message")} className={LINK}>Still need help? Message us</button>
                  </div>
                )}
              </>
            )}

            {view === "message" && (
              <form onSubmit={send} className="space-y-2">
                <input className={INPUT} type="email" autoComplete="email" placeholder="Your email (we'll reply here)" value={email} onChange={e => setEmail(e.target.value)} required />
                <textarea className={`${INPUT} h-28 resize-none`} placeholder="Your message" maxLength={MAX_MESSAGE_LENGTH} value={message} onChange={e => setMessage(e.target.value)} required />
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={honeypot} onChange={e => setHoneypot(e.target.value)} name="website" />
                <button type="submit" disabled={busy} className={PRIMARY}>{busy ? "Sending…" : "Send"}</button>
              </form>
            )}

            {view === "sent" && (
              <>
                <p className="text-[14px]">Got it — we&apos;ll reply to <strong>{email}</strong>, usually within a day.</p>
                <button onClick={() => setOpen(false)} className={LINK}>Close</button>
              </>
            )}

            {error && <p className="text-[12px] text-red-600">{error}</p>}
            {view !== "home" && view !== "sent" && (
              <button onClick={() => go("home")} className="text-[10px] uppercase tracking-widest text-gray-400 hover:text-black">← Back</button>
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => { setOpen(o => !o); if (view === "sent") go("home"); }}
        className="w-14 h-14 rounded-full bg-black text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? <X size={20} /> : <ChatIcon />}
      </button>
    </div>
  );
}
