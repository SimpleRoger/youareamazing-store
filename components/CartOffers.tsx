"use client";

import { useCountry } from "@/lib/useCountry";
import {
  MULTIBUY_TIERS,
  INTL_FREE_SHIPPING_THRESHOLD,
  currentTier,
  nextTier,
  hasFreeShipping,
} from "@/lib/offers";

const MAX_TIER_ITEMS = MULTIBUY_TIERS[MULTIBUY_TIERS.length - 1].minItems;

function formatAud(n: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }).format(n);
}

// Progress toward the multi-buy discount + shipping message, shown at the top of the cart.
export default function CartOffers({ itemCount, subtotal }: { itemCount: number; subtotal: number }) {
  const country = useCountry();
  const tier = currentTier(itemCount);
  const next = nextTier(itemCount);
  const progress = Math.min(itemCount / MAX_TIER_ITEMS, 1) * 100;

  let shipping: string | null = null;
  if (hasFreeShipping(country)) {
    shipping = "Free shipping to Australia ✓";
  } else if (country && INTL_FREE_SHIPPING_THRESHOLD !== null) {
    const remaining = INTL_FREE_SHIPPING_THRESHOLD - subtotal;
    shipping = remaining > 0
      ? `${formatAud(remaining)} away from free shipping`
      : "You've unlocked free shipping ✓";
  }

  return (
    <div className="px-6 py-3 border-b border-gray-100 bg-gray-50 space-y-2">
      <p className="text-[11px] uppercase tracking-widest text-center">
        {next ? (
          <>
            Add <strong>{next.minItems - itemCount}</strong> more item{next.minItems - itemCount > 1 ? "s" : ""} for{" "}
            <strong>{next.percentOff}% off</strong>
          </>
        ) : (
          <>You&apos;ve unlocked <strong>{tier?.percentOff}% off</strong> ✓</>
        )}
      </p>
      <div className="h-1 bg-gray-200 overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-black transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>
      {tier && next && (
        <p className="text-[10px] text-gray-500 text-center">{tier.percentOff}% off applied at checkout</p>
      )}
      {shipping && <p className="text-[10px] text-gray-500 text-center">{shipping}</p>}
    </div>
  );
}
