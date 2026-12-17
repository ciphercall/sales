import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import SuspenseIssueService from "@/services/SuspenseIssueService";
import {
  TableCard,
  TableFilters,
  TableToolbar,
  TablePagination,
  StatusCounts,
} from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { handleSidebarCollapsed } from "@/store/layout";
import IssueField from "./components/IssueField";
import IssueStatusModal from "./components/IssueStatusModal";
import SuspenseIssueTable from "./SuspenseIssueTable";
import PrintSuspenseIssues from "./PrintSuspenseIssues";
import useIssueLookups from "./useIssueLookups";
import {
  emptyFilters,
  errorMessage,
  issueStatuses,
  requestedAmount,
} from "./issueHelpers";

const service = new SuspenseIssueService();
const p = permissions.suspenseIssue;
export default function SuspenseIssueIndex() {
  const navigate = useNavigate(),
    dispatch = useDispatch();
  const lookups = useIssueLookups(service, "filters");
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const filtersRef = useRef(filters),
    requestRef = useRef(0);
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [summary, setSummary] = useState({
    totalAdvanceAmount: 0,
    totalStatus: {},
  });
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });
  const [printing, setPrinting] = useState(false),
    [selectedIds, setSelectedIds] = useState([]),
    [statusRows, setStatusRows] = useState([]);
  const fetchIssues = useCallback(
    async (page = 1, limit = 50, selectedFilters = filtersRef.current) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError("");
      try {
        const result = await service.getAll(selectedFilters, page, limit);
        if (request !== requestRef.current) return;
        setRows(result.data);
        setSummary(result);
        setSelectedIds([]);
        setAppliedFilters(selectedFilters);
        setPagination({
          first: (result.current_page - 1) * result.per_page,
          rows: result.per_page,
          page: result.current_page - 1,
          totalRecords: result.total,
        });
      } catch (err) {
        if (request === requestRef.current)
          setError(
            errorMessage(
              err,
              "Failed to load suspense issues. Use reload to retry.",
            ),
          );
      } finally {
        if (request === requestRef.current) setLoading(false);
      }
    },
    [],
  );
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);
  useEffect(() => {
    fetchIssues();
    return () => {
      requestRef.current += 1;
    };
  }, [fetchIssues]);
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);
  const change = (name, value) =>
    setFilters((previous) => ({ ...previous, [name]: value }));
  const reload = () =>
    fetchIssues(pagination.page + 1, pagination.rows, appliedFilters);
  const reset = () => {
    const value = emptyFilters();
    setFilters(value);
    filtersRef.current = value;
    fetchIssues(1, pagination.rows, value);
  };
  const handleAction = async (action, row) => {
    if (action === "view") return navigate(`/suspense-issue-details/${row.id}`);
    if (action === "edit") return navigate(`/update-suspense-issue/${row.id}`);
    if (action === "status") return setStatusRows([row]);
    if (action === "delete") {
      const confirmation = await Swal.fire({
        title: "Delete this suspense issue?",
        text: "This cannot be undone.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Delete",
      });
      if (!confirmation.isConfirmed) return;
      try {
        const result = await service.delete(row.id);
        if (result?.success === false) throw new Error(result.message);
        toast.success("Suspense issue deleted.");
        reload();
      } catch (err) {
        setError(errorMessage(err, "Failed to delete suspense issue."));
      }
    }
  };
  return (
    <div>
      <h4>Suspense Issues</h4>
      <TableFilters
        onSearch={() => fetchIssues(1, pagination.rows, filters)}
        onReset={reset}
        loading={loading}
      >
        <IssueField
          label="Company"
          name="company_id"
          options={lookups.companyOptions}
          value={filters.company_id}
          multiple
          onChange={change}
        />
        <IssueField
          label="Sector"
          name="sector_id"
          options={lookups.sectorOptions}
          value={filters.sector_id}
          onChange={change}
          multiple
        />
        <IssueField
          label="Payment Head"
          name="paymentHead_id"
          options={lookups.bankOptions}
          value={filters.paymentHead_id}
          onChange={change}
        />
        <IssueField
          label="Employee"
          name="employee_id"
          options={lookups.employeeOptions}
          value={filters.employee_id}
          onChange={change}
          multiple
        />
        <IssueField
          label="Status"
          name="status"
          options={issueStatuses}
          value={filters.status}
          onChange={change}
        />
        <div className="grid grid-cols-2 gap-2">
          <IssueField
            label="Start Date"
            name="start_date"
            type="date"
            value={filters.start_date}
            onChange={change}
          />
          <IssueField
            label="End Date"
            name="end_date"
            type="date"
            value={filters.end_date}
            onChange={change}
          />
        </div>
      </TableFilters>
      <TableToolbar
        filterActions
        mobileActions
        summaryItems={[
          {
            label: "Requested Total (this page)",
            value: rows.reduce((sum, row) => sum + requestedAmount(row), 0),
          },
        ]}
        printing={printing}
        onTogglePrint={() => setPrinting((value) => !value)}
        printLabel="Print Suspense Issues"
        printPermission={p.print}
        addTo="/create-suspense-issue"
        addLabel="Add Suspense Issue"
        addPermission={p.create}
      >
        <Renderer permissions={[p.multi]}>
          <button
            type="button"
            disabled={!selectedIds.length || loading}
            className="btn btn-sm bg-primary-500 text-white disabled:opacity-50"
            onClick={() =>
              setStatusRows(rows.filter((row) => selectedIds.includes(row.id)))
            }
          >
            Update selected status ({selectedIds.length})
          </button>
        </Renderer>
      </TableToolbar>
      {error && (
        <div
          role="alert"
          className="my-3 rounded border border-danger-500 p-3 text-danger-500"
        >
          {error}
        </div>
      )}
      {printing ? (
        <PrintSuspenseIssues data={rows} filters={appliedFilters} />
      ) : (
        <>
          <TableCard
            title="Suspense Issues"
            loading={loading}
            onReload={reload}
            reloadLabel="Reload suspense issues"
            headerActions={
              <StatusCounts
                options={issueStatuses}
                data={summary.totalStatus}
              />
            }
          >
            <SuspenseIssueTable
              data={rows}
              loading={loading}
              onAction={handleAction}
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
            />
          </TableCard>
          <TablePagination
            pagination={pagination}
            loadDeliveries={(page, limit) =>
              fetchIssues(page, limit, appliedFilters)
            }
          />
        </>
      )}
      {statusRows.length > 0 && (
        <IssueStatusModal
          rows={statusRows}
          service={service}
          lookups={lookups}
          onClose={() => setStatusRows([])}
          onSaved={() => {
            setStatusRows([]);
            reload();
          }}
        />
      )}
    </div>
  );
}
