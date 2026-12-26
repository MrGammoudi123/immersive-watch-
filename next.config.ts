import type { NextConfig } from "next";

/** `STATIC_EXPORT=1 npm run build` produces a plain static site in ./out (see README). */
const nextConfig: NextConfig = process.env.STATIC_EXPORT ? { output: "export" } : {};

export default nextConfig;
