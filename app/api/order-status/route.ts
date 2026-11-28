import { NextResponse } from "next/server";
import { shopifyAdmin } from "@/lib/shopifyAdmin";
import { allow, clientIp } from "@/lib/rateLimit";
import { isValidEmail, type OrderStatusResult } from "@/lib/chat";

// Order lookup for the chat widget. Requires order number AND the email on the order,
// and returns the same "not found" either way so it can't be used to probe orders.

const LOOKUPS_PER_WINDOW = 10;
const WINDOW_MS = 10 * 60 * 1000;
const NOT_FOUND = "We couldn't find an order with that number and email. Double-check both, or send us a message.";

const DELIVERY_STATUS: Record<string, OrderStatusResult["status"]> = {
  DELIVERED: "delivered",
  OUT_FOR_DELIVERY: "out_for_delivery",
  IN_TRANSIT: "in_transit",
  ATTEMPTED_DELIVERY: "attention",
  FAILURE: "attention",
  CANCELED: "cancelled",
};

interface OrderNode {
  name: string;
  email: string | null;
  createdAt: string;
  cancelledAt: string | null;
  displayFulfillmentStatus: string;
  fulfillments: { createdAt: string; displayStatus: string | null; trackingInfo: { company: string | null; number: string | null; url: string | null }[] }[];
}

export async function POST(req: Request) {
  if (!allow(`order:${clientIp(req)}`, LOOKUPS_PER_WINDOW, WINDOW_MS)) {
    return NextResponse.json({ error: "Too many tries — please wait a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const number = String(body.orderNumber ?? "").replace(/[^0-9]/g, "");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!number || !isValidEmail(email)) {
    return NextResponse.json({ error: "Enter your order number and the email you ordered with." }, { status: 400 });
  }

  try {
    const data = await shopifyAdmin<{ orders: { nodes: OrderNode[] } }>(
      `query($q: String!) { orders(first: 1, query: $q) { nodes {
        name email createdAt cancelledAt displayFulfillmentStatus
        fulfillments { createdAt displayStatus trackingInfo { company number url } }
      } } }`,
      { q: `name:#${number}` },
    );
    const order = data.orders.nodes[0];
    if (!order || order.email?.toLowerCase() !== email) {
      return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    }

    const latest = [...order.fulfillments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    let status: OrderStatusResult["status"] = "processing";
    if (order.cancelledAt) status = "cancelled";
    else if (latest) status = DELIVERY_STATUS[latest.displayStatus ?? ""] ?? "shipped";

    const result: OrderStatusResult = {
      orderName: order.name,
      placedAt: order.createdAt,
      status,
      tracking: order.fulfillments.flatMap(f => f.trackingInfo).filter(t => t.number || t.url),
    };
    return NextResponse.json(result);
  } catch (e) {
    console.error("order-status:", e);
    return NextResponse.json({ error: "Something went wrong — please send us a message instead." }, { status: 500 });
  }
}
