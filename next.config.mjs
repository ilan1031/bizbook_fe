// Security settings for the web app. See node_modules/next/dist/docs for the options.
const isDev = process.env.NODE_ENV !== "production";

// Where the browser may send requests: this site and the backend API.
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").origin;
  } catch {
    return "http://localhost:4000";
  }
})();

const csp = [
  "default-src 'self'",
  // Next.js writes small inline scripts into each page; Razorpay's checkout script is the only outside script.
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: ${apiOrigin} https://ik.imagekit.io`,
  `connect-src 'self' ${apiOrigin} https://api.razorpay.com https://lumberjack.razorpay.com`,
  "frame-src 'self' blob: https://api.razorpay.com https://checkout.razorpay.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // A production build run against a local http API (testing, demos) must not upgrade it to https.
  ...(isDev || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(apiOrigin) ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(self \"https://checkout.razorpay.com\")" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  compiler: {
    // Nothing the app logs for debugging (names, amounts, tokens) reaches a customer's console.
    removeConsole: isDev ? false : { exclude: ["error"] },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
