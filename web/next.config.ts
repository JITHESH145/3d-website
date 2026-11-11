import path from "node:path";
import type { NextConfig } from "next";

// The logo frames, brand files and photographs are approved, finished assets. Let
// browsers keep them for a month and refresh them in the background after that.
const longLived = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      { source: "/frames/:path*", headers: longLived },
      { source: "/brand/:path*", headers: longLived },
      { source: "/photos/:path*", headers: longLived },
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
