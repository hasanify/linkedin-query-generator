import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for the "use cache" directive to persist across requests
  cacheComponents: true,

  // Optional: persist Turbopack compiler artifacts across dev restarts
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
