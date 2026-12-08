// Support inbox assistant. Server-only.
// Flow: Cloudflare Email Worker copies each email sent to support@ to /api/support/inbound →
// we look up the sender's Shopify orders, ask ChatGPT for a draft reply, and email the owner the
// draft with a "Review & send" link. Nothing reaches a customer until the owner presses Send.
//
// Env:
//   OPENAI_API_KEY          — OpenAI key used to write drafts
//   OPENAI_MODEL            — optional, defaults to DEFAULT_MODEL
//   SUPPORT_INBOUND_SECRET  — shared secret the Cloudflare worker sends in a header
//   SUPPORT_DRAFT_SECRET    — signs the review/send links
//   RESEND_API_KEY, CHAT_NOTIFY_EMAIL — send mail / where drafts go (owner's inbox)
import { createHmac, timingSafeEqual } from "node:crypto";
import { shopifyAdmin } from "@/lib/shopifyAdmin";
import { SITE_URL } from "@/lib/unsubscribe";
import { DISPATCH_TIME, DELIVERY_ESTIMATES, RETURN_WINDOW_DAYS, SUPPORT_EMAIL } from "@/lib/policies";
import { MULTIBUY_TIERS, FREE_SHIPPING_COUNTRIES } from "@/lib/offers";

export const SUPPORT_FROM = `You Are Amazing <${SUPPORT_EMAIL}>`;
export const STORE_DOMAIN = "youareamazing.lol";
const DEFAULT_MODEL = "gpt-5";
const DRAFT_LINK_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_MESSAGE_CHARS = 6000;
const MAX_ORDERS = 5;
const TRACKING_EVENTS_SHOWN = 4;

// Senders we never draft replies for: ourselves (prevents loops), bounces, no-reply robots.
const IGNORED_SENDER = /(@youareamazing\.lol$|mailer-daemon|postmaster|no-?reply|do-?not-?reply|notifications?@)/i;

export interface InboundEmail {
  from: string;
  fromName?: string;
  subject: string;
  text: string;
  messageId?: string;
  references?: string;
  isBulk: boolean; // newsletters / auto-replies
}

export function shouldDraft(email: InboundEmail) {
  return !email.isBulk && !!email.from && !IGNORED_SENDER.test(email.from) && !!email.text.trim();
}

// ---------- Shopify context ----------

interface OrderNode {
  name: string;
  createdAt: string;
  email: string | null;
  displayFinancialStatus: string;
  displayFulfillmentStatus: string;
  cancelledAt: string | null;
  totalPriceSet: { presentmentMoney: { amount: string; currencyCode: string } };
  totalRefundedSet: { presentmentMoney: { amount: string } };
  shippingAddress: { city: string | null; country: string | null } | null;
  lineItems: { nodes: { title: string; quantity: number; variantTitle: string | null }[] };
  fulfillments: {
    createdAt: string;
    trackingInfo: { number: string | null; company: string | null }[];
    events: { nodes: { happenedAt: string; message: string | null; status: string }[] };
  }[];
}

const ORDER_FIELDS = `name createdAt email displayFinancialStatus displayFulfillmentStatus cancelledAt
  totalPriceSet { presentmentMoney { amount currencyCode } } totalRefundedSet { presentmentMoney { amount } }
  shippingAddress { city country } lineItems(first: 10) { nodes { title quantity variantTitle } }
  fulfillments { createdAt trackingInfo { number company } events(first: 50) { nodes { happenedAt message status } } }`;

async function findOrders(email: InboundEmail): Promise<OrderNode[]> {
  const terms = [`email:"${email.from.replace(/"/g, "")}"`];
  // Customers often write from another address but quote the order number.
  const numbers = [...new Set(`${email.subject} ${email.text}`.match(/#\s?(\d{4,6})\b/g) ?? [])].slice(0, 3);
  for (const n of numbers) terms.push(`name:${n.replace(/\D/g, "")}`);
  const data = await shopifyAdmin<{ orders: { nodes: OrderNode[] } }>(
    `query($q: String!) { orders(first: ${MAX_ORDERS}, query: $q, sortKey: CREATED_AT, reverse: true) { nodes { ${ORDER_FIELDS} } } }`,
    { q: terms.join(" OR ") },
  );
  return data.orders.nodes;
}

function describeOrder(o: OrderNode) {
  const items = o.lineItems.nodes.map((l) => `${l.quantity}× ${l.title}${l.variantTitle ? ` (${l.variantTitle})` : ""}`).join(", ");
  const lines = [
    `Order ${o.name} — placed ${o.createdAt.slice(0, 10)} — ${items}`,
    `  Paid ${o.totalPriceSet.presentmentMoney.amount} ${o.totalPriceSet.presentmentMoney.currencyCode}, refunded ${o.totalRefundedSet.presentmentMoney.amount}; payment ${o.displayFinancialStatus}, fulfillment ${o.displayFulfillmentStatus}${o.cancelledAt ? ", CANCELLED" : ""}`,
    `  Ship to: ${[o.shippingAddress?.city, o.shippingAddress?.country].filter(Boolean).join(", ") || "n/a"}`,
  ];
  for (const f of o.fulfillments) {
    const t = f.trackingInfo[0];
    lines.push(`  Posted ${f.createdAt.slice(0, 10)}${t?.number ? ` — ${t.company ?? "tracking"} ${t.number}` : ""}`);
    const events = [...f.events.nodes].sort((a, b) => a.happenedAt.localeCompare(b.happenedAt)).slice(-TRACKING_EVENTS_SHOWN);
    for (const e of events) lines.push(`    ${e.happenedAt.slice(0, 10)} ${e.status}: ${e.message ?? ""}`);
  }
  return lines.join("\n");
}

// ---------- Draft with ChatGPT ----------

function storeFacts() {
  const delivery = DELIVERY_ESTIMATES.map((d) => `${d.region}: ${d.estimate}, shipping ${d.cost}`).join("; ");
  const deals = MULTIBUY_TIERS.map((t) => `${t.minItems}+ items ${t.percentOff}% off`).join(", ");
  return `- Dispatch: ${DISPATCH_TIME}. Delivery: ${delivery}. Free shipping in ${FREE_SHIPPING_COUNTRIES.join(", ")}.
- Returns: exchanges only within ${RETURN_WINDOW_DAYS} days of delivery, no change-of-mind refunds. Faulty or wrong items are refunded or replaced at our cost.
- Automatic multibuy deals: ${deals}.
- Support email: ${SUPPORT_EMAIL}. Website: ${SITE_URL}`;
}

const INSTRUCTIONS = `You draft email replies for "You Are Amazing", a small Australian streetwear brand (${SITE_URL}). The owner reviews every draft before it is sent.

Voice: warm, casual, short (2-6 sentences), lowercase-friendly but clear. No marketing, no discounts or promo codes, no emojis unless the customer used them. Sign off as "You Are Amazing".

Rules:
- Use only the facts below and the order data given. Never invent tracking events, dates or policies.
- Never promise a refund, replacement, discount or compensation. If the email needs a money decision or anything you can't answer from the data, still write a helpful holding reply and set needs_owner to true with a one-line note saying what the owner must decide.
- Supplier invoices, business enquiries, collabs, press and anything not from a customer: set needs_owner true and write a brief polite acknowledgement (or an empty draft if no reply makes sense).
- If no order matches, ask for their order number.

Store facts:
${storeFacts()}

Reply with JSON only: {"draft": string, "needs_owner": boolean, "note": string}`;

export interface Draft {
  draft: string;
  needsOwner: boolean;
  note: string;
  orderContext: string;
}

export async function writeDraft(email: InboundEmail): Promise<Draft> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  let orderContext: string;
  try {
    const orders = await findOrders(email);
    orderContext = orders.length ? orders.map(describeOrder).join("\n\n") : "No matching orders found.";
  } catch (err) {
    console.error("support: order lookup failed", err);
    orderContext = "Order lookup failed — don't assume anything about their order.";
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: INSTRUCTIONS },
        {
          role: "user",
          content: `Today: ${new Date().toISOString().slice(0, 10)}\n\nFrom: ${email.fromName ?? ""} <${email.from}>\nSubject: ${email.subject}\n\n${email.text.slice(0, MAX_MESSAGE_CHARS)}\n\n--- Their orders ---\n${orderContext}`,
        },
      ],
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${json.error?.message ?? ""}`);
  const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}");
  return {
    draft: String(parsed.draft ?? ""),
    needsOwner: Boolean(parsed.needs_owner),
    note: String(parsed.note ?? ""),
    orderContext,
  };
}

// ---------- Signed review links ----------

export interface ReplyPayload {
  to: string;
  subject: string;
  draft: string;
  inReplyTo?: string;
  references?: string;
  exp: number;
}

function draftSecret() {
  const s = process.env.SUPPORT_DRAFT_SECRET;
  if (!s) throw new Error("SUPPORT_DRAFT_SECRET not configured");
  return s;
}

function sign(data: string) {
  return createHmac("sha256", draftSecret()).update(data).digest("base64url");
}

export function encodeReply(p: Omit<ReplyPayload, "exp">) {
  const data = Buffer.from(JSON.stringify({ ...p, exp: Date.now() + DRAFT_LINK_TTL_MS })).toString("base64url");
  return `${data}.${sign(data)}`;
}

/** Returns the payload if the token is genuine and unexpired, else null. */
export function decodeReply(token: string): ReplyPayload | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const p = JSON.parse(Buffer.from(data, "base64url").toString()) as ReplyPayload;
  return p.exp > Date.now() ? p : null;
}

export function reviewUrl(token: string) {
  return `${SITE_URL}/support/reply?t=${token}`;
}

export function replySubject(subject: string) {
  return /^re:/i.test(subject.trim()) ? subject : `Re: ${subject}`;
}

// ---------- Sending ----------

export async function sendEmail(body: Record<string, unknown>) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY not configured");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text().catch(() => "")}`);
}

export function ownerEmail() {
  const to = process.env.CHAT_NOTIFY_EMAIL;
  if (!to) throw new Error("CHAT_NOTIFY_EMAIL not configured");
  return to;
}
