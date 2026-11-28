import type { NextConfig } from 'next';

const config: NextConfig = {
  // core ships TypeScript source.
  transpilePackages: ['@jumeokbap/core'],
  // Brand logos are kept in Supabase Storage (bucket "brands"), not in the repository.
  async rewrites() {
    return [{ source: '/brands/:file', destination: `${process.env.SUPABASE_URL}/storage/v1/object/public/brands/:file` }];
  },
};

export default config;
