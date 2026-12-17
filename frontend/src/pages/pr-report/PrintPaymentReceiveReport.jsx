import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import LetterHead from "@/components/encaps/print/LetterHead";
import PaymentReceiveReportService from "@/services/PaymentReceiveReportService";
import dayjs from "dayjs";

const fmtMoney = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const fmtDate = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "-";
const statusText = (value) =>
  ({
    0: "Pending",
    1: "Approved",
    2: "Rejected",
    3: "Authorized",
  })[String(value)] || String(value ?? "-");
const display = (value) =>
  value === null || value === undefined || value === "" ? "-" : String(value);
const hasValue = (value) =>
  value !== null &&
  value !== undefined &&
  String(value).trim() !== "" &&
  String(value) !== "0";

// Each entry is independently selectable. Same set/order is used for every category table.
const PRINT_COLUMNS = [
  { key: "id", title: "ID", width: 5, render: (r) => display(r.id) },
  {
    key: "voucher",
    title: "Voucher No",
    width: 10,
    render: (r) => display(r.voucherNo),
  },
  {
    key: "company",
    title: "Company",
    width: 12,
    render: (r) => display(r.companyname),
  },
  {
    key: "paymentFor",
    title: "Payment For",
    width: 8,
    render: (r) => display(r.paymentforname),
  },
  {
    key: "party",
    title: "Chart Head Name",
    width: 22,
    render: (r) => {
      const name = r.partyName || r.chartofheadname || "-";
      const zone = r.zoneName || r.zonename || "";
      return zone && !name.toLowerCase().includes(zone.toLowerCase())
        ? `${name} — ${zone}`
        : name;
    },
  },
  {
    key: "date",
    title: "Rec Date",
    width: 8,
    render: (r) => fmtDate(r.recDate),
  },
  { key: "bank", title: "Bank", width: 13, render: (r) => display(r.bankname) },
  {
    key: "amount",
    title: "Amount",
    width: 10,
    align: "right",
    render: (r) => fmtMoney(r.amount),
  },
  {
    key: "transaction",
    title: "Transaction",
    width: 12,
    render: (r) =>
      `TRX ID: ${hasValue(r.trxId) ? r.trxId : "-"} | Ref: ${hasValue(r.ref) ? r.ref : "-"}`,
  },
  {
    key: "check",
    title: "Check Info",
    width: 11,
    render: (r) =>
      `Ch No: ${hasValue(r.checkNo) ? r.checkNo : "-"} | Ch D: ${fmtDate(r.checkDate)}`,
  },
  {
    key: "status",
    title: "Status",
    width: 8,
    render: (r) => statusText(r.status),
  },
  { key: "note", title: "Note", width: 12, render: (r) => display(r.note) },
];
const DEFAULT_SELECTED = PRINT_COLUMNS.map((c) => c.key);

export default function PrintPaymentReceiveReport() {
  const [searchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [columnsSelected, setColumnsSelected] = useState(DEFAULT_SELECTED);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // The latest service accepts ONE filters object and returns {data, summary}.
      const params = new URLSearchParams(queryKey);
      const filters = Object.fromEntries(
        [
          "companyId",
          "bankId",
          "chartOfHeadId",
          "paymentFor",
          "recType",
          "status",
          "startDate",
          "endDate",
        ].map((key) => [key, params.get(key) ?? ""]),
      );
      // Also permit opening a print URL created by the older report page.
      const oldNames = {
        companyId: "filterCompany",
        bankId: "filterBank",
        chartOfHeadId: "filterDealer",
        paymentFor: "filterPaymentFor",
        recType: "filterRecType",
        status: "filterStatus",
        startDate: "start",
        endDate: "end",
      };
      Object.keys(oldNames).forEach((key) => {
        if (!filters[key]) filters[key] = params.get(oldNames[key]) || "";
      });
      // Print exactly the Approved-only report, including old print links.
      filters.status = 1;
      const response = await new PaymentReceiveReportService().getAll(filters);
      const data = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];
      setRows(data);
    } catch (e) {
      setRows([]);
      setError(
        e?.response?.data?.message ||
          e?.message ||
          "Could not load the report.",
      );
    } finally {
      setLoading(false);
    }
  }, [queryKey]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);
  const visibleColumns = useMemo(
    () => PRINT_COLUMNS.filter((c) => columnsSelected.includes(c.key)),
    [columnsSelected],
  );
  const total = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.amount || 0), 0),
    [rows],
  );
  const grouped = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const name = row.paymentforname || "Other";
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(row);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);
  const dateFrom = searchParams.get("startDate") || searchParams.get("start");
  const dateTo = searchParams.get("endDate") || searchParams.get("end");
  const period = `From ${dateFrom ? fmtDate(dateFrom) : "All Dates"} to ${dateTo ? fmtDate(dateTo) : "All Dates"}`;

  const toggleColumn = (key) =>
    setColumnsSelected((old) => {
      if (old.includes(key))
        return old.length > 1 ? old.filter((x) => x !== key) : old;
      return [...old, key];
    });
  const handlePrint = () => {
    if (!loading && !error && rows.length) window.print();
  };
  const categoryTotals = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const name = row.paymentforname || "Other";
      const record = map.get(name) || { name, count: 0, total: 0 };
      record.count += 1;
      record.total += Number(row.amount || 0);
      map.set(name, record);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const uniqueReceivers = useMemo(
    () =>
      new Set(
        rows
          .filter((r) => r.chartOfHeadId != null)
          .map((r) => `${r.recType ?? ""}:${r.chartOfHeadId}`),
      ).size,
    [rows],
  );
  const averageAmount = rows.length ? total / rows.length : 0;
  const [columnsOpen, setColumnsOpen] = useState(false);
  const showAll = () => setColumnsSelected(DEFAULT_SELECTED);

  return (
    <div className="pr-print-page">
      <div className="pr-print-document">
        <LetterHead />
        <div className="pr-print-toolbar no-print">
          <button
            type="button"
            className="pr-print-button"
            disabled={loading || !!error || !rows.length}
            onClick={handlePrint}
          >
            Print Report
          </button>
          <Link to="/payment-receive-reports" className="pr-back-button">
            Go Back
          </Link>
          <div className="pr-column-menu">
            <button
              type="button"
              className="pr-reset-button"
              onClick={() => setColumnsOpen((open) => !open)}
              aria-expanded={columnsOpen}
              aria-controls="pr-column-dropdown"
            >
              Columns ({visibleColumns.length}/{PRINT_COLUMNS.length}) ▾
            </button>
            {columnsOpen && (
              <div id="pr-column-dropdown" className="pr-column-dropdown">
                <div className="pr-column-dropdown-header">
                  <b>Select columns</b>
                  <button
                    type="button"
                    className="pr-show-all"
                    onClick={showAll}
                  >
                    Show all
                  </button>
                </div>
                <div className="pr-column-options">
                  {PRINT_COLUMNS.map((col) => (
                    <label key={col.key} className="pr-column-choice">
                      <input
                        type="checkbox"
                        checked={columnsSelected.includes(col.key)}
                        onChange={() => toggleColumn(col.key)}
                      />
                      {col.title}
                    </label>
                  ))}
                </div>
                <small>
                  SN is always shown. Changes apply to print and screen.
                </small>
                <button
                  type="button"
                  className="pr-done"
                  onClick={() => setColumnsOpen(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
        <h2 className="pr-print-title">Payment Receive Statement</h2>
        <div className="pr-print-period">{period}</div>

        {loading && <p className="no-print">Loading report...</p>}
        {!!error && (
          <div className="pr-error no-print">
            {error}{" "}
            <button type="button" onClick={fetchReport}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="pr-summary">
              <div className="pr-summary-main">
                <div>
                  <small>Grand Total</small>
                  <strong>৳ {fmtMoney(total)}</strong>
                </div>
                <div>
                  <small>Transactions</small>
                  <strong>{rows.length.toLocaleString("en-BD")}</strong>
                </div>
                <div>
                  <small>Payment Categories</small>
                  <strong>{categoryTotals.length}</strong>
                </div>
                <div>
                  <small>Unique Receivers</small>
                  <strong>{uniqueReceivers.toLocaleString("en-BD")}</strong>
                </div>
                <div>
                  <small>Average / Transaction</small>
                  <strong>৳ {fmtMoney(averageAmount)}</strong>
                </div>
              </div>
              <div className="pr-category-totals">
                {categoryTotals.map((g) => (
                  <span key={g.name}>
                    <b>{g.name}</b> · {g.count} receipts ·{" "}
                    <strong>৳ {fmtMoney(g.total)}</strong>
                  </span>
                ))}
              </div>
            </div>

            {grouped.length === 0 && <p className="pr-empty">No data found.</p>}
            {grouped.map(([groupName, items]) => {
              const groupTotal =
                categoryTotals.find((g) => g.name === groupName)?.total ??
                items.reduce((s, r) => s + Number(r.amount || 0), 0);
              const amountVisible = columnsSelected.includes("amount");
              return (
                <section className="pr-group" key={groupName}>
                  <h3>
                    Payment Receive Statement for {groupName}{" "}
                    <span className="pr-group-count">
                      ({items.length} receipts)
                    </span>
                  </h3>
                  <p>{period}</p>
                  <table className="pr-table">
                    <colgroup>
                      <col style={{ width: "3.5%" }} />
                      {visibleColumns.map((col) => (
                        <col
                          key={col.key}
                          style={{
                            width: `${(96.5 * col.width) / visibleColumns.reduce((sum, c) => sum + c.width, 0)}%`,
                          }}
                        />
                      ))}
                    </colgroup>
                    <thead>
                      <tr>
                        <th>SN</th>
                        {visibleColumns.map((col) => (
                          <th
                            key={col.key}
                            className={col.align === "right" ? "right" : ""}
                          >
                            {col.title}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((row, i) => (
                        <tr key={`${row.id}-${i}`}>
                          <td className="sn-cell">{i + 1}</td>
                          {visibleColumns.map((col) => (
                            <td
                              key={col.key}
                              className={
                                col.align === "right" ? "right numeric" : ""
                              }
                            >
                              {col.render(row)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>

                    <tfoot>
                      <tr className="total-row">
                        {(() => {
                          const amountIndex = visibleColumns.findIndex(
                            (col) => col.key === "amount",
                          );

                          if (amountIndex === -1) {
                            return (
                              <td
                                colSpan={visibleColumns.length + 1}
                                className="right"
                              >
                                <strong>
                                  {groupName} Total: {fmtMoney(groupTotal)}
                                </strong>
                              </td>
                            );
                          }

                          const remainingColumns =
                            visibleColumns.length - amountIndex - 1;

                          return (
                            <>
                              <td
                                colSpan={amountIndex + 1}
                                className="total-label"
                              >
                                <strong>{groupName} Total</strong>
                              </td>

                              <td className="right numeric">
                                <strong>{fmtMoney(groupTotal)}</strong>
                              </td>

                              {remainingColumns > 0 && (
                                <td colSpan={remainingColumns}></td>
                              )}
                            </>
                          );
                        })()}
                      </tr>
                    </tfoot>
                  </table>
                </section>
              );
            })}
            <div className="pr-grand-footer">
              Grand Total: ৳ {fmtMoney(total)}{" "}
              <span>
                ({rows.length} transactions across {categoryTotals.length}{" "}
                categories)
              </span>
            </div>
          </>
        )}
      </div>
      <style>{`
        .pr-print-page{background:#fff;color:#111;min-height:100vh;padding:12px;font-family:Arial,sans-serif}
        .pr-print-document{background:#fff;color:#111;max-width:1700px;margin:auto}
        .pr-print-toolbar{display:flex;align-items:center;gap:8px;margin:12px 0}
        .pr-print-toolbar a,.pr-print-toolbar button{border:0;border-radius:5px;padding:8px 13px;font-size:13px;cursor:pointer;text-decoration:none;color:white}
        .pr-print-button{background:#238b6a}.pr-back-button{background:#4055d7}.pr-reset-button{background:#64748b}
        .pr-print-button:disabled{opacity:.5;cursor:not-allowed}
        .pr-column-menu{position:relative;margin-left:auto}
        .pr-column-dropdown{position:absolute;z-index:100;top:calc(100% + 5px);right:0;width:245px;max-height:385px;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;box-shadow:0 10px 24px rgba(0,0,0,.18);border-radius:6px;padding:11px;color:#172033}
        .pr-column-dropdown-header{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding-bottom:7px;border-bottom:1px solid #e2e8f0}
        .pr-column-dropdown .pr-show-all{color:#2452a2;border:0;padding:0;font-size:11px;background:none;text-decoration:underline}
        .pr-column-options{display:grid;grid-template-columns:1fr;gap:4px;margin:8px 0}
        .pr-column-choice{display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px;padding:3px 2px}
        .pr-column-choice input{accent-color:#2563eb}
        .pr-column-dropdown small{display:block;color:#64748b;font-size:10px;margin:6px 0}
        .pr-column-dropdown .pr-done{width:100%;padding:6px;color:#fff;background:#4055d7;border-radius:4px}
        .pr-print-title{font-size:19px;font-weight:bold;text-align:center;margin:8px 0 2px}
        .pr-print-period{text-align:center;font-size:12px;margin-bottom:10px}
        .pr-summary{margin:8px 0 12px}
        .pr-summary-main{display:flex;flex-wrap:wrap;gap:5px}
        .pr-summary-main>div{border:1px solid #a8b4c2;border-radius:4px;min-width:135px;flex:1;padding:5px 8px;display:flex;flex-direction:column;gap:3px}
        .pr-summary-main small{font-size:10px;color:#475569}.pr-summary-main strong{font-size:13px;white-space:nowrap}
        .pr-category-totals{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
        .pr-category-totals span{border:1px solid #cad2dc;padding:4px 7px;border-radius:3px;font-size:10px}
        .pr-group{margin:12px 0 18px}
        .pr-group h3{text-align:center;font-size:14px;font-weight:bold;margin:0}
        .pr-group>p{text-align:center;font-size:11px;margin:2px 0 6px}
        .pr-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:10px;border:1px solid #333}
        .pr-table th,.pr-table td{border:1px solid #555;padding:4px 5px;vertical-align:top;overflow-wrap:anywhere}
        .pr-table th{background:#eef1f5;font-weight:bold;text-align:center}
        .pr-table td.right,.pr-table th.right{text-align:right}
        .pr-table .sn-cell{text-align:center;font-weight:600;font-variant-numeric:tabular-nums}
        .pr-group-count{font-size:11px;font-weight:normal}
        .pr-table .numeric{white-space:nowrap;font-variant-numeric:tabular-nums}
        .pr-table tfoot td{background:#f2f4f7;font-weight:bold}
        .pr-grand-footer{text-align:right;border-top:2px solid #111;padding-top:6px;font-size:13px;font-weight:bold}
        .pr-grand-footer span{font-size:10px;font-weight:normal}
        .pr-error{color:#be123c;margin:10px 0}.pr-error button{text-decoration:underline}
        @page{size:A4 landscape;margin:9mm}
        @media print{
          html,body,#root{background:#fff!important;color:#000!important;height:auto!important;overflow:visible!important}
          body *{visibility:hidden!important}
          .pr-print-page,.pr-print-page *{visibility:visible!important}
          .pr-print-page{position:relative;left:0;top:0;width:100%;min-height:0;padding:0!important;background:#fff!important}
          .pr-print-document{width:100%!important;max-width:none!important;margin:0!important}
          .no-print{display:none!important}
          .pr-print-title{font-size:16px;margin:5px 0 2px}
          .pr-print-period{font-size:10px;margin-bottom:6px}
          .pr-summary{margin:6px 0 8px}
          .pr-summary-main>div{padding:3px 5px;min-width:90px}
          .pr-summary-main strong{font-size:10px}
          .pr-category-totals span{font-size:9px;padding:2px 4px}
          .pr-group{margin:9px 0 13px;break-inside:auto}
          .pr-group h3{font-size:12px}
          .pr-group>p{font-size:9px}
          .pr-table{font-size:8px}
          .pr-table th,.pr-table td{padding:3px 4px}
          .pr-table thead{display:table-header-group}
          .pr-table tfoot{display:table-row-group}
          .pr-table tr{break-inside:avoid;page-break-inside:avoid}
          .pr-grand-footer{font-size:11px}

      
          .pr-table tfoot .total-row td {
            background: #f2f4f7;
            font-weight: 700;
          }

          *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
        }
          .pr-table tfoot td.total-label {
            text-align: right !important;
            padding-right: 10px !important;
            font-weight: 700;
            vertical-align: middle;
          }

      `}</style>
    </div>
  );
}
