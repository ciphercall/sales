import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "../../components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";
import JournalEntryService from "@/services/JournalEntryService";

const PrintJournalEntryDetails = () => {
  const { id } = useParams();

  function print() {
    window.print();
  }

  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  async function getOne(entryId) {
    try {
      const data = await new JournalEntryService().getOne(entryId);
      setDetails(data);
    } catch (err) {
      console.error("Error fetching Journal Entry Details:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getOne(id);
  }, [id]);

  const status =
    details?.status === 0
      ? "Pending"
      : details?.status === 1
        ? "Approved"
        : "Rejected";

  const statusClass =
    details?.status === 1
      ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
      : details?.status === 2
        ? "bg-rose-100 text-rose-800 ring-rose-200"
        : "bg-amber-100 text-amber-800 ring-amber-200";

  const infoRow = (label, value) => (
    <div className="flex items-start justify-between gap-2 border-b border-slate-100 py-1 last:border-b-0">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <span className="text-sm font-medium text-slate-900">
        {value || "N/A"}
      </span>
    </div>
  );

  return (
    <>
      <div className="print-black">
        <style>
          {`
          /* ===== Screen polish ===== */
          .doc-bg{
            background:
              radial-gradient(1200px 400px at 50% -50%, rgba(59,130,246,.20), transparent 55%),
              radial-gradient(900px 350px at 100% 0%, rgba(16,185,129,.14), transparent 45%),
              radial-gradient(900px 350px at 0% 0%, rgba(244,63,94,.10), transparent 45%);
          }

          /* ===== Print-specific styles ===== */
          @media print {
            body {
              color: black !important;
              background: white !important;
            }
            .print-black { color: black !important; }
            .no-print { display: none !important; }
            .print-card{
              box-shadow: none !important;
              border: 1px solid #000 !important;
            }
            table, th, td {
              color: black !important;
              border-color: black !important;
            }
            .status-pill{
              color: black !important;
              background: white !important;
              border: 1px solid #000 !important;
            }
          }
        `}
        </style>

        <LetterHead />

        {/* Actions */}
        <div className="no-print mb-2 flex flex-wrap gap-2">
          <Button
            onClick={() => print()}
            text={"Print"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600 text-white"
          />
          <Link to={`/details-jr-entries/${id}`}>
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
            />
          </Link>
        </div>

        {/* Document */}
        <div className="doc-bg mx-auto max-w-5xl rounded-2xl p-1">
          <div className="print-card rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            {/* Top bar */}
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-1.5 rounded-full bg-gradient-to-b from-blue-600 to-emerald-500" />
                  <div>
                    <h3 className="text-xl font-extrabold tracking-tight text-slate-900">
                      Journal Entry
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Company:{" "}
                      <span className="font-semibold text-slate-900">
                        {details?.company?.nameEn || "N/A"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Sector:{" "}
                      <span className="font-semibold text-slate-900">
                        {details?.sector?.name || "-"}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Status pill */}
                <div className="mt-2 inline-flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </span>
                  <span
                    className={`status-pill inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ${statusClass}`}
                  >
                    {status}
                  </span>
                </div>
              </div>

              {/* Voucher info card */}
              <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Voucher Summary
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    #{details?.voucherNo || "N/A"}
                  </span>
                </div>

                {infoRow(
                  "Voucher Date",
                  details?.recDate && dayjs(details?.recDate).isValid()
                    ? dayjs(details?.recDate).format("MMMM D, YYYY")
                    : "N/A",
                )}
                {infoRow("Transaction No", details?.trxId)}
                {infoRow("Check No", details?.checkNo)}
                {infoRow(
                  "Check Date",
                  details?.checkDate && dayjs(details.checkDate).isValid()
                    ? dayjs(details.checkDate).format("MMMM D, YYYY")
                    : "N/A",
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="my-3 h-px w-full bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

            {/* Entries Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="px-3 py-2 text-left text-xs font-bold uppercase tracking-wider">
                      Debit SubGroup
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-bold uppercase tracking-wider">
                      Debit Ledger
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-bold uppercase tracking-wider">
                      Credit SubGroup
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-bold uppercase tracking-wider">
                      Credit Ledger
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-bold uppercase tracking-wider">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody className="text-sm">
                  <tr className="odd:bg-white even:bg-slate-50">
                    <td className="border-t border-slate-200 px-3 py-2 align-top">
                      <div className="font-semibold text-slate-900">
                        {details?.debitSubGroup?.name || "N/A"}
                      </div>
                    </td>
                    <td className="border-t border-slate-200 px-3 py-2 align-top">
                      <div className="font-semibold text-slate-900">
                        {details?.debitHead?.name || "N/A"}
                      </div>
                    </td>
                    <td className="border-t border-slate-200 px-3 py-2 align-top">
                      <div className="font-semibold text-slate-900">
                        {details?.creditSubGroup?.name || "N/A"}
                      </div>
                    </td>
                    <td className="border-t border-slate-200 px-3 py-2 align-top">
                      <div className="font-semibold text-slate-900">
                        {details?.creditHead?.name || "N/A"}
                      </div>
                    </td>
                    <td className="border-t border-slate-200 px-3 py-2 text-right align-top">
                      <div className="text-base font-extrabold text-slate-900">
                        {details?.debit ?? 0}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Remarks */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center justify-between">
                <h4 className="text-sm font-extrabold uppercase tracking-wide text-slate-800">
                  Remarks
                </h4>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {details?.note || "N/A"}
              </p>
            </div>

            {/* Footer signatures */}
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <Signature name="Prepared By" />
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <Signature name="Authorized By" />
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <Signature name="Managing Director" />
              </div>
            </div>

            {/* Tiny footer line */}
            <div className="mt-4 text-center text-[11px] font-medium text-slate-500">
              Generated by Sales & Accounts • {dayjs().format("MMMM D, YYYY")}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintJournalEntryDetails;
