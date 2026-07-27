import { config } from "dotenv";
import { resolve } from "path";

config({
  path: resolve(process.cwd(), ".env.e2e"),
  override: true,
});
