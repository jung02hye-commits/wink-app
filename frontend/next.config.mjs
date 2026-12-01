/** @type {import('next').NextConfig} */
const API_URL = process.env.API_URL || "http://localhost:8000";

const nextConfig = {
  output: "standalone",
  eslint: { ignoreDuringBuilds: true },
  // 브라우저는 /api 로만 요청하고, Next 서버가 백엔드(FastAPI)로 넘겨준다
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
