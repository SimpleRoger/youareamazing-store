import { SUPPORT_EMAIL } from "@/lib/policies";

export const metadata = { title: "Unsubscribe — You Are Amazing", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const done = one(sp.done) === "1";
  const e = one(sp.e);
  const t = one(sp.t);

  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <h1 className="text-xs font-bold uppercase tracking-widest mb-4">
        {done ? "You're unsubscribed" : "Unsubscribe"}
      </h1>
      {done ? (
        <p className="text-sm text-gray-600">You won&apos;t get any more emails from us. Take care.</p>
      ) : e && t ? (
        <form method="POST" action={`/api/unsubscribe?e=${encodeURIComponent(e)}&t=${encodeURIComponent(t)}`}>
          <p className="text-sm text-gray-600 mb-6">Stop emails to <span className="text-black">{e}</span>?</p>
          <button type="submit" className="bg-black text-white text-xs uppercase tracking-widest px-8 py-3">
            Unsubscribe
          </button>
        </form>
      ) : (
        <p className="text-sm text-gray-600">
          This link isn&apos;t complete. Email <a className="underline" href={`mailto:${SUPPORT_EMAIL}?subject=unsubscribe`}>{SUPPORT_EMAIL}</a> and we&apos;ll take you off the list.
        </p>
      )}
    </div>
  );
}
