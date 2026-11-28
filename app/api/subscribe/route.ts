import { NextResponse } from "next/server";
import { shopifyAdmin } from "@/lib/shopifyAdmin";

// Saves an email as a Shopify customer subscribed to email marketing, then returns the
// welcome discount code. Needs the Admin app to have read_customers + write_customers.
// WELCOME_DISCOUNT_CODE must exist in Shopify admin → Discounts (e.g. 10% off, once per customer).

const WELCOME_DISCOUNT_CODE = process.env.WELCOME_DISCOUNT_CODE ?? "";
const ALLOWED_SOURCES = ["popup", "waitlist"] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;

const SUBSCRIBED = {
  marketingState: "SUBSCRIBED",
  marketingOptInLevel: "SINGLE_OPT_IN",
};

type UserError = { field: string[] | null; message: string };

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const source = ALLOWED_SOURCES.find(s => s === body.source) ?? "popup";

  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });
  }

  try {
    const created = await shopifyAdmin<{ customerCreate: { customer: { id: string } | null; userErrors: UserError[] } }>(
      `mutation($input: CustomerInput!) { customerCreate(input: $input) { customer { id } userErrors { field message } } }`,
      { input: { email, tags: ["newsletter", source], emailMarketingConsent: SUBSCRIBED } },
    );

    if (!created.customerCreate.customer) {
      // Most likely the email already belongs to a customer — subscribe them instead.
      const found = await shopifyAdmin<{ customers: { nodes: { id: string }[] } }>(
        `query($q: String!) { customers(first: 1, query: $q) { nodes { id } } }`,
        { q: `email:"${email.replace(/"/g, "")}"` },
      );
      const id = found.customers.nodes[0]?.id;
      if (!id) {
        console.error("subscribe: customerCreate failed", created.customerCreate.userErrors);
        return NextResponse.json({ error: "Couldn't sign you up — please try again" }, { status: 500 });
      }
      await shopifyAdmin(
        `mutation($input: CustomerEmailMarketingConsentUpdateInput!) {
          customerEmailMarketingConsentUpdate(input: $input) { userErrors { field message } }
        }`,
        { input: { customerId: id, emailMarketingConsent: SUBSCRIBED } },
      );
    }

    return NextResponse.json({ ok: true, code: source === "popup" ? WELCOME_DISCOUNT_CODE || null : null });
  } catch (e) {
    console.error("subscribe:", e);
    return NextResponse.json({ error: "Couldn't sign you up — please try again" }, { status: 500 });
  }
}
