import type { NextConfig } from "next";

// Product photos in /public/products aren't content-hashed, so cache for a day and let
// browsers/CDNs serve a stale copy for a week while revalidating (replacing a photo shows up within a day).
const STATIC_IMAGE_CACHE = "public, max-age=86400, stale-while-revalidate=604800";

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/products/:path*.webp", headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }] },
      { source: "/og-image.jpg", headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }] },
    ];
  },
  turbopack: {
    rules: {
      "**/*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "**.myshopify.com",
      },
      {
        protocol: "https",
        hostname: "youareamazing.lol",
      },
    ],
  },
};

export default nextConfig;
