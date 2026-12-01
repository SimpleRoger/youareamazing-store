// Product-specific size charts, keyed by Shopify product handle. When a product has an entry here,
// the size guide shows these real measurements instead of the generic category chart.
// Source: the size tables in each product's Shopify description (Nov 2026), except where noted.

export const SIZE_KEYS = ["S", "M", "L", "XL"] as const;
export type SizeKey = (typeof SIZE_KEYS)[number];

/** A single value in cm, or a [min, max] range in cm. */
export type Measure = number | readonly [number, number];

export type ChartField = "waist" | "hip" | "rise" | "inseam" | "length" | "legOpening" | "height";

export const CHART_FIELD_LABELS: Record<ChartField, string> = {
  waist: "waist",
  hip: "hip",
  rise: "front rise",
  inseam: "inseam",
  length: "length",
  legOpening: "leg opening",
  height: "your height",
};

export interface SizeChart {
  /** Only use this chart when the variant has this option selected (e.g. a "Fit" option). */
  whenOption?: { name: string; value: string };
  /** Shown above the chart, e.g. "Body measurements" or "Waist is stretchy". */
  note?: string;
  fields: readonly ChartField[];
  sizes: Partial<Record<SizeKey, Partial<Record<ChartField, Measure>>>>;
}

const JEANS_NOTE = "Body measurements: pick the size that matches your waist and hip.";
const WIDE_LEG_NOTE = "Garment measurements. Waist is stretchy.";

const WIDE_LEG_PANTS: SizeChart = {
  note: WIDE_LEG_NOTE,
  fields: ["waist", "hip", "legOpening", "length"],
  sizes: {
    S:  { waist: 66, hip: 124, legOpening: 58, length: 110 },
    M:  { waist: 70, hip: 128, legOpening: 60, length: 111 },
    L:  { waist: 74, hip: 132, legOpening: 62, length: 112 },
    XL: { waist: 78, hip: 136, legOpening: 64, length: 113 },
  },
};

export const PRODUCT_SIZE_CHARTS: Record<string, readonly SizeChart[]> = {
  "baggy-jeans": [{
    note: JEANS_NOTE,
    fields: ["waist", "hip", "inseam", "height"],
    sizes: {
      S: { waist: [71, 76], hip: [92, 98],   inseam: 76, height: 169 },
      M: { waist: [77, 83], hip: [99, 105],  inseam: 78, height: 176 },
      L: { waist: [84, 91], hip: [106, 112], inseam: 80, height: 183 },
    },
  }],
  "skinny-jeans": [{
    note: JEANS_NOTE,
    fields: ["waist", "hip", "inseam", "height"],
    sizes: {
      S: { waist: [71, 76], hip: [88, 93],   inseam: 76, height: 169 },
      M: { waist: [77, 83], hip: [94, 99],   inseam: 78, height: 176 },
      L: { waist: [84, 91], hip: [100, 105], inseam: 80, height: 183 },
    },
  }],
  "china-pants": [WIDE_LEG_PANTS],
  "4you-pants-w-you-are-amazing-boxers": [
    {
      // Waist + leg opening from the manufacturer chart (inches → cm; sizes 1/2/3 = waist
      // 26–28 / 30–32 / 34–36 in, leg opening 26 in). Its rise/inseam (23.5 in) were a copy error;
      // rise 11.5 in + inseam 31.5 in come from YORI's sweatpant chart (sums to the ~110 cm length).
      // Length from the Shopify description.
      whenOption: { name: "Fit", value: "Extra Extra Baggy" },
      note: "Extra Extra Baggy fit. Waist shows the waist sizes each size fits.",
      fields: ["waist", "rise", "inseam", "legOpening", "length"],
      sizes: {
        S: { waist: [66, 71], rise: 29, inseam: 80, legOpening: 66, length: 108 },
        M: { waist: [76, 81], rise: 29, inseam: 80, legOpening: 66, length: 110 },
        L: { waist: [86, 91], rise: 29, inseam: 80, legOpening: 66, length: 112 },
      },
    },
    {
      whenOption: { name: "Fit", value: "Baggy Fit" },
      note: `Baggy fit. ${WIDE_LEG_NOTE}`,
      fields: WIDE_LEG_PANTS.fields,
      sizes: { S: WIDE_LEG_PANTS.sizes.S, M: WIDE_LEG_PANTS.sizes.M, L: WIDE_LEG_PANTS.sizes.L },
    },
  ],
};

/** The chart for a product given the shopper's current option selections, if it has one. */
export function chartFor(handle: string, selections: Record<string, string>): SizeChart | undefined {
  const charts = PRODUCT_SIZE_CHARTS[handle];
  if (!charts) return undefined;
  return charts.find(c => !c.whenOption || selections[c.whenOption.name] === c.whenOption.value) ?? charts[0];
}

const SIZE_ALIASES: Record<string, SizeKey> = {
  s: "S", small: "S",
  m: "M", medium: "M",
  l: "L", large: "L",
  xl: "XL", "x-large": "XL", "extra large": "XL",
};

/** Maps a Shopify size value ("Small", "large", "X-Large") to S/M/L/XL. */
export function toSizeKey(value: string | undefined): SizeKey | undefined {
  return value ? SIZE_ALIASES[value.trim().toLowerCase()] : undefined;
}
