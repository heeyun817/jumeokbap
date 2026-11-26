import type { NextConfig } from 'next';

const config: NextConfig = {
  // core ships TypeScript source.
  transpilePackages: ['@jumeokbap/core'],
  // Product data is read from the repository's data/ folder at request time.
  outputFileTracingIncludes: { '/**': ['../../data/**/*.json'] },
};

export default config;
