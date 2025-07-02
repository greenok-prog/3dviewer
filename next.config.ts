import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint:{
    ignoreDuringBuilds: true,
  },
  basePath: "/viewer",
  assetPrefix: "/viewer",
  
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
};

export default nextConfig;
