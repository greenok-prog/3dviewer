import type { NextConfig } from 'next';
import { i18n } from './next-i18next.config';

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  basePath: '/viewer',
  assetPrefix: '/viewer',
  trailingSlash: true,

  i18n, // <--- добавляем сюда локализацию
};

export default nextConfig;