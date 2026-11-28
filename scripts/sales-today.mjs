#!/usr/bin/env node
// Prints today's orders and revenue (in the shop's timezone) via the Shopify Admin API.
// Needs SHOPIFY_ADMIN_ACCESS_TOKEN (read_orders scope) in .env.local or .env.
// Usage: npm run sales            (today)
//        npm run sales -- 2026-11-27   (a specific day)

import { readFileSync, existsSync } from "node:fs";

const ENV_FILES = [".env.local", ".env"];
const DEFAULT_API_VERSION = "2026-10";
const PAGE_SIZE = 250;

function loadEnv() {
  for (const file of ENV_FILES) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  }
}

loadEnv();

const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN ?? process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const API_VERSION = process.env.SHOPIFY_ADMIN_API_VERSION ?? DEFAULT_API_VERSION;
const CLIENT_ID = process.env.SHOPIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET;

if (!DOMAIN) {
  console.error("Missing SHOPIFY_STORE_DOMAIN in .env.local / .env");
  process.exit(1);
}

// Either a static Admin token (legacy custom app, shpat_...) or a Dev Dashboard app's
// client ID + secret, exchanged for a short-lived token via the client credentials grant.
async function getToken() {
  if (process.env.SHOPIFY_ADMIN_ACCESS_TOKEN) return process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  if (!CLIENT_ID || !CLIENT_SECRET) {
    console.error("Set SHOPIFY_ADMIN_ACCESS_TOKEN, or SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET, in .env.local / .env");
    process.exit(1);
  }
  const res = await fetch(`https://${DOMAIN}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: CLIENT_ID, client_secret: CLIENT_SECRET }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    console.error(`Couldn't get an access token (HTTP ${res.status}):`, JSON.stringify(json));
    process.exit(1);
  }
  return json.access_token;
}

const TOKEN = await getToken();

async function admin(query, variables = {}) {
  const res = await fetch(`https://${DOMAIN}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) {
    console.error(`Shopify Admin API error (HTTP ${res.status}):`, JSON.stringify(json.errors ?? json, null, 2));
    process.exit(1);
  }
  return json.data;
}

// UTC offset (e.g. "-08:00") of a timezone at a given instant.
function tzOffset(timeZone, date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" }).formatToParts(date);
  const name = parts.find(p => p.type === "timeZoneName")?.value ?? "GMT";
  return name === "GMT" ? "+00:00" : name.replace("GMT", "");
}

// YYYY-MM-DD of an instant in a timezone.
function ymd(timeZone, date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function nextDay(day) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const ORDERS_QUERY = `
  query Orders($query: String!, $after: String) {
    orders(first: ${PAGE_SIZE}, after: $after, query: $query, sortKey: CREATED_AT) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        createdAt
        cancelledAt
        test
        displayFinancialStatus
        totalPriceSet { shopMoney { amount currencyCode } }
        lineItems(first: 50) { nodes { title quantity } }
      }
    }
  }
`;

const { shop } = await admin(`{ shop { name ianaTimezone currencyCode } }`);
const tz = shop.ianaTimezone;
const day = process.argv[2] ?? ymd(tz, new Date());
const end = nextDay(day);
const start = `${day}T00:00:00${tzOffset(tz, new Date(`${day}T12:00:00Z`))}`;
const finish = `${end}T00:00:00${tzOffset(tz, new Date(`${end}T12:00:00Z`))}`;

const orders = [];
let after = null;
do {
  const data = await admin(ORDERS_QUERY, { query: `created_at:>='${start}' AND created_at:<'${finish}'`, after });
  orders.push(...data.orders.nodes);
  after = data.orders.pageInfo.hasNextPage ? data.orders.pageInfo.endCursor : null;
} while (after);

const real = orders.filter(o => !o.test && !o.cancelledAt);
const skipped = orders.length - real.length;
const revenue = real.reduce((sum, o) => sum + Number(o.totalPriceSet.shopMoney.amount), 0);
const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: shop.currencyCode }).format(n);

console.log(`\n${shop.name} — ${day} (${tz})`);
console.log(`Orders:  ${real.length}`);
console.log(`Revenue: ${money(revenue)}`);
if (real.length) console.log(`Average: ${money(revenue / real.length)}`);
if (skipped) console.log(`(excluded ${skipped} test/cancelled)`);

if (real.length) {
  console.log("");
  for (const o of real) {
    const time = new Date(o.createdAt).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
    const items = o.lineItems.nodes.map(li => `${li.quantity}× ${li.title}`).join(", ");
    console.log(`  ${o.name.padEnd(7)} ${time.padStart(8)}  ${money(Number(o.totalPriceSet.shopMoney.amount)).padStart(10)}  ${o.displayFinancialStatus.toLowerCase().padEnd(10)}  ${items}`);
  }
}
console.log("");
