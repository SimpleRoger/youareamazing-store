"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCountry } from "@/lib/useCountry";
import { MULTIBUY_TIERS, hasFreeShipping } from "@/lib/offers";
import { SHOP_RATING } from "@/lib/reviews";

// Main messages (shipping + multibuy) show every round and stay up longer;
// one extra message slots in after them each round, taking turns.
const MAIN_MS = 4000;
const EXTRA_MS = 2500;

interface Message {
  text: string;
  href?: string;
}

function shippingLabel(country: string | null) {
  if (hasFreeShipping(country)) return "🇦🇺 Free Shipping";
  if (country === "US") return "🇺🇸 Ships to USA";
  if (country === "GB") return "🇬🇧 Ships to UK";
  if (country === "CA") return "🇨🇦 Ships to Canada";
  return "🌏 Worldwide Shipping";
}

const MULTIBUY_MESSAGES: Message[] = MULTIBUY_TIERS.map((t, i) => ({
  text: `Buy ${t.minItems}${i === MULTIBUY_TIERS.length - 1 ? "+" : ""} = ${t.percentOff}% off`,
}));

const EXTRA_MESSAGES: Message[] = [
  { text: "New: I heart zip up", href: "/products/i-heart-zip-up" },
  { text: `★ ${SHOP_RATING.average} from ${SHOP_RATING.count} reviews` },
  { text: "Easy returns within 30 days" },
];

export default function AnnouncementBar() {
  const country = useCountry();
  const main: Message[] = [{ text: shippingLabel(country) }, ...MULTIBUY_MESSAGES];
  const roundLength = main.length + 1;

  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  const posInRound = step % roundLength;
  const isExtra = posInRound === main.length;
  const msg = isExtra
    ? EXTRA_MESSAGES[Math.floor(step / roundLength) % EXTRA_MESSAGES.length]
    : main[posInRound];

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setStep((s) => s + 1), isExtra ? EXTRA_MS : MAIN_MS);
    return () => clearTimeout(id);
  }, [paused, step, isExtra]);

  const content = (
    <span
      key={step}
      className="inline-block transition duration-500 starting:opacity-0 starting:translate-y-1.5 motion-reduce:transition-none"
    >
      {msg.text}
    </span>
  );

  return (
    <div className="bg-black text-white text-[10px] text-center py-2 px-4 tracking-widest uppercase whitespace-nowrap overflow-hidden">
      {/* Desktop has room for shipping + every multibuy deal at once. */}
      <div className="hidden md:flex justify-center gap-6">
        {main.map((m, i) => (
          <span key={m.text}>{i > 0 && <span className="mr-6 opacity-50">·</span>}{m.text}</span>
        ))}
      </div>
      {/* Mobile rotates through them one at a time. */}
      <div
        className="md:hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-live="polite"
      >
        {msg.href ? <Link href={msg.href} className="hover:underline underline-offset-2">{content}</Link> : content}
      </div>
    </div>
  );
}
