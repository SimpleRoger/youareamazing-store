import { NextResponse } from "next/server";
import { decodeReply, ownerEmail, sendEmail, SUPPORT_FROM } from "@/lib/supportInbox";

// The Send button on /support/reply. The signed token fixes who it goes to and the subject;
// the body is whatever the owner left in the text box. A copy goes to the owner's inbox.
const MAX_REPLY_CHARS = 10_000;

export async function POST(req: Request) {
  const form = await req.formData();
  const token = String(form.get("t") ?? "");
  const body = String(form.get("body") ?? "").trim().slice(0, MAX_REPLY_CHARS);
  const p = decodeReply(token);
  if (!p) return NextResponse.json({ error: "This link is invalid or expired — reply from Gmail instead." }, { status: 400 });
  if (!body) return NextResponse.redirect(new URL(`/support/reply?t=${token}&error=empty`, req.url), 303);

  const headers: Record<string, string> = {};
  if (p.inReplyTo) headers["In-Reply-To"] = p.inReplyTo;
  if (p.references) headers["References"] = p.references;

  try {
    await sendEmail({ from: SUPPORT_FROM, to: [p.to], bcc: [ownerEmail()], subject: p.subject, text: body, headers });
  } catch (err) {
    console.error("support send failed", err);
    return NextResponse.redirect(new URL(`/support/reply?t=${token}&error=send`, req.url), 303);
  }
  return NextResponse.redirect(new URL(`/support/reply?sent=1`, req.url), 303);
}
