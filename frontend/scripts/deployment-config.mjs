export function validateDeploymentEnv(env) {
  const errors = [];
  const key = (env.VITE_GOOGLE_MAPS_API_KEY || "").trim();
  if (!key || /^(your_|replace|example)/i.test(key))
    errors.push(
      "Set VITE_GOOGLE_MAPS_API_KEY in .env.production.local or the build environment.",
    );
  return errors;
}
