import { NextResponse } from "next/server";
import { isValidUnsubscribeToken, unsubscribeEmail } from "@/lib/unsubscribe";

// GET (link clicked in an email): sends the person to a confirm page, so link scanners
// that open every URL can't unsubscribe anyone by accident.
// POST (confirm button, or Gmail/Apple one-click via List-Unsubscribe-Post): unsubscribes.
function params(url: string) {
  const u = new URL(url);
  return { e: (u.searchParams.get("e") ?? "").trim().toLowerCase(), t: u.searchParams.get("t") ?? "" };
}

export async function GET(req: Request) {
  const { e, t } = params(req.url);
  const to = new URL("/unsubscribe", req.url);
  to.searchParams.set("e", e);
  to.searchParams.set("t", t);
  return NextResponse.redirect(to, 303);
}

export async function POST(req: Request) {
  const { e, t } = params(req.url);
  if (!e || !isValidUnsubscribeToken(e, t)) {
    return NextResponse.json({ error: "Invalid unsubscribe link" }, { status: 400 });
  }
  try {
    await unsubscribeEmail(e);
  } catch (err) {
    console.error("unsubscribe failed", err);
    return NextResponse.json({ error: "Couldn't unsubscribe — please email support" }, { status: 500 });
  }
  // One-click clients only need a 2xx; the confirm form follows this to the done page.
  const accept = req.headers.get("accept") ?? "";
  if (accept.includes("text/html")) return NextResponse.redirect(new URL("/unsubscribe?done=1", req.url), 303);
  return NextResponse.json({ ok: true });
}
