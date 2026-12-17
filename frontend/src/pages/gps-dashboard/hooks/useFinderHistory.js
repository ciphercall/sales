import { useEffect, useState } from "react";
import VtsFinder from "@/services/VtsFinder";

// The API example and returned timestamps use UTC. Inputs explicitly show UTC.
export function historyRequest(assetId, start, end) {
  const format = (value) =>
    value.includes("T")
      ? value.replace("T", " ") + (value.length === 16 ? ":00" : "")
      : value;
  return {
    asset_id: assetId,
    start_time: format(start),
    end_time: format(end),
  };
}

export default function useFinderHistory(
  assetId,
  dates,
  enabled,
  startTime = "",
  endTime = "",
) {
  const validDates = [...new Set(dates)]
    .filter(
      (date) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Number.isFinite(Date.parse(`${date}T00:00:00Z`)),
    )
    .sort();
  const key =
    enabled && assetId && validDates.length
      ? JSON.stringify(
          validDates.map((date) =>
            historyRequest(
              assetId,
              `${date}T${startTime || "00:00"}`,
              `${date}T${endTime || "23:59"}`,
            ),
          ),
        )
      : "";
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({
    key: "",
    points: [],
    loading: false,
    error: "",
  });
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    setState({ key, points: [], loading: true, error: "" });
    const requests = JSON.parse(key);
    Promise.allSettled(
      requests.map((request) =>
        VtsFinder.getVHistroy(request, { signal: controller.signal }),
      ),
    ).then((results) => {
      if (controller.signal.aborted) return;
      const points = results
        .flatMap((result) =>
          result.status === "fulfilled" ? result.value : [],
        )
        .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
      const failed = results.flatMap((result, index) =>
        result.status === "rejected"
          ? [requests[index].start_time.slice(0, 10)]
          : [],
      );
      setState({
        key,
        points,
        loading: false,
        error: failed.length
          ? `Unable to load route for ${failed.join(", ")}. Please retry.`
          : "",
      });
    });
    return () => controller.abort();
  }, [key, reload]);
  const current = !key
    ? { points: [], loading: false, error: "" }
    : state.key === key
      ? state
      : { points: [], loading: true, error: "" };
  return { ...current, refresh: () => setReload((value) => value + 1) };
}
