import type { NextConfig } from "next";

// output: standalone مطلوب بس للاستضافة الذاتية (self-host) — Vercel بيتجاهله،
// بس عشان نكون نظيفين، نفعّله فقط لما SELF_HOST=true.
const isSelfHost = process.env.SELF_HOST === "true";

const nextConfig: NextConfig = {
  ...(isSelfHost ? { output: "standalone" as const } : {}),
  // /cash → صفحة الخزنة (نفس مسار المرجع erp.sundspeak.com/cash)
  async rewrites() {
    return [
      { source: '/cash', destination: '/?v=treasury' },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  reactStrictMode: false,
  experimental: {
    // Reduce Turbopack memory pressure to avoid OOM kills in dev
    turbopackMemoryLimit: 512,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
};

export default nextConfig;
