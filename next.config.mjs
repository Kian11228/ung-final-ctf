/** @type {import('next').NextConfig} */
const basePath = '/ung-final-ctf';

const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  assetPrefix: `${basePath}/`,
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack: (config, { isServer }) => {
    // lib/flag.ts uses Node's crypto only for instructor-side verification (verifyFlag).
    // The browser check uses the Web Crypto API, so don't bundle a crypto polyfill.
    if (!isServer) {
      config.resolve.fallback = { ...(config.resolve.fallback || {}), crypto: false };
    }
    return config;
  },
}

export default nextConfig;
