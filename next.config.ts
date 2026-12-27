import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    optimizePackageImports: ['framer-motion'],
    // NOTE: experimental.inlineCss was tried and removed — inlining the whole
    // stylesheet grows the HTML document ~5x (26KB -> 120KB raw), which adds
    // parse/style long tasks under mobile CPU throttling (TBT 40ms -> 265ms)
    // without improving FCP on either standard Lighthouse preset.
  },
  // The landing page at `/` is a static zero-JS HTML shell (boot + login
  // screens, inline CSS, tiny vanilla script) served by a route handler so
  // first paint never waits on the React framework chunk. Clicking "Log In"
  // navigates to `/desktop` (the Next.js app). See src/app/api/shell/route.ts.
  rewrites: async () => ({
    beforeFiles: [{ source: "/", destination: "/api/shell" }],
    afterFiles: [],
    fallback: [],
  }),
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        {
          key: "Content-Security-Policy",
          value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; frame-ancestors 'none'",
        },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    },
  ],
};

export default nextConfig;
