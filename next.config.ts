import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Cache Components off so request-time auth/ownership checks return real HTTP 404/307
  // before headers are flushed (SRS FR-04).
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
