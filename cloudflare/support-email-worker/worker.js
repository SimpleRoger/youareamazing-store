// Cloudflare Email Worker for support@youareamazing.lol.
// 1. Forwards every email to the owner's Gmail, exactly like the old routing rule.
// 2. Posts a raw copy to the store app, which emails the owner a drafted reply to approve.
// If step 2 fails, nothing is lost: the email is already in Gmail.
//
// Worker variables (Settings → Variables and Secrets):
//   FORWARD_TO              — owner's Gmail (must be a verified destination address in Email Routing)
//   SUPPORT_INBOUND_SECRET  — secret; same value as SUPPORT_INBOUND_SECRET in Railway
//   INBOUND_URL             — optional, defaults to the production endpoint

const DEFAULT_INBOUND_URL = "https://youareamazing.lol/api/support/inbound";

export default {
  async email(message, env, ctx) {
    const raw = await new Response(message.raw).arrayBuffer();
    await message.forward(env.FORWARD_TO);

    ctx.waitUntil(
      fetch(env.INBOUND_URL || DEFAULT_INBOUND_URL, {
        method: "POST",
        headers: { "Content-Type": "message/rfc822", "X-Support-Secret": env.SUPPORT_INBOUND_SECRET },
        body: raw,
      }).catch((err) => console.error("inbound post failed", err)),
    );
  },
};
