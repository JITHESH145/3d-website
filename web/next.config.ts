import path from "node:path";
import type { NextConfig } from "next";

// The logo frames, the background and the drawings are approved, finished assets. Let
// browsers keep them for a month and refresh them in the background after that.
const longLived = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" },
];
// Pictures that next/image resizes. On Cloudflare the resized copy is only cacheable when
// the original says "immutable" (see public/_headers), so a changed picture needs a new name.
const resized = [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }];

// One policy for every page, production only (in development Next needs eval and a websocket).
// Checked in the browser on the home page with the 3D villa, /photos, a project page, /privacy
// and /admin; the reasons for each loose value are in docs/security-audit.md.
const contentSecurityPolicy = [
  "default-src 'self'",
  // 'unsafe-inline': Next writes each page's data in inline <script> tags, and the pages are
  // prebuilt, so there is no per-request nonce to give them. 'wasm-unsafe-eval': the villa's
  // Draco decoder is WebAssembly. 'unsafe-eval' is not allowed.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client",
  // 'unsafe-inline': the pages carry style="" attributes, and Google's sign-in button adds a
  // <style> tag of its own.
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' blob: https://accounts.google.com/gsi/",
  "media-src 'self'",
  // The Draco decoder runs in workers made from blob: URLs.
  "worker-src 'self' blob:",
  "child-src 'self' blob: https://accounts.google.com/gsi/",
  "frame-src https://accounts.google.com/gsi/",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "manifest-src 'self'",
].join("; ");

const production = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // No "x-powered-by: Next.js" on responses.
  poweredByHeader: false,
  // Cache Components stays off: Cloudflare's adapter does not fully support it, and every
  // page here is prebuilt anyway.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      // Hardening for every response.
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // Google's sign-in opens a popup; "same-origin" here would cut it off from the page.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          ...(production ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
        ],
      },
      // Not for search engines, whatever links to them.
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/frames/:path*", headers: longLived },
      { source: "/backdrop/:path*", headers: longLived },
      { source: "/art/:path*", headers: longLived },
      { source: "/brand/:path*", headers: resized },
      { source: "/photos/:path*", headers: resized },
      { source: "/founder/:path*", headers: resized },
      { source: "/renders/:path*", headers: resized },
      { source: "/loops/:path*", headers: resized },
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
