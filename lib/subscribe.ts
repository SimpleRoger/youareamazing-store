import { trackPixel } from "@/lib/metaPixel";

export type SubscribeSource = "popup" | "waitlist";

// Client helper for /api/subscribe. Returns the welcome code (popup only) or throws a user-facing message.
export async function subscribe(email: string, source: SubscribeSource): Promise<string | null> {
  const res = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, source }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error ?? "Couldn't sign you up — please try again");
  trackPixel("Lead", { content_name: source });
  return json.code ?? null;
}
