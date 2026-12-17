import WaveLoader from "@/components/ui/WaveLoader";
import { lazy, Suspense, useMemo } from "react";
import { bankListColumns, bankBalance, bankMoney } from "./bankListColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function BankListPdf({ data = [], generatedAt, filters = {} }) {
  const summarySections = useMemo(
    () => [
      {
        title: "Report",
        inline: true,
        fields: [
          {
            label: "Date",
            value: generatedAt || new Date().toLocaleDateString("en-GB"),
          },
          { label: "Accounts", value: data.length },
          {
            label: "Total Balance",
            value: bankMoney(
              data.reduce((sum, row) => sum + bankBalance(row), 0),
            ),
          },
        ],
      },
      {
        title: "Applied filters",
        inline: true,
        fields: Object.entries(filters)
          .filter(([, value]) => value != null && value !== "")
          .map(([label, value]) => ({ label, value })),
      },
    ],
    [data, generatedAt, filters],
  );
  return (
    <Suspense
      fallback={
        <div className="flex justify-center p-4">
          <WaveLoader label="Loading print preview" />
        </div>
      }
    >
      <TablePdfViewer
        title="Bank List"
        filename="bank-list.pdf"
        data={data}
        columns={bankListColumns}
        summarySections={summarySections}
      />
    </Suspense>
  );
}
