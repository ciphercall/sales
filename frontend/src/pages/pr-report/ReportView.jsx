import FinancialReportView from "@/components/reports/FinancialReportView";
import permissions from "@/constant/permissions";
export default function ReportView({ row }) {
  return (
    <FinancialReportView
      row={row}
      title="Payment Receive Report"
      compactAppearance
      readPermission={permissions.prReport.read}
      printPermission={permissions.prReport.print}
    />
  );
}
