import { useEffect, useState } from "react";
import VtsFinder from "@/services/VtsFinder";

export default function useFinderVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    VtsFinder.getVhicle({}, { signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setVehicles(items);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setVehicles([]);
        setError(
          err.response?.status === 401
            ? "GPS authorization failed. Please log in again."
            : err.response?.status === 403
              ? "GPS access denied. Your account needs permission to view transport GPS data."
              : err.response?.data?.message ||
                "Unable to load Finder vehicles. Please try again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  return {
    vehicles,
    loading,
    error,
    refresh: () => setReload((value) => value + 1),
  };
}
