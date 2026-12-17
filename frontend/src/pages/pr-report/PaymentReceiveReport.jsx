import "@/pages/bank-ledger/BankLedgerAppearance.css";
import WaveLoader from "@/components/ui/WaveLoader";
import React, { useEffect, useMemo, useState } from "react";
import ReactSelect from "@/components/ui/LayeredSelect";
import Icon from "@/components/ui/Icon";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import CompanyService from "@/services/CompanyService";
import BankListService from "@/services/BankListService";
import PaymentTypeService from "@/services/PaymentTypeService";
import PaymentReceiveReportService from "@/services/PaymentReceiveReportService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Link } from "react-router-dom";

const money = (v) =>
  Number(v || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const statusLabel = (s) =>
  ({ 0: "Pending", 1: "Approved", 2: "Rejected", 3: "Authorized" })[
    String(s)
  ] || String(s ?? "-");
const dateText = (d) => (d ? dayjs(d).format("DD-MM-YYYY") : "All Dates");
const multiIds = (opts) => opts.map((o) => o.value);
const columns = [
  "SN",
  "ID",
  "Voucher No",
  "Company",
  "Payment For",
  "Chart Head Name",
  "Rec Date",
  "Bank",
  "Amount",
  "Transaction",
  "Check Info",
  "Status",
  "Note",
];
// One identical column layout for every payment group, regardless of content length.
const columnWidths = [
  55, 74, 130, 170, 105, 330, 110, 190, 130, 125, 105, 105, 145,
];

export default function PaymentReceiveReport() {
  const dispatch = useDispatch();
  const [companies, setCompanies] = useState([]);
  const [banks, setBanks] = useState([]);
  const [paymentFors, setPaymentFors] = useState([]);
  const [dealerRows, setDealerRows] = useState([]);
  const [partyLoading, setPartyLoading] = useState(false);
  const [company, setCompany] = useState([]);
  const [bank, setBank] = useState([]);
  const [dealer, setDealer] = useState([]);
  const [paymentFor, setPaymentFor] = useState(null);
  const [recType, setRecType] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [report, setReport] = useState({ data: [], summary: null });
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    let active = true;
    (async () => {
      try {
        const [companyData, bankData, paymentData] = await Promise.all([
          new CompanyService().getAll(),
          new BankListService().getBankList(),
          new PaymentTypeService().getAll(),
        ]);
        if (!active) return;
        setCompanies(
          (companyData || []).map((c) => ({ label: c.nameEn, value: c.id })),
        );
        setBanks(
          (bankData || []).map((b) => ({ label: b.bankName, value: b.id })),
        );
        setPaymentFors(
          (paymentData || []).map((p) => ({ label: p.name, value: p.id })),
        );
      } catch (err) {
        if (active) setError(err?.message || "Could not load filter options");
      }
    })();
    return () => {
      active = false;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  // Party options are dependent on Payment For, RecType and selected companies.
  // Each change clears any stale party selection so it never filters by the old category.
  useEffect(() => {
    let active = true;
    setDealer([]);
    setDealerRows([]);
    setPartyLoading(true);
    (async () => {
      try {
        const rows = await new PaymentReceiveReportService().getDealerOptions({
          paymentFor: paymentFor?.value ?? "",
          recType: recType?.value ?? "",
          companyId: multiIds(company),
        });
        if (active) setDealerRows(rows);
      } catch (err) {
        if (active)
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Party list could not be loaded",
          );
      } finally {
        if (active) setPartyLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    paymentFor?.value,
    recType?.value,
    company.map((c) => c.value).join(","),
  ]);

  const normalize = (s) =>
    String(s || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  const dealers = useMemo(() => {
    const unique = new Map();
    dealerRows.forEach((d) => {
      const key = String(d.chartOfHeadId);
      const name = d.chartofheadname || `Ledger ${key}`;
      const zone = d.zoneName || "";
      if (!unique.has(key))
        unique.set(key, {
          value: d.chartOfHeadId,
          label: `${name}${zone ? ` — ${zone}` : ""}`,
        });
    });
    return [...unique.values()];
  }, [dealerRows]);

  const filters = () => ({
    companyId: multiIds(company),
    bankId: multiIds(bank),
    chartOfHeadId: multiIds(dealer),
    paymentFor: paymentFor?.value ?? "",
    recType: recType?.value ?? "",
    status: 1,
    startDate: start ? dayjs(start).format("YYYY-MM-DD") : "",
    endDate: end ? dayjs(end).format("YYYY-MM-DD") : "",
  });

  const search = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await new PaymentReceiveReportService().getAll(filters());
      setReport({
        data: Array.isArray(result?.data) ? result.data : [],
        summary: result?.summary || null,
      });
      setSearched(true);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setCompany([]);
    setBank([]);
    setDealer([]);
    setPaymentFor(null);
    setRecType(null);
    setStart(null);
    setEnd(null);
    setReport({ data: [], summary: null });
    setSearched(false);
    setError("");
  };

  const grouped = useMemo(() => {
    const map = new Map();
    (report.data || []).forEach((row) => {
      const name = row.paymentforname || "Other";
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(row);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [report.data]);

  // Summary is calculated from exactly the same filtered rows displayed below.
  const summaryStats = useMemo(() => {
    const records = report.data || [];
    const total = records.reduce(
      (sum, row) => sum + Number(row.amount || 0),
      0,
    );
    const receiverKeys = new Set(
      records
        .filter(
          (row) =>
            row.chartOfHeadId !== null &&
            row.chartOfHeadId !== undefined &&
            row.chartOfHeadId !== "",
        )
        .map((row) => `${row.recType ?? ""}:${row.chartOfHeadId}`),
    );
    const categoryMap = new Map();
    records.forEach((row) => {
      const name = row.paymentforname || "Other";
      const category = categoryMap.get(name) || { name, count: 0, total: 0 };
      category.count += 1;
      category.total += Number(row.amount || 0);
      categoryMap.set(name, category);
    });
    return {
      grandTotal: total,
      transactions: records.length,
      categoryCount: categoryMap.size,
      uniqueReceivers: receiverKeys.size,
      average: records.length ? total / records.length : 0,
      categories: [...categoryMap.values()].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    };
  }, [report.data]);
  const period = `From ${dateText(start)} to ${dateText(end)}`;
  const inputStyle = "react-select";
  const multi = {
    isMulti: true,
    isSearchable: true,
    isClearable: true,
    className: inputStyle,
    classNamePrefix: "select",
  };
  const partyLabel =
    recType?.value === 2
      ? "Employee"
      : recType?.value === 3
        ? "Vendor"
        : recType?.value === 1
          ? "Dealer"
          : "Dealer / Employee / Vendor";

  return (
    <div className="bank-ledger-page payment-receive-page p-4">
      <SearchFilterCard
        title="Payment Receive Report"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label className="form-label">Company</label>
          <ReactSelect
            {...multi}
            options={companies}
            value={company}
            onChange={(v) => setCompany(v || [])}
            placeholder="All companies"
          />
        </div>
        <div>
          <label className="form-label">Payment For</label>
          <ReactSelect
            className={inputStyle}
            classNamePrefix="select"
            options={paymentFors}
            value={paymentFor}
            onChange={setPaymentFor}
            isClearable
            isSearchable
            placeholder="All payment types"
          />
        </div>
        <div>
          <label className="form-label">RecType</label>
          <ReactSelect
            className={inputStyle}
            classNamePrefix="select"
            options={[
              { label: "Dealer", value: 1 },
              { label: "Employee", value: 2 },
              { label: "Vendor", value: 3 },
            ]}
            value={recType}
            onChange={setRecType}
            isClearable
            isSearchable
            placeholder="All types"
          />
        </div>
        <div>
          <label className="form-label">{partyLabel}</label>
          <ReactSelect
            {...multi}
            isLoading={partyLoading}
            isDisabled={partyLoading}
            options={dealers}
            value={dealer}
            onChange={(v) => setDealer(v || [])}
            placeholder={`All ${partyLabel.toLowerCase()}`}
            noOptionsMessage={() => "No matching parties in master/list"}
          />
        </div>
        <div>
          <label className="form-label">Bank</label>
          <ReactSelect
            {...multi}
            options={banks}
            value={bank}
            onChange={(v) => setBank(v || [])}
            placeholder="All banks"
          />
        </div>
        <div>
          <label className="form-label">Status</label>
          <div className="form-control flex items-center">Approved</div>
        </div>
        <div>
          <label className="form-label">Start Date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(dates) => setStart(dates[0] || null)}
            options={{ dateFormat: "d/m/Y" }}
          />
        </div>
        <div>
          <label className="form-label">End Date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(dates) => setEnd(dates[0] || null)}
            options={{ dateFormat: "d/m/Y" }}
          />
        </div>
        <div className={filterToolbarClass}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`btn btn-sm disabled:opacity-50 ${searchButtonClass}`}
              disabled={loading}
              onClick={search}
            >
              <Icon icon="heroicons:magnifying-glass" className="text-base" />
              Search
            </button>
            <button
              type="button"
              className={`btn btn-sm ${secondaryFilterButtonClass}`}
              onClick={reset}
            >
              <Icon icon="heroicons:arrow-path" className="text-base" />
              Reset
            </button>
          </div>
        </div>
      </SearchFilterCard>
      {error && <p className="my-2 text-red-500">{error}</p>}
      {loading && (
        <div className="flex justify-center p-4">
          <WaveLoader label="Loading data" />
        </div>
      )}
      {searched && (
        <>
          <div className="my-3 flex justify-end">
            <Renderer permissions={[permissions.prReport.print]}>
              <Link
                className={`btn btn-sm ${secondaryFilterButtonClass}`}
                to={`/_print/pr-report-print?${new URLSearchParams(Object.entries(filters()).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v ?? "")])).toString()}`}
              >
                Print
              </Link>
            </Renderer>
          </div>
          <h3 className="mb-1 text-center text-xl font-bold">
            Payment Receive Statement
          </h3>
          <p className="mb-3 text-center">{period}</p>
          <div className="mb-3 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3 xl:grid-cols-5">
              {[
                ["Grand Total", `৳ ${money(summaryStats.grandTotal)}`],
                [
                  "Transactions",
                  summaryStats.transactions.toLocaleString("en-BD"),
                ],
                [
                  "Payment Categories",
                  summaryStats.categoryCount.toLocaleString("en-BD"),
                ],
                [
                  "Unique Receivers",
                  summaryStats.uniqueReceivers.toLocaleString("en-BD"),
                ],
                ["Average / Transaction", `৳ ${money(summaryStats.average)}`],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded border border-slate-600/60 bg-slate-900/30 px-2.5 py-1.5 leading-tight"
                >
                  <div className="text-xs text-slate-300">{label}</div>
                  <div className="text-sm font-semibold tabular-nums">
                    {value}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {summaryStats.categories.map((group) => (
                <div
                  key={group.name}
                  className="inline-flex flex-wrap items-center gap-1.5 rounded border border-slate-600/60 bg-slate-900/30 px-2 py-1"
                >
                  <span className="text-xs text-slate-300">
                    {group.name} · {group.count} receipts ·
                  </span>
                  <strong className="whitespace-nowrap text-xs tabular-nums">
                    ৳ {money(group.total)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
          {grouped.length === 0 ? (
            <p className="p-6 text-center">No data found</p>
          ) : (
            grouped.map(([groupName, rows]) => (
              <section key={groupName} className="mb-5">
                <h4 className="text-center text-lg font-bold">
                  Payment Receive Statement for {groupName}{" "}
                  <span className="text-sm font-normal">
                    ({rows.length} receipts)
                  </span>
                </h4>
                <p className="mb-2 text-center text-sm">{period}</p>
                <div className="overflow-x-auto">
                  <table
                    className="w-full table-fixed border-collapse text-sm"
                    style={{ minWidth: 1774 }}
                  >
                    <colgroup>
                      {columnWidths.map((w, i) => (
                        <col key={i} style={{ width: w }} />
                      ))}
                    </colgroup>
                    <thead>
                      <tr>
                        {columns.map((c) => (
                          <th key={c} className="border p-2">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((item, i) => {
                        const zone = item.zoneName || item.zonename || "";
                        const chartName =
                          item.partyName || item.chartofheadname || "-";
                        return (
                          <tr
                            key={`${groupName}-${item.id}-${i}`}
                            className="text-center"
                          >
                            <td className="border p-2 font-semibold tabular-nums">
                              {i + 1}
                            </td>
                            <td className="border p-2">{item.id}</td>
                            <td className="border p-2">{item.voucherNo}</td>
                            <td className="border p-2">{item.companyname}</td>
                            <td className="border p-2">
                              {item.paymentforname}
                            </td>
                            <td className="border p-2">
                              {chartName}
                              {zone &&
                              !normalize(chartName).includes(normalize(zone))
                                ? ` — ${zone}`
                                : ""}
                            </td>
                            <td className="border p-2">
                              {dateText(item.recDate)}
                            </td>
                            <td className="border p-2">{item.bankname}</td>
                            <td className="border p-2 text-right">
                              {money(item.amount)}
                            </td>
                            <td className="border p-2">
                              TRX ID: {item.trxId || "-"}
                              <div>Ref: {item.ref || "-"}</div>
                            </td>
                            <td className="border p-2">
                              Ch No: {item.checkNo || "-"}
                              <div>Ch D: {item.checkDate || "-"}</div>
                            </td>
                            <td className="border p-2">
                              {statusLabel(item.status)}
                            </td>
                            <td className="border p-2">{item.note || "-"}</td>
                          </tr>
                        );
                      })}
                      <tr className="font-bold">
                        <td className="border p-2 text-right" colSpan={8}>
                          {groupName} Total
                        </td>
                        <td className="border p-2 text-right">
                          {money(
                            rows.reduce((s, r) => s + Number(r.amount || 0), 0),
                          )}
                        </td>
                        <td className="border p-2" colSpan={4}></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}
