import { NextResponse } from "next/server";
import { allow, clientIp } from "@/lib/rateLimit";
import { isValidEmail, MAX_MESSAGE_LENGTH } from "@/lib/chat";

// Chat "send a message": emails the store owner with Reply-To set to the customer,
// so replying in your mail app goes straight to them. Sent via Resend (https://resend.com).
//   RESEND_API_KEY      — Resend API key
//   CHAT_NOTIFY_EMAIL   — where messages are delivered (the store owner's inbox)
//   CHAT_FROM_EMAIL     — optional sender; defaults to Resend's shared address, which can
//                         only deliver to your own Resend account email until you verify a domain.

const MESSAGES_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60 * 1000;
const SUBJECT_PREVIEW_LENGTH = 60;
const DEFAULT_FROM = "You Are Amazing Chat <onboarding@resend.dev>";

export async function POST(req: Request) {
  if (!allow(`contact:${clientIp(req)}`, MESSAGES_PER_WINDOW, WINDOW_MS)) {
    return NextResponse.json({ error: "Too many messages — please wait a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const message = String(body.message ?? "").trim();
  const page = String(body.page ?? "").slice(0, 300);
  const honeypot = String(body.website ?? "");

  if (honeypot) return NextResponse.json({ ok: true }); // bots fill hidden fields
  if (!isValidEmail(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  if (!message) return NextResponse.json({ error: "Please write a message." }, { status: 400 });
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ error: `Please keep it under ${MAX_MESSAGE_LENGTH} characters.` }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CHAT_NOTIFY_EMAIL;
  if (!apiKey || !to) {
    console.error("contact: RESEND_API_KEY / CHAT_NOTIFY_EMAIL not configured");
    return NextResponse.json({ error: "Messages aren't available right now — please email us instead." }, { status: 503 });
  }

  const preview = message.replace(/\s+/g, " ").slice(0, SUBJECT_PREVIEW_LENGTH);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CHAT_FROM_EMAIL || DEFAULT_FROM,
      to: [to],
      reply_to: email,
      subject: `💬 ${preview}${message.length > SUBJECT_PREVIEW_LENGTH ? "…" : ""}`,
      text: `${message}\n\n— ${email}\nPage: ${page || "unknown"}\n\nHit reply to answer them directly.`,
    }),
  });

  if (!res.ok) {
    console.error("contact: Resend error", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "Couldn't send — please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
