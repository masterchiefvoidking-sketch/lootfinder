import type { NextConfig } from "next";
import { SECURITY_HEADERS, hstsHeader } from "./src/lib/security/headers";

const isProduction = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  async headers() {
    const base = Object.entries(SECURITY_HEADERS).map(([key, value]) => ({ key, value }));
    if (isProduction) {
      base.push(...Object.entries(hstsHeader()).map(([key, value]) => ({ key, value })));
    }
    return [{ source: "/:path*", headers: base }];
  },
};

export default nextConfig;
