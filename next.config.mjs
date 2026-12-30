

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
    // Shared hosting caps how many processes one user may run; one build
    // worker keeps `next build` under that cap (EAGAIN otherwise).
    cpus: 1,
  },
  reactStrictMode: true,
};

export default nextConfig;                      
