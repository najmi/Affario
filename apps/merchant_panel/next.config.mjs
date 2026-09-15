import path from "node:path";
import { assertDeploymentApiUrl } from "./deployment-config.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: path.resolve(),
  },
};

export default (phase) => {
  assertDeploymentApiUrl(phase);
  return nextConfig;
};
