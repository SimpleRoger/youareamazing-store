// Single source of truth for store offers shown in the UI.
// These must match the automatic discounts and shipping rates configured in Shopify admin —
// the storefront only *advertises* them; Shopify applies them at checkout.

// Shopify automatic discounts: "Buy 2 Get 10% Off" and "Buy 3+ Get 15% Off".
export const MULTIBUY_TIERS = [
  { minItems: 2, percentOff: 10 },
  { minItems: 3, percentOff: 15 },
] as const;

// Countries that get free shipping on every order (Shopify shipping rate = $0).
export const FREE_SHIPPING_COUNTRIES = ["AU"] as const;

// Free international shipping over this subtotal (AUD). Set to a number ONLY after creating
// a matching free rate in Shopify admin → Settings → Shipping; null hides the message.
export const INTL_FREE_SHIPPING_THRESHOLD: number | null = null;

export function currentTier(itemCount: number) {
  return [...MULTIBUY_TIERS].reverse().find(t => itemCount >= t.minItems) ?? null;
}

export function nextTier(itemCount: number) {
  return MULTIBUY_TIERS.find(t => itemCount < t.minItems) ?? null;
}

export function hasFreeShipping(country: string | null) {
  return !!country && (FREE_SHIPPING_COUNTRIES as readonly string[]).includes(country);
}
