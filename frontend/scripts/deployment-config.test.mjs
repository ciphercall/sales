import { expect, it } from "vitest";
import { validateDeploymentEnv } from "./deployment-config.mjs";

it("accepts a configured browser key", () => {
  expect(
    validateDeploymentEnv({ VITE_GOOGLE_MAPS_API_KEY: "test-browser-key" }),
  ).toEqual([]);
});

it("rejects missing and placeholder browser keys", () => {
  expect(validateDeploymentEnv({})).toHaveLength(1);
  expect(
    validateDeploymentEnv({ VITE_GOOGLE_MAPS_API_KEY: "your_key" }),
  ).toHaveLength(1);
});
