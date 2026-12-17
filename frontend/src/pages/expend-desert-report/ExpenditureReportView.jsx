import FinancialReportView from "@/components/reports/FinancialReportView";
import permissions from "@/constant/permissions";
export default function ExpenditureReportView({ row }) {
  return (
    <FinancialReportView
      row={row}
      title="Expenditure Report"
      readPermission={permissions.expendDesertReport.read}
      printPermission={permissions.expendDesertReport.print}
    />
  );
}
