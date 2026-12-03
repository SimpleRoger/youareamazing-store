// Signed one-click unsubscribe links for marketing emails. Server-only: reads UNSUBSCRIBE_SECRET.
// The token is an HMAC of the lowercased email, so a link only works for the address it was made for.
import { createHmac, timingSafeEqual } from "node:crypto";
import { shopifyAdmin } from "@/lib/shopifyAdmin";

export const SITE_URL = "https://youareamazing.lol";

function secret() {
  const s = process.env.UNSUBSCRIBE_SECRET;
  if (!s) throw new Error("UNSUBSCRIBE_SECRET not configured");
  return s;
}

export function unsubscribeToken(email: string) {
  return createHmac("sha256", secret()).update(email.trim().toLowerCase()).digest("base64url");
}

export function isValidUnsubscribeToken(email: string, token: string) {
  const expected = Buffer.from(unsubscribeToken(email));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(email: string) {
  const e = email.trim().toLowerCase();
  return `${SITE_URL}/api/unsubscribe?e=${encodeURIComponent(e)}&t=${unsubscribeToken(e)}`;
}

/** Marks the Shopify customer with this email as unsubscribed from email marketing. */
export async function unsubscribeEmail(email: string) {
  const found = await shopifyAdmin<{ customers: { nodes: { id: string; defaultEmailAddress: { emailAddress: string } | null }[] } }>(
    `query($q: String!) { customers(first: 5, query: $q) { nodes { id defaultEmailAddress { emailAddress } } } }`,
    { q: `email:"${email.replace(/"/g, "")}"` },
  );
  const customer = found.customers.nodes.find(
    (c) => c.defaultEmailAddress?.emailAddress.toLowerCase() === email.toLowerCase(),
  );
  if (!customer) return; // nothing to unsubscribe
  await shopifyAdmin(
    `mutation($i: CustomerEmailMarketingConsentUpdateInput!) {
      customerEmailMarketingConsentUpdate(input: $i) { userErrors { message } }
    }`,
    { i: { customerId: customer.id, emailMarketingConsent: { marketingState: "UNSUBSCRIBED", marketingOptInLevel: "SINGLE_OPT_IN" } } },
  );
}
