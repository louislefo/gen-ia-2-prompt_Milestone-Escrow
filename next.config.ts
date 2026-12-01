import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep server-side sqlite module external so Next.js does not try to bundle it
  serverExternalPackages: ["node:sqlite"],
};

export default nextConfig;
