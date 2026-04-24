import NextConfig from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.2.137"],
  experimental: {
    serverActions: {
      bodySizeLimit: '1gb',
    },
  },
};

export default nextConfig;
