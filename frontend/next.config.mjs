/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/dang-ky",
        destination: "/register",
      },
      {
        source: "/dang-nhap",
        destination: "/login",
      },
      {
        source: "/lop-:grade(6|7|8|9)",
        destination: "/grade/:grade",
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
