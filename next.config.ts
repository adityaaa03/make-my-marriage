import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the approved repository instructions unchanged when starting Next.js.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
