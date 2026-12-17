import { useEffect, useState } from "react";
import VtsFinder from "@/services/VtsFinder";

export default function useFinderLocations(assetIds, enabled) {
  const key = enabled ? JSON.stringify([...assetIds].sort()) : "[]";
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({
    key: "",
    points: [],
    loading: false,
    error: "",
  });

  useEffect(() => {
    const ids = JSON.parse(key);
    if (!ids.length) return;
    const controller = new AbortController();
    setState({ key, points: [], loading: true, error: "" });
    VtsFinder.getLiveLocation(ids, { signal: controller.signal })
      .then((points) => {
        if (!controller.signal.aborted)
          setState({ key, points, loading: false, error: "" });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setState({
            key,
            points: [],
            loading: false,
            error: "Unable to load vehicle locations. Please retry.",
          });
      });
    return () => controller.abort();
  }, [key, reload]);

  const current =
    key === "[]"
      ? { points: [], loading: false, error: "" }
      : state.key === key
        ? state
        : { points: [], loading: true, error: "" };
  return { ...current, refresh: () => setReload((value) => value + 1) };
}
