/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
    ],
  },
  allowedDevOrigins: ['192.168.29.228', '192.168.216.247', '192.168.18.196', '192.168.137.1'],
};

export default nextConfig;