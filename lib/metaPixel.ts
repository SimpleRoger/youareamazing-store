// Thin wrapper around the Meta (Facebook) pixel. No-ops when the pixel isn't configured/loaded.
// Purchase events are NOT sent from here — checkout happens on Shopify, so Purchase must come
// from Shopify's "Facebook & Instagram" sales channel connected to the same pixel.

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

type FbqParams = Record<string, unknown>;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackPixel(event: "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "Lead", params?: FbqParams) {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", event, params);
}

// Shopify GIDs look like gid://shopify/ProductVariant/123 — Meta catalogs use the numeric id.
export function numericId(gid: string) {
  return gid.split("/").pop() ?? gid;
}
