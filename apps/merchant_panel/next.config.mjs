import path from "node:path";
import { assertDeploymentApiUrl } from "./deployment-config.mjs";

// In `next dev`, Next.js refuses its own scripts to any address but localhost,
// so a phone opening http://<PC_IP>:<port> got a blank page. Allow private
// Wi-Fi/LAN addresses (dev server only; production builds ignore this).
const privateNetworkDevOrigins = [
  "10.*.*.*",
  "192.168.*.*",
  ...Array.from({ length: 16 }, (_, index) => `172.${16 + index}.*.*`),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: privateNetworkDevOrigins,
  turbopack: {
    root: path.resolve(),
  },
};

export default (phase) => {
  assertDeploymentApiUrl(phase);
  return nextConfig;
};
