import Link from "next/link";
import { SHOP_RATING, type Review } from "@/lib/reviews";

function RatingLine() {
  return (
    <p className="text-xs text-gray-500">
      <span className="text-black">★ {SHOP_RATING.average}</span> from {SHOP_RATING.count} reviews on Shop
    </p>
  );
}

export default function Reviews({ reviews, title = "Reviews", showProduct = false }: {
  reviews: readonly Review[];
  title?: string;
  showProduct?: boolean;
}) {
  if (reviews.length === 0) return null;
  return (
    <section className="border-t border-gray-100 pt-10 mt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
        <h2 className="text-xs font-bold uppercase tracking-widest">{title}</h2>
        <RatingLine />
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reviews.map((r) => (
          <li key={`${r.author}-${r.date}`} className="border border-gray-100 p-5 flex flex-col gap-3">
            {showProduct && (
              r.handle
                ? <Link href={`/products/${r.handle}`} className="text-[11px] uppercase tracking-widest text-gray-500 hover:text-black">{r.product}</Link>
                : <span className="text-[11px] uppercase tracking-widest text-gray-500">{r.product}</span>
            )}
            <p className="text-sm text-gray-800 leading-relaxed">“{r.text}”</p>
            <div className="flex items-center gap-2.5 mt-auto">
              <span
                aria-hidden
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-semibold uppercase shrink-0"
              >
                {r.author.match(/[a-z]/i)?.[0] ?? "?"}
              </span>
              <span className="text-xs leading-tight">
                <span className="block text-black font-medium">{r.author}</span>
                <span className="block text-gray-400">{r.date}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
