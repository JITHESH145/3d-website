import path from "node:path";
import type { NextConfig } from "next";

// The logo frames, brand files and photographs are approved, finished assets. Let
// browsers keep them for a month and refresh them in the background after that.
const longLived = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" },
];

const nextConfig: NextConfig = {
  // Cache Components stays off: Cloudflare's adapter does not fully support it, and every
  // page here is prebuilt anyway.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      // Basic hardening for every response. (No Content-Security-Policy yet: Google sign-in,
      // the inline structured data and Next's own scripts would each need allowing.)
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      { source: "/frames/:path*", headers: longLived },
      { source: "/backdrop/:path*", headers: longLived },
      { source: "/brand/:path*", headers: longLived },
      { source: "/photos/:path*", headers: longLived },
      // The construction villa (versioned by a query string in house-section.tsx) and its decoder.
      { source: "/villa/:path*", headers: longLived },
      { source: "/draco/:path*", headers: longLived },
    ];
  },
  turbopack: {
    // The folder above this one has a leftover package-lock.json. Pin the root here
    // so the build never mistakes that folder for the workspace.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
