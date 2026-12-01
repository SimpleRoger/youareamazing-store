"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "./Icons";
import { subscribe } from "@/lib/subscribe";

const STORAGE_KEY = "yaa_signup_seen";
const SHOW_AFTER_MS = 10_000;
const HIDDEN_ON_PATHS = ["/waitlist", "/cart"];
// Collage of real people wearing the clothes (Shopify product photos; the CDN resizes + converts them).
const CDN = "https://cdn.shopify.com/s/files/1/0705/7024/6444/files/";
const COLLAGE_PHOTOS = [
  "4BC1B0A4-E322-43CF-BF05-B497CC5A2D90.jpg?v=1735045551", // love my ex
  "IMG_5982.heic?v=1776230247",                            // be happy have fun tee
  "722CD7A6-2A34-4B99-A542-4CBAB7D3BEDF.jpg?v=1735045813", // for you
  "AB94436F-89A9-4283-B434-856C733CC2FF.jpg?v=1750134196", // face it
  "75B8CB22-646D-477A-B5D2-E9176E092040.jpg?v=1734523917", // handdrawn zip up
  "7C7B07E5-772C-4D7A-8E89-117D9E825B1F.jpg?v=1734782693", // life is beautiful polo
].map(f => `${CDN}${f}&width=300`);
// Never hold the popup back more than this long waiting for photos.
const PHOTO_WAIT_MAX_MS = 4_000;

/** Downloads the collage photos so they appear all at once; resolves even if some fail. */
function preloadPhotos(srcs: string[], maxWaitMs: number): Promise<void> {
  const all = Promise.all(srcs.map(src => new Promise<void>(resolve => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
  })));
  const cap = new Promise<void>(resolve => setTimeout(resolve, maxWaitMs));
  return Promise.race([all.then(() => {}), cap]);
}

// Set NEXT_PUBLIC_EMAIL_SIGNUP_ENABLED="true" on Railway to show it (build-time variable).
const SIGNUP_ENABLED = process.env.NEXT_PUBLIC_EMAIL_SIGNUP_ENABLED === "true";

// First-visit popup: join the list for new drops. No discount. Shown once per browser.
export default function EmailSignup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!SIGNUP_ENABLED || HIDDEN_ON_PATHS.includes(pathname)) return;
    try { if (localStorage.getItem(STORAGE_KEY)) return; } catch { return; }
    // Start downloading the photos now, during the wait, so the collage appears complete.
    let cancelled = false;
    const photosReady = preloadPhotos(COLLAGE_PHOTOS, SHOW_AFTER_MS + PHOTO_WAIT_MAX_MS);
    const t = setTimeout(() => { photosReady.then(() => { if (!cancelled) setOpen(true); }); }, SHOW_AFTER_MS);
    return () => { cancelled = true; clearTimeout(t); };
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
      await subscribe(email, "popup");
      setStatus("done");
      try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
    } catch (err) {
      setError((err as Error).message);
      setStatus("idle");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 p-4 transition-opacity duration-300 starting:opacity-0" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-title"
        className="relative w-full max-w-sm bg-white text-center shadow-2xl overflow-hidden transition duration-300 ease-out starting:opacity-0 starting:translate-y-3"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={close} className="absolute top-3 right-3 z-10 bg-white/90 rounded-full p-1 text-gray-600 hover:text-black" aria-label="Close">
          <X size={18} />
        </button>

        <div className="grid grid-cols-3 gap-0.5 bg-white" aria-hidden="true">
          {COLLAGE_PHOTOS.map(src => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="w-full aspect-square object-cover object-top" />
          ))}
        </div>

        <div className="px-6 py-8">

        {status === "done" ? (
          <>
            <h2 id="signup-title" className="text-[13px] uppercase tracking-widest font-medium mb-3">you&apos;re in ✓</h2>
            <p className="text-[12px] text-gray-500">We&apos;ll email you when something new drops.</p>
            <button onClick={close} className="mt-6 text-[11px] uppercase tracking-wider underline underline-offset-4">Keep shopping</button>
          </>
        ) : (
          <>
            <h2 id="signup-title" className="text-[13px] uppercase tracking-widest font-medium mb-2">join the list</h2>
            <p className="text-[12px] text-gray-500 mb-6">New drops and restocks, straight to your inbox. Nothing else.</p>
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
                {status === "sending" ? "Joining…" : "Join"}
              </button>
            </form>
            {error && <p className="text-[11px] text-red-600 mt-2">{error}</p>}
            <button onClick={close} className="mt-4 text-[10px] uppercase tracking-widest text-gray-400 hover:text-black">No thanks</button>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
