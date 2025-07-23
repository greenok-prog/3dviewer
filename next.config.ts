import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
 
  trailingSlash: true,
  staticPageGenerationTimeout: 120,

  reactStrictMode: true,
};

export default nextConfig;