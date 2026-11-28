"use client";

import { useCountry } from "@/lib/useCountry";
import { MULTIBUY_TIERS, hasFreeShipping } from "@/lib/offers";

function shippingLabel(country: string | null) {
  if (hasFreeShipping(country)) return "🇦🇺 Free Shipping";
  if (country === "US") return "🇺🇸 Ships to USA";
  if (country === "GB") return "🇬🇧 Ships to UK";
  if (country === "CA") return "🇨🇦 Ships to Canada";
  return "🌏 Worldwide Shipping";
}

const MULTIBUY_LABEL = MULTIBUY_TIERS.map((t, i) =>
  `${t.minItems}${i === MULTIBUY_TIERS.length - 1 ? "+" : ""} items = ${t.percentOff}% off`
).join("  ·  ");

export default function AnnouncementBar() {
  const country = useCountry();

  return (
    <div className="bg-black text-white text-[10px] text-center py-2 px-4 tracking-widest uppercase whitespace-nowrap overflow-hidden">
      {shippingLabel(country)}&nbsp; · &nbsp;{MULTIBUY_LABEL}
    </div>
  );
}
