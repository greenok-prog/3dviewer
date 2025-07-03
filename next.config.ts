import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint:{
    ignoreDuringBuilds: true,
  },
  basePath: "/viewer",
  assetPrefix: "/viewer",
  trailingSlash: true, 
  
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
};

export default nextConfig;
