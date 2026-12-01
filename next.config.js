/** @type {import('next').NextConfig} */
const nextConfig = {
  // Hostinger kills Turbopack production builds at the 15-minute limit
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Next 16 Turbopack FS cache compaction OOMs this machine
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
    ],
  },

  
  // ✅ Performance optimizations
  compress: true, // Enable gzip compression
  poweredByHeader: false, // Remove X-Powered-By header for security
  // ✅ Reduce bundle size (swcMinify is default in Next.js 15, removed)
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? {
      exclude: ["error", "warn"],
    } : false,
  },
  // ✅ Production optimizations
  output: 'standalone', // For better VPS deployment
  reactStrictMode: true,
  // ✅ instrumentationHook removed - no longer needed in Next.js 15

  // ✅ Security headers to prevent malicious redirects
  async headers() {
    return [
      {
        // Allow embedding certificate PDF in same-origin iframes (verification page)
        source: "/api/certificates/pdf/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
