import { withGTConfig } from 'gt-next/config';

import { createRequire } from 'node:module';

import type { NextConfig } from 'next';

const require = createRequire(import.meta.url);

const carefullyBuiltPackages = ['@carefully-built/saas-kit'];

const nextConfig: NextConfig = {
  transpilePackages: carefullyBuiltPackages,
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      'lucide-react$': require.resolve('lucide-react'),
      'react$': require.resolve('react'),
      'react-dom$': require.resolve('react-dom'),
    };
    config.resolve.symlinks = false;
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.convex.cloud',
      },
      {
        protocol: 'https',
        hostname: '*.convex.site',
      },
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
};

// gt-next's withGTConfig sets the experimental `rootParams` flag, which this app
// does not use (no [locale] segment) and which Next no longer accepts.
const gtConfig = withGTConfig(nextConfig);
if (gtConfig.experimental) {
  gtConfig.experimental = Object.fromEntries(
    Object.entries(gtConfig.experimental).filter(([flag]) => flag !== 'rootParams'),
  );
}

export default gtConfig;
