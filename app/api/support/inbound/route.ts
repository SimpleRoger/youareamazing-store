import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import PostalMime from "postal-mime";
import {
  encodeReply, ownerEmail, replySubject, reviewUrl, sendEmail, shouldDraft, writeDraft, SUPPORT_FROM,
  type InboundEmail,
} from "@/lib/supportInbox";

// Receives a raw copy of every email sent to support@ from the Cloudflare Email Worker
// (cloudflare/support-email-worker). The original still lands in Gmail as before; this only
// emails the owner a drafted reply to approve.

export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.SUPPORT_INBOUND_SECRET;
  const given = req.headers.get("x-support-secret") ?? "";
  if (!secret) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = await PostalMime.parse(await req.arrayBuffer());
  const header = (name: string) => parsed.headers.find((h) => h.key === name)?.value ?? "";
  const email: InboundEmail = {
    from: (parsed.replyTo?.[0]?.address ?? parsed.from?.address ?? "").toLowerCase(),
    fromName: parsed.from?.name,
    subject: parsed.subject ?? "(no subject)",
    text: parsed.text ?? (parsed.html ?? "").replace(/<[^>]+>/g, " "),
    messageId: parsed.messageId,
    references: [header("references"), parsed.messageId].filter(Boolean).join(" "),
    isBulk:
      /^auto-/i.test(header("auto-submitted")) ||
      /bulk|list|junk/i.test(header("precedence")) ||
      !!header("list-unsubscribe"),
  };

  if (!shouldDraft(email)) return NextResponse.json({ ok: true, skipped: true });

  try {
    const d = await writeDraft(email);
    const token = encodeReply({
      to: email.from,
      subject: replySubject(email.subject),
      draft: d.draft,
      inReplyTo: email.messageId,
      references: email.references,
    });
    const flag = d.needsOwner ? "⚠️ Needs you" : "✉️ Draft ready";
    await sendEmail({
      from: SUPPORT_FROM,
      to: [ownerEmail()],
      subject: `${flag}: ${email.subject}`,
      html: `
<p><b>${escapeHtml(email.fromName ? `${email.fromName} <${email.from}>` : email.from)}</b></p>
${d.needsOwner && d.note ? `<p style="background:#fff3cd;padding:8px">⚠️ ${escapeHtml(d.note)}</p>` : ""}
<p style="color:#555">Their message:</p>
<blockquote style="border-left:3px solid #ccc;margin:0;padding-left:10px;white-space:pre-wrap">${escapeHtml(email.text.slice(0, 3000))}</blockquote>
<p style="color:#555">Draft reply:</p>
<div style="background:#f4f4f4;padding:10px;white-space:pre-wrap">${escapeHtml(d.draft || "(no reply suggested)")}</div>
<p><a href="${reviewUrl(token)}" style="display:inline-block;background:#000;color:#fff;padding:10px 18px;text-decoration:none">Review &amp; send</a></p>
<details><summary style="color:#555">Order info used</summary><pre style="white-space:pre-wrap;font-size:12px">${escapeHtml(d.orderContext)}</pre></details>`,
    });
  } catch (err) {
    // Still a 200 so the worker doesn't retry; the email is safe in Gmail either way.
    console.error("support inbound: draft failed", err);
    return NextResponse.json({ ok: false });
  }
  return NextResponse.json({ ok: true });
}
