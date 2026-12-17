import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "./issueHelpers";

export default function useIssuePayment(service, form, setForm) {
  const employeeId = form.employee_id;
  const [state, setState] = useState({
    ledger: null,
    loading: false,
    error: "",
  });
  const [refresh, setRefresh] = useState(0),
    [creating, setCreating] = useState(false);
  useEffect(() => {
    let active = true;
    if (!employeeId || !form.company_id) {
      setState({ ledger: null, loading: false, error: "" });
      return;
    }
    setState({ ledger: null, loading: true, error: "" });
    service
      .getEmployeeLedger(employeeId, form.company_id)
      .then((raw) => {
        if (!active) return;
        const ledger = raw
          ? {
              ...raw,
              has_ledger:
                raw.has_ledger == null ? null : Boolean(Number(raw.has_ledger)),
              amount: Number(raw.current_balance || 0),
            }
          : null;
        setState({
          ledger,
          loading: false,
          error: "",
        });
        setForm((previous) => ({
          ...previous,
          account_head: raw?.ledger_id || previous.account_head || "",
        }));
      })
      .catch(() => {
        if (active) setState({ ledger: null, loading: false, error: "" });
      });
    return () => {
      active = false;
    };
  }, [service, employeeId, form.company_id, setForm, refresh]);
  const createLedger = useCallback(async () => {
    if (!employeeId || !form.company_id || creating) return;
    setCreating(true);
    try {
      const response = await service.createEmployeeLedger(
        employeeId,
        form.company_id,
      );
      if (response?.success === false)
        throw new Error(response.message || "Ledger creation failed.");
      toast.success("Employee ledger created.");
      setRefresh((value) => value + 1);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to create employee ledger."));
    } finally {
      setCreating(false);
    }
  }, [service, employeeId, form.company_id, creating]);
  return { ...state, creating, createLedger };
}
