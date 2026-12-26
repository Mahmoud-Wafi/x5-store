const API = process.env.API_ORIGIN || "http://localhost:8000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // نفس الأصل للكوكيز: المتصفح بيكلم Next وNext بيمرر للـDjango
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${API}/api/:path*` },
        { source: "/admin/api/:path*", destination: `${API}/admin/api/:path*` },
        // احتياطي للتطوير: لو لينك صورة جه نسبي (/media/...)، Next يمرره للـDjango
        { source: "/media/:path*", destination: `${API}/media/:path*` },
      ],
    };
  },
  // next/image لازم يقبل http كمان (الـAPI المحلي على http://localhost:8000)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
    ],
  },
};
export default nextConfig;
