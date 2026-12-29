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
        source: "/quen-mat-khau",
        destination: "/forgot-password",
      },
      {
        source: "/chinh-sach-bao-ve-du-lieu-ca-nhan",
        destination: "/privacy-policy",
      },
      {
        source: "/lop-:grade(6|7|8|9)",
        destination: "/grade/:grade",
      },
      {
        source: "/lop-:grade(6|7|8|9)/:subject",
        destination: "/grade/:grade/:subject",
      },
      {
        source: "/lop-:grade(6|7|8|9)/:subject/:experiment",
        destination: "/grade/:grade/:subject/:experiment",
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
