import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le client libSQL charge un module natif : il ne doit pas être empaqueté.
  serverExternalPackages: ["@libsql/client", "@prisma/adapter-libsql", "libsql"],
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
