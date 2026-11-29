// Store policies shown on /support. Single source of truth — keep in sync with the Refund and
// Shipping policies in Shopify admin → Settings → Policies (those appear at checkout).
//
// Dispatch/delivery estimates are based on actual orders (Oct–Nov 2026): median ~6 days to post;
// delivery median ~6 days in AU and ~13 days internationally.

export const DISPATCH_TIME = "5–10 business days";
export const DELIVERY_ESTIMATES = [
  { region: "Australia", estimate: "about 1–2 weeks after posting", cost: "Free" },
  { region: "International", estimate: "about 2–3 weeks after posting", cost: "Calculated at checkout" },
] as const;

// Exchanges only (no change-of-mind refunds); faulty/wrong items are refunded or replaced at our cost.
export const RETURN_WINDOW_DAYS = 14;
export const SUPPORT_EMAIL = "support@youareamazing.lol";
