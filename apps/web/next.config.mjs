/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@studycraft/shared',
    '@studycraft/validation',
    '@studycraft/storage',
    '@studycraft/study-engine',
    '@studycraft/pdf-engine',
    '@studycraft/ui',
  ],
  webpack: (config) => {
    // Required so pdfjs-dist does not try to bundle Node canvas in the browser build
    config.resolve.alias.canvas = false;
    return config;
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
