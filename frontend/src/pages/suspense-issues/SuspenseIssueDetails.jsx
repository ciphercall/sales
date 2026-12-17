import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { TableCard, StatusBadge, TableToolbar } from "@/components/table";
import BackButton from "@/components/ui/BackButton";
import permissions from "@/constant/permissions";
import SuspenseIssueService from "@/services/SuspenseIssueService";
import PrintSuspenseIssues from "./PrintSuspenseIssues";
import { amount, date, errorMessage, requestedAmount } from "./issueHelpers";

const service = new SuspenseIssueService();
export default function SuspenseIssueDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [printing, setPrinting] = useState(false),
    [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    service
      .getOne(id)
      .then((issue) => {
        if (active) setData(issue || null);
      })
      .catch((err) => {
        if (active)
          setError(errorMessage(err, "Failed to load suspense issue details."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reload]);
  const fields = data && [
    ["Company", data.company?.nameEn || data.company?.name],
    ["Company ID", data.company?.id ?? data.company_id],
    ["Employee", data.employee?.employeeName],
    ["Sector", data.sector?.name],
    ["Voucher No.", data.voucher_number],
    ["Issue Date", date(data.issue_date)],
    ["Requested Amount", `BDT ${amount(requestedAmount(data))}`],
    ["Approved Amount", `BDT ${amount(data.approved_amount)}`],
    ["Settled Amount", `BDT ${amount(data.settled_amount)}`],
    ["Remaining Amount", `BDT ${amount(data.remaining_amount)}`],
    ["Account Ledger", data.accountLedgerName?.name],
    ["Payment Method", data.payment_method],
    [
      "Payment Head",
      data.bank?.name || data.bank?.bankName || data.bank?.shortName,
    ],
    ["Payment Reference", data.payment_reference],
    ["Purpose", data.purpose],
    ["Note", data.note],
    ["Rejection Reason", data.rejection_reason],
    ["Created By", data.cr_by],
    ["Approved By", data.app_by],
  ];
  return (
    <div>
      <div className="my-4 flex items-center justify-between gap-4">
        <h4>Suspense Issue Details</h4>
        <BackButton to="/suspense-issues" />
      </div>
      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
      {data && (
        <TableToolbar
          summaryItems={[
            { label: "Requested Amount", value: amount(requestedAmount(data)) },
          ]}
          printing={printing}
          onTogglePrint={() => setPrinting((value) => !value)}
          printLabel="Print Suspense Issue"
          printPermission={permissions.suspenseIssue.print}
        />
      )}
      {printing && data ? (
        <PrintSuspenseIssues data={[data]} />
      ) : (
        <TableCard
          title="Company & Sector Information"
          loading={loading}
          onReload={() => setReload((value) => value + 1)}
          headerActions={data && <StatusBadge status={data.status} />}
        >
          {data ? (
            <dl className="grid grid-cols-1 gap-x-8 px-6 pb-6 md:grid-cols-2 xl:grid-cols-3">
              {fields.map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 border-b border-slate-200 py-3 dark:border-slate-700"
                >
                  <dt className="text-sm text-slate-500">{label}</dt>
                  <dd className="text-right text-sm font-semibold">
                    {value ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            !loading && (
              <p className="p-6 text-center">No suspense issue found.</p>
            )
          )}
        </TableCard>
      )}
    </div>
  );
}
