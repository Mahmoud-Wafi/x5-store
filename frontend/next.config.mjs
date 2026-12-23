const API = process.env.API_ORIGIN || "http://localhost:8000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // نفس الأصل للكوكيز: المتصفح بيكلم Next وNext بيمرر للـDjango
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${API}/api/:path*` },
        { source: "/admin/api/:path*", destination: `${API}/admin/api/:path*` },
      ],
    };
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
};
export default nextConfig;
