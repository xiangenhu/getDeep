import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a minimal self-contained server at .next/standalone for container deploys.
  output: "standalone",
  async rewrites() {
    return [{ source: "/usecases", destination: "/usecases/index.html" }];
  },
  async headers() {
    // Working/account routes may be framed only by this app. The two standalone
    // public showcases retain their deliberate cross-site embed contract.
    const working = ["/", "/api/:path*", "/auth/:path*", "/m/:path*", "/s/:path*", "/docs", "/usecases/:path*"];
    return working.map(source => ({ source, headers: [
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; form-action 'self' https://oauth.skoonline.org" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ] }));
  },
};

export default nextConfig;
