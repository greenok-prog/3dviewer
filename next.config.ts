import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint:{
    ignoreDuringBuilds: true,
  },
  api: {
    bodyParser: {
      sizeLimit: '100mb', // или сколько нужно
    },
  },
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
};

export default nextConfig;
