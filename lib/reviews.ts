// Reviews copied once, word for word, from the brand's Shop app page (2026-12-02).
// Shop doesn't expose an API for these, so new reviews must be added here by hand.

export const SHOP_RATING = { average: 4.8, count: 53 } as const;

export interface Review {
  /** Product title as it appears on Shop. */
  product: string;
  /** Storefront handle, or null when the product is no longer sold. */
  handle: string | null;
  text: string;
  author: string;
  date: string;
}

export const REVIEWS: readonly Review[] = [
  { product: "be happy have fun tee", handle: "be-happy-have-fun-tee", text: "soft. printed nicely. thank you china", author: "Lily", date: "27 October 2026" },
  { product: "You Are Amazing Underwear 3 Pack", handle: "you-are-amazing-underwear-3-pack", text: "i love underwear with stuff on the waistband, fit well", author: "Dogedogwowow2", date: "23 September 2026" },
  { product: "life is beautiful polo", handle: "life-is-beautiful-polo", text: "Amazing polo shirt please make more polos", author: "Pxcklez", date: "29 August 2026" },
  { product: "You Are Amazing Panties (3 Pack)", handle: "you-are-amazing-panties-3-pack", text: "pretty thin material, and text is a bit smaller than appears in images, fits comfortable though!", author: "Spencer", date: "30 July 2026" },
  { product: "you are amazing tee", handle: "you-are-amazing-tee", text: "the letters are black cant really see the text since the shirt is black the shirt is still cool despite that", author: "rainbowca$h", date: "15 March 2026" },
  { product: "punk fur zip up", handle: "punk-fur-zip-up", text: "loved the style thank you so much", author: "Nate", date: "28 March 2026" },
  { product: "you are amazing (tg)", handle: "you-are-amazing-tg", text: "i still love and wear this shirt.", author: "Jackson", date: "23 March 2026" },
  { product: "life is beautiful polo", handle: "life-is-beautiful-polo", text: "Love the design, love that its on a polo, love the creators. Came in the wrong color :(", author: "Jackson", date: "17 January 2026" },
  { product: "be happy have fun tee", handle: "be-happy-have-fun-tee", text: "i luv this shirt and this message", author: "james", date: "23 October 2025" },
  { product: "life is beautiful polo", handle: "life-is-beautiful-polo", text: "amazing quality and great owner", author: "Roshan", date: "6 May 2025" },
  { product: "for a reason zip up (black)", handle: null, text: "came without the red writing", author: "Michid", date: "11 April 2024" },
  { product: "band zip up", handle: null, text: "Yes", author: "Noah", date: "28 January 2024" },
  { product: "everybody's something tee", handle: null, text: "really high quality, comfortable and amazing design. even though there were some issues with shipping, the brand owner was very friendly and delivered the tee themself :] loving it and can't wait to style it", author: "D.", date: "1 December 2023" },
];

/** Reviews shown on the homepage: a hand-picked subset, by index into REVIEWS. */
const HOMEPAGE_PICKS = [0, 2, 12, 6, 8, 9];
export const HOMEPAGE_REVIEWS = HOMEPAGE_PICKS.map((i) => REVIEWS[i]);

export function reviewsFor(handle: string): Review[] {
  return REVIEWS.filter((r) => r.handle === handle);
}
