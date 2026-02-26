import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: '*.ngrok-free.dev',
        pathname: '/uploads/**',
      },
    ],
    // Allow unoptimized images for local uploads
    unoptimized: true,
  },
  // Allow dev origins for ngrok and local network
  allowedDevOrigins: [
    'localhost:3000',
    '192.168.1.37:3000',
    '172.20.10.3:3000',
    '*.ngrok-free.dev',
    'janitorial-melony-predisastrously.ngrok-free.dev',
  ],
  // Skip ngrok browser warning page
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'ngrok-skip-browser-warning',
            value: 'true',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, ngrok-skip-browser-warning',
          },
        ],
      },
      {
        // Specific headers for uploads/images
        source: '/uploads/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'ngrok-skip-browser-warning',
            value: 'true',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
