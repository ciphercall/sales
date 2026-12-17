import LedgerView from "@/pages/bank-ledger/LedgerView";
import permissions from "@/constant/permissions";
import { chartColumns } from "./chartColumns";
export default function ChartLedgerView({ row }) {
  return (
    <LedgerView
      row={row}
      schema={chartColumns}
      compactAppearance
      title="Chart Of Head Ledger Transaction"
      readPermission={permissions.chartLedger.read}
      printPermission={permissions.chartLedger.print}
    />
  );
}
