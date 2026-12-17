import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import SalesDraftService from "@/services/SalesDraftService";
import { DraftActionCell } from "./DraftControls";
import {
  draftColumns,
  draftSortFields,
  draftExport,
  draftAmount,
  money,
} from "./draftColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function SalesDraftIndex() {
  const dispatch = useDispatch();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [printing, setPrinting] = useState(false);
  const sequence = useRef(0);
  async function reload() {
    const request = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const result = await new SalesDraftService().getAll();
      if (request === sequence.current) setRows(result || []);
    } catch (err) {
      if (request === sequence.current)
        setError(
          err?.response?.data?.message ||
            err.message ||
            "Could not load sales drafts.",
        );
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    reload();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h4>Sales Drafts</h4>
        <div className="flex flex-wrap gap-2">
          <Renderer permissions={[permissions.salesDraft.print]}>
            <Button
              text={printing ? "Close Print" : "Print"}
              icon="heroicons:printer"
              className="btn-sm bg-success-600 text-white"
              disabled={loading}
              onClick={() => setPrinting((value) => !value)}
            />
          </Renderer>
          <Link to="/sales-orders">
            <Button
              text="Back Order List"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>
      </div>
      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
      {printing ? (
        <Renderer permissions={[permissions.salesDraft.print]}>
          <Suspense
            fallback={<WaveLoader label="Preparing sales drafts print" />}
          >
            <TablePdfViewer
              title="Sales Drafts"
              filename="sales-drafts.pdf"
              data={rows}
              columns={draftColumns}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Manage Sales Drafts"
          loading={loading}
          loadingLabel="Updating sales drafts"
          onReload={reload}
          compactHeaderActions
          headerActions={<ExportCSV data={draftExport(rows)} />}
        >
          <GroupedRecordsTable
            data={rows}
            schema={draftColumns}
            sortFields={draftSortFields}
            totalKey="totalAmount"
            totalValue={draftAmount}
            formatMoney={money}
            totalLabel="Total (all drafts)"
            showStatus={false}
            actionCell={DraftActionCell}
            onReload={reload}
            sortId="sales-drafts-sort"
          />
        </TableCard>
      )}
    </div>
  );
}
