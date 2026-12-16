import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const isVercelBuild = process.env.VERCEL === "1";

if (isVercelBuild && (!apiUrl || /localhost|127\.0\.0\.1/.test(apiUrl))) {
  throw new Error(
    [
      "NEXT_PUBLIC_API_URL must be set for Vercel deployments.",
      "In Vercel → Project Settings → Environment Variables, add:",
      "  NEXT_PUBLIC_API_URL=https://backend-dev.rotidukaan.com",
      "Apply to Production and Preview, then redeploy.",
    ].join("\n")
  );
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/mobile-app/banners",
        destination: "/mobile-app/home-page",
        permanent: false,
      },
      {
        source: "/mobile-app/banners/:path*",
        destination: "/mobile-app/home-page",
        permanent: false,
      },
      {
        source: "/branch/delivery-boys",
        destination: "/branch/delivery-partners",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "d3ulec0zs3hw9b.cloudfront.net" },
      { protocol: "https", hostname: "*.s3.ap-south-1.amazonaws.com" },
      { protocol: "https", hostname: "*.s3.ap-south-2.amazonaws.com" },
      { protocol: "https", hostname: "api.rotidukaan.com" },
      { protocol: "https", hostname: "backend-dev.rotidukaan.com" },
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;