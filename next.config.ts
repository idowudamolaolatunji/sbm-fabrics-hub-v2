import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mongoose must stay a native Node dependency (not bundled).
  serverExternalPackages: ["mongoose"],
  images: {
    // Product + blog uploads live on Cloudinary; site assets are served from /public.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" }],
  },
};

export default nextConfig;
