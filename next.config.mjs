

const nextConfig = {
  images: {
    domains: ["example.com", "res.cloudinary.com", "avatar.iran.liara.run"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
  reactStrictMode: true,
};

export default nextConfig;                      
