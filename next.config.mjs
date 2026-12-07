/** @type {import(next).NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    minimumCacheTTL: 86400,
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com", pathname: "/s/files/**" }],
  },
};
export default nextConfig;
