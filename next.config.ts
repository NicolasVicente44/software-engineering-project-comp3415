import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // keep the dev-only Next.js badge away from the sidebar's account button
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
