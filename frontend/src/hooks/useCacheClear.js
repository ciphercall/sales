import { useSyncExternalStore } from "react";
import { clearCache } from "@/helpers/cacheHelpers";
import { subscribeCacheState, getCacheState } from "@/helpers/cacheState";

export default function useCacheClear() {
  return {
    ...useSyncExternalStore(subscribeCacheState, getCacheState),
    clearCache,
  };
}
