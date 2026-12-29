import type { NextConfig } from "next";

const apiOrigin = process.env.SANGRENTAL_API_ORIGIN;

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  async rewrites() {
    if (!apiOrigin) return [];
    return ["auth", "api", "media"].map((path) => ({
      source: `/${path}/:path*`,
      destination: `${apiOrigin}/${path}/:path*`,
    }));
  },
};

export default nextConfig;