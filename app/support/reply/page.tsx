import { decodeReply } from "@/lib/supportInbox";

// Owner-only review page for a drafted support reply (linked from the "Draft ready" email).
// Opening the link never sends anything — only the Send button does.
export const metadata = { title: "Review reply — You Are Amazing", robots: { index: false } };

const ERRORS: Record<string, string> = {
  empty: "The reply is empty.",
  send: "Couldn't send — try again, or reply from Gmail.",
};

export default async function ReplyPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const t = one(sp.t);
  const error = ERRORS[one(sp.error)];

  if (one(sp.sent) === "1") {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <h1 className="text-xs font-bold uppercase tracking-widest mb-4">Sent</h1>
        <p className="text-sm text-gray-600">Your reply is on its way. A copy is in your inbox.</p>
      </div>
    );
  }

  const p = t ? decodeReply(t) : null;
  if (!p) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <h1 className="text-xs font-bold uppercase tracking-widest mb-4">Link expired</h1>
        <p className="text-sm text-gray-600">This draft link is invalid or expired. Reply from Gmail instead.</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <h1 className="text-xs font-bold uppercase tracking-widest mb-6">Review reply</h1>
      <p className="text-sm text-gray-600 mb-1">To: <span className="text-black">{p.to}</span></p>
      <p className="text-sm text-gray-600 mb-6">Subject: <span className="text-black">{p.subject}</span></p>
      <form method="POST" action="/api/support/send">
        <input type="hidden" name="t" value={t} />
        <textarea
          name="body"
          defaultValue={p.draft}
          rows={14}
          className="w-full border border-gray-300 p-3 text-sm mb-4 font-[inherit]"
        />
        {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
        <button type="submit" className="bg-black text-white text-xs uppercase tracking-widest px-8 py-3">
          Send
        </button>
      </form>
    </div>
  );
}
