import type { NextConfig } from 'next';
import { i18n } from './next-i18next.config';

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  basePath: '/viewer',
  assetPrefix: '/viewer',
  trailingSlash: true,
  staticPageGenerationTimeout: 120,

  reactStrictMode: true,
};

export default nextConfig;