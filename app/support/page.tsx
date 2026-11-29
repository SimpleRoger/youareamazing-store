import type { Metadata } from "next";
import OpenChatButton from "@/components/OpenChatButton";
import { MULTIBUY_TIERS } from "@/lib/offers";
import { DISPATCH_TIME, DELIVERY_ESTIMATES, RETURN_WINDOW_DAYS, SUPPORT_EMAIL } from "@/lib/policies";

export const metadata: Metadata = {
  title: "Support — You Are Amazing",
  description: "Order tracking, shipping, exchanges and contact for You Are Amazing.",
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="py-8 border-t border-gray-100 scroll-mt-24">
      <h2 className="text-[12px] uppercase tracking-widest font-medium mb-4">{title}</h2>
      <div className="text-[14px] leading-relaxed text-gray-700 space-y-3">{children}</div>
    </section>
  );
}

export default function SupportPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      <h1 className="text-[13px] uppercase tracking-widest font-medium mb-2">support</h1>
      <p className="text-[14px] text-gray-500 mb-8">Questions about an order, sizing or returns — we&apos;re here.</p>

      <div className="flex flex-wrap gap-3 mb-10">
        <OpenChatButton view="track">Track my order</OpenChatButton>
        <OpenChatButton view="message" variant="secondary">Message us</OpenChatButton>
      </div>

      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] uppercase tracking-widest text-gray-500 mb-2">
        <a href="#shipping" className="hover:text-black">Shipping</a>
        <a href="#returns" className="hover:text-black">Exchanges</a>
        <a href="#faulty" className="hover:text-black">Faulty items</a>
        <a href="#sizing" className="hover:text-black">Sizing</a>
        <a href="#contact" className="hover:text-black">Contact</a>
      </nav>

      <Section id="shipping" title="Shipping">
        <p>Orders are posted within <strong>{DISPATCH_TIME}</strong> from Australia with Australia Post. You&apos;ll get an email with tracking as soon as yours ships.</p>
        <table className="w-full text-left text-[13px] border border-gray-100">
          <thead className="bg-gray-50 text-[11px] uppercase tracking-widest text-gray-500">
            <tr><th className="px-3 py-2 font-medium">Where</th><th className="px-3 py-2 font-medium">Delivery</th><th className="px-3 py-2 font-medium">Cost</th></tr>
          </thead>
          <tbody>
            {DELIVERY_ESTIMATES.map(d => (
              <tr key={d.region} className="border-t border-gray-100">
                <td className="px-3 py-2">{d.region}</td>
                <td className="px-3 py-2">{d.estimate}</td>
                <td className="px-3 py-2">{d.cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>International orders may be charged import duties or taxes by the destination country; these are the customer&apos;s responsibility.</p>
        <p>
          Buying more than one piece? {MULTIBUY_TIERS.map(t => `${t.minItems}${t === MULTIBUY_TIERS[MULTIBUY_TIERS.length - 1] ? "+" : ""} items = ${t.percentOff}% off`).join(", ")} — applied automatically at checkout.
        </p>
      </Section>

      <Section id="returns" title="Exchanges">
        <p>Wrong size, or want something else? You can exchange within <strong>{RETURN_WINDOW_DAYS} days of delivery</strong> for a different size or another item.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Items must be unworn, unwashed and have their tags attached.</li>
          <li>You cover postage to send it back (we recommend a tracked service) — we&apos;ll post your exchange to you for free.</li>
          <li>Swapping to a pricier item? Just pay the difference.</li>
          <li>We don&apos;t offer refunds for change of mind.</li>
          <li>Underwear can&apos;t be exchanged for hygiene reasons unless it&apos;s faulty.</li>
        </ul>
        <p>To start an exchange, <strong>message us with your order number</strong> and what you&apos;d like instead, and we&apos;ll send the return address.</p>
      </Section>

      <Section id="faulty" title="Faulty or wrong items">
        <p>If something arrives damaged, faulty or isn&apos;t what you ordered, message us with your order number and a photo. We&apos;ll cover return postage and send a replacement or refund — your choice. This doesn&apos;t affect your rights under Australian Consumer Law.</p>
      </Section>

      <Section id="sizing" title="Sizing">
        <p>Every product page has a <strong>size guide</strong> with measurements for that piece. Between sizes or unsure? Message us and we&apos;ll help you pick.</p>
      </Section>

      <Section id="contact" title="Contact">
        <p>The fastest way to reach us is the chat button in the corner — we reply by email, usually within a day.</p>
        <p>Or email <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-4 text-black">{SUPPORT_EMAIL}</a>.</p>
        <div className="pt-2"><OpenChatButton view="message">Message us</OpenChatButton></div>
      </Section>
    </div>
  );
}
