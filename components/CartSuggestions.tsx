"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CartItem } from "@/types/shopify";

const DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN!;
const TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN!;
const MAX_SUGGESTIONS = 3;

interface Suggestion {
  id: string;
  handle: string;
  title: string;
  availableForSale: boolean;
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
  featuredImage: { url: string; altText: string | null } | null;
}

async function fetchRecommendations(productId: string): Promise<Suggestion[]> {
  const res = await fetch(`https://${DOMAIN}/api/2024-01/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": TOKEN },
    body: JSON.stringify({
      query: `query($id: ID!) { productRecommendations(productId: $id) {
        id handle title availableForSale
        priceRange { minVariantPrice { amount currencyCode } }
        featuredImage { url altText }
      } }`,
      variables: { id: productId },
    }),
  });
  const json = await res.json();
  return json.data?.productRecommendations ?? [];
}

// "Complete the look" — Shopify's recommendations for the most recently added item,
// excluding products already in the cart. Links to the product page so the shopper picks a size.
export default function CartSuggestions({ items, onNavigate }: { items: CartItem[]; onNavigate: () => void }) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const anchorId = items[items.length - 1]?.productId;
  const inCart = new Set(items.map(i => i.productId));

  useEffect(() => {
    if (!anchorId) return;
    let cancelled = false;
    fetchRecommendations(anchorId)
      .then(s => { if (!cancelled) setSuggestions(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [anchorId]);

  const shown = suggestions
    .filter(s => s.availableForSale && !inCart.has(s.id) && parseFloat(s.priceRange.minVariantPrice.amount) > 0)
    .slice(0, MAX_SUGGESTIONS);
  if (shown.length === 0) return null;

  return (
    <div className="mt-8 pt-6 border-t border-gray-100">
      <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-3">Complete the look</p>
      <ul className="grid grid-cols-3 gap-3">
        {shown.map(s => (
          <li key={s.id}>
            <Link href={`/products/${s.handle}`} onClick={onNavigate} className="block group">
              <div className="relative aspect-[4/5] bg-gray-50 overflow-hidden">
                {s.featuredImage && (
                  <Image src={s.featuredImage.url} alt={s.featuredImage.altText ?? s.title} fill className="object-cover group-hover:scale-105 transition-transform" sizes="120px" />
                )}
              </div>
              <p className="text-[11px] mt-1.5 leading-tight line-clamp-2">{s.title}</p>
              <p className="text-[11px] text-gray-500">
                {new Intl.NumberFormat("en-AU", { style: "currency", currency: s.priceRange.minVariantPrice.currencyCode, maximumFractionDigits: 0 }).format(parseFloat(s.priceRange.minVariantPrice.amount))}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
