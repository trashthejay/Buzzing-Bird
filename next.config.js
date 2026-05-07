/** @type {import('next').NextConfig} */
const nextConfig = {
  // Firebase Hosting free-tier friendly setup: build static files into /out.
  output: "export",
  images: {
    // Static export cannot use the Next image optimization server.
    unoptimized: true
  },
  reactStrictMode: true,
  trailingSlash: true
};

module.exports = nextConfig;
