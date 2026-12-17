// Only disposable data caches register here; authentication stays untouched.
const resetters = new Set();
const listeners = new Set();
let state = { clearing: false, revision: 0 };

export const registerCacheReset = (reset) => {
  resetters.add(reset);
  return () => resetters.delete(reset);
};
export const resetMemoryCaches = () => resetters.forEach((reset) => reset());
export const getCacheState = () => state;
export const subscribeCacheState = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export function updateCacheState(update) {
  state = { ...state, ...update };
  listeners.forEach((listener) => listener());
}
