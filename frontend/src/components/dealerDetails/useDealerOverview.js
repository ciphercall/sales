import { useEffect, useState } from "react";
import DealerService from "@/services/DealerService.js";

/**
 * Fetches the dealer overview payload for a date range + type filter.
 * Every tab (Overview/Sales/Payments/Statement/Detail Transactions) used
 * to copy-paste this exact fetch effect — including a separate
 * `reloading` boolean that just duplicated `loading`. Call `reload()` to
 * refetch (e.g. from a "Reload" button); `loading` covers both the
 * initial fetch and any reload.
 */
export function useDealerOverview(
  dealerId,
  { startDate, endDate, filterType = "all" },
) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!dealerId) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const svc = new DealerService();
        const res = await svc.getDealerOverView(
          dealerId,
          startDate,
          endDate,
          filterType,
        );
        // The API wraps the real payload in { success, message, data }.
        // Accept either an already-unwrapped response or the raw envelope.
        const payload = res?.data ?? res;
        if (!cancelled) setOverview(payload);
      } catch (err) {
        console.error("Error fetching dealer overview:", err);
        if (!cancelled) setError("Failed to load dealer overview.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dealerId, startDate, endDate, filterType, reloadKey]);

  return { overview, loading, error, reload: () => setReloadKey((k) => k + 1) };
}
