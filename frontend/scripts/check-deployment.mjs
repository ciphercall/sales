import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { validateDeploymentEnv } from "./deployment-config.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = loadEnv("production", projectRoot, "VITE_");
const errors = validateDeploymentEnv(env);
if (errors.length) {
  console.error("Deployment configuration needs attention:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    "Deployment environment check passed (credentials are not printed).",
  );
  console.log(
    "GPS requests use the active backend URL from src/services/ServiceBase.js.",
  );
  console.log(
    "Google billing, API enablement, website restrictions and authenticated live GPS requests still need verification on the live domain.",
  );
}
