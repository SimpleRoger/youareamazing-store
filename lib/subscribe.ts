import { trackPixel } from "@/lib/metaPixel";

export type SubscribeSource = "popup" | "waitlist";

// Client helper for /api/subscribe. Throws a user-facing message on failure.
export async function subscribe(email: string, source: SubscribeSource): Promise<void> {
  const res = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, source }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error ?? "Couldn't sign you up — please try again");
  trackPixel("Lead", { content_name: source });
}
