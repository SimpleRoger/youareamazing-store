import { NextResponse } from "next/server";
import { shopifyAdmin } from "@/lib/shopifyAdmin";
import { isValidEmail } from "@/lib/chat";

// Saves an email as a Shopify customer subscribed to email marketing (no discount code; the brand
// doesn't do discount sign-ups). Needs the Admin app to have read_customers + write_customers.
const ALLOWED_SOURCES = ["popup", "waitlist"] as const;

const SUBSCRIBED = {
  marketingState: "SUBSCRIBED",
  marketingOptInLevel: "SINGLE_OPT_IN",
};

type UserError = { field: string[] | null; message: string };

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const source = ALLOWED_SOURCES.find(s => s === body.source) ?? "popup";

  if (!isValidEmail(email)) {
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

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("subscribe:", e);
    return NextResponse.json({ error: "Couldn't sign you up — please try again" }, { status: 500 });
  }
}
