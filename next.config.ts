import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a minimal self-contained server at .next/standalone for container deploys.
  output: "standalone",
};

export default nextConfig;
