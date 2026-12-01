import type { NextConfig } from "next";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

const nextConfig: NextConfig = {
  transpilePackages: ["@bytebot/shared"],
  // @bytebot/shared is symlinked in from one directory above this app. Next 16
  // builds with Turbopack, which only resolves modules beneath its root, so
  // widen the root to the packages directory or the import fails to resolve.
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
  },
};

export default nextConfig;
