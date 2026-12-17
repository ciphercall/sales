import React, { useEffect, useMemo, useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import dayjs from "dayjs";

import Button from "@/old/components/ui/Button.jsx";

import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";

import Signature from "@/old/components/ui/Signature.jsx";

import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

//

const bagToTon = (bagQty) => {
  return (Number(bagQty || 0) * 50) / 1000;
};

//

const safeDate = (d) => {
  const x = dayjs(d);

  return x.isValid() ? x.format("DD-MM-YYYY") : "-";
};

const formatSalesPerson = (person) => {
  const rawName = String(person?.employeeName || "").trim();

  if (!rawName) return "";

  return rawName.replace(/\s*\(emp-[^)]+\)\s*$/i, "").trim();
};

const parseCsv = (v) => {
  const s = String(v || "").trim();

  if (!s || s === "all") return [];

  return s

    .split(",")

    .map((x) => String(x).trim())

    .filter(Boolean)

    .filter((x) => x !== "all");
};

const PRINT_COLUMNS = [
  { key: "sn", label: "SN" },

  { key: "dealer", label: "Dealer" },

  { key: "loadPoint", label: "Load Point" },

  { key: "balance", label: "Balance" },

  { key: "saleTon", label: "Qty(Ton)" },

  { key: "saleBag", label: "Qty(Bag)" },

  { key: "commission", label: "Commission" },

  { key: "mt", label: "MT" },

  { key: "yt", label: "YT" },

  { key: "remaining", label: "Remaining" },

  { key: "saleAmount", label: "S Amount" },

  { key: "prTotal", label: "Payment" },

  { key: "dueLimit", label: "Due Limit" },

  { key: "dueAmount", label: "Due Amount" },

  { key: "icPc", label: "IC & PC" },
  { key: "saleDetails", label: "Sale Details" },
];

export default function DealerSaleCommissionPrint() {
  const [sp] = useSearchParams();

  const service = useMemo(() => new EmpSalesGroupService(), []);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [resp, setResp] = useState({ filters: {}, totals: {}, data: [] });

  // Print-only product summaries. Loaded on demand for selected print column.
  const [saleDetailsByDealer, setSaleDetailsByDealer] = useState({});
  const [saleDetailsLoading, setSaleDetailsLoading] = useState(false);
  const [saleDetailsError, setSaleDetailsError] = useState("");

  // Print-only state: no effect on the source report or API.

  const [orientation, setOrientation] = useState("landscape");

  const [menuOpen, setMenuOpen] = useState(false);

  const [columnsOpen, setColumnsOpen] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState(() =>
    Object.fromEntries(PRINT_COLUMNS.map(({ key }) => [key, true])),
  );

  const toggleColumn = (key) => {
    setVisibleColumns((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const startDate =
    sp.get("startDate") || dayjs().startOf("month").format("YYYY-MM-DD");

  const endDate = sp.get("endDate") || dayjs().format("YYYY-MM-DD");

  const categoryId = Number(sp.get("categoryId") || 5);

  const depotIds = parseCsv(sp.get("depotId"));

  const zoneId = sp.get("zoneId") || "";

  const dealerIds = parseCsv(sp.get("dealerId"));

  const dateRangeLabel = `${safeDate(startDate)} to ${safeDate(endDate)}`;

  useEffect(() => {
    let mounted = true;

    (async () => {
      setLoading(true);

      setError("");

      try {
        const payload = {
          depotId: depotIds,

          zoneId,

          dealerId: dealerIds,

          startDate,

          endDate,

          categoryId,
        };

        const result = await service.getDealerSaleCommissionSummary(payload);

        if (!mounted) return;

        setResp({
          filters: result?.filters || {},

          totals: result?.totals || {},

          data: Array.isArray(result?.data) ? result.data : [],
        });
      } catch (e) {
        if (!mounted) return;

        setError(
          e?.response?.data?.message ||
            e?.message ||
            "Failed to load print report",
        );

        setResp({ filters: {}, totals: {}, data: [] });
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [service, startDate, endDate, categoryId, sp.toString()]);

  useEffect(() => {
    if (
      !visibleColumns.saleDetails ||
      !Array.isArray(resp?.data) ||
      !resp.data.length
    ) {
      setSaleDetailsLoading(false);
      return;
    }

    let cancelled = false;
    const dealers = resp.data.filter((r) => r.dealerId);
    setSaleDetailsByDealer({});
    setSaleDetailsError("");
    setSaleDetailsLoading(true);

    const load = async () => {
      try {
        // Bounded parallelism avoids sending hundreds of requests at once.
        let next = 0;
        const failures = [];
        const worker = async () => {
          while (!cancelled) {
            const i = next++;
            if (i >= dealers.length) return;
            const dealer = dealers[i];
            try {
              const res = await service.getDealerProductWiseSaleDetails({
                dealerId: dealer.dealerId,
                startDate,
                endDate,
                categoryId,
                depotId: depotIds.join(","),
              });
              if (!cancelled) {
                setSaleDetailsByDealer((prev) => ({
                  ...prev,
                  [dealer.dealerId]: {
                    rows: Array.isArray(res?.data) ? res.data : [],
                    totals: res?.totals || {},
                  },
                }));
              }
            } catch (e) {
              failures.push(dealer.dealerId);
              if (!cancelled) {
                setSaleDetailsByDealer((prev) => ({
                  ...prev,
                  [dealer.dealerId]: { error: true, rows: [] },
                }));
              }
            }
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(4, dealers.length) }, worker),
        );
        if (!cancelled && failures.length) {
          setSaleDetailsError(
            `${failures.length} dealer(s) sale details could not be loaded.`,
          );
        }
      } finally {
        if (!cancelled) setSaleDetailsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [
    resp.data,
    visibleColumns.saleDetails,
    service,
    startDate,
    endDate,
    categoryId,
    sp.toString(),
  ]);

  const totals = resp?.totals || {};

  const rows = resp?.data || [];

  const totalCommission = Number(totals?.commissionTotal || 0);

  return (
    <div className="print-black p-4">
      <style>
        {`

          @media print {

            @page { size: A4 ${orientation}; margin: 8mm; }

            body { color: black !important; background: white !important; }

            .print-black { color: black !important; }

            table, th, td { color: black !important; border-color: black !important; }

            .print-hidden { display: none !important; }

            .print-paper { width: 100% !important; max-width: none !important; }

            thead { display: table-header-group; }

            tr { break-inside: avoid; page-break-inside: avoid; }
            .print-paper table { font-size: 8px !important; }
            .print-paper th, .print-paper td { padding: 2px !important; overflow-wrap: anywhere; }

          }

        `}
      </style>

      <div className="print-hidden flex items-start justify-between gap-4">
        <div className="flex gap-4">
          <Button
            onClick={() => {
              if (!loading && !saleDetailsLoading && !saleDetailsError)
                window.print();
            }}
            text={saleDetailsLoading ? "Loading Sale Details..." : "Print"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600 text-white"
          />

          <Link to="/old-all-sales-reports/dealer-sale-commission">
            <Button
              text={"Go Back"}
              icon={"heroicons:arrow-left"}
              className="btn-sm bg-primary-600 text-white"
            />
          </Link>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="Print options"
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen(!menuOpen);

              setColumnsOpen(false);
            }}
            className="rounded border border-gray-300 bg-white px-3 py-2 text-lg font-bold text-gray-800 shadow-sm"
          >
            ⋮
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-50 mt-1 w-56 rounded border border-gray-200 bg-white py-1 text-sm text-gray-800 shadow-xl">
              {["portrait", "landscape"].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setOrientation(value);

                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-gray-100"
                >
                  <span className="capitalize">{value}</span>

                  {orientation === value && (
                    <span className="text-green-600">✓</span>
                  )}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setColumnsOpen(!columnsOpen)}
                className="flex w-full items-center justify-between border-t px-4 py-2 text-left hover:bg-gray-100"
              >
                Columns <span>{columnsOpen ? "▴" : "▾"}</span>
              </button>

              {columnsOpen && (
                <div className="max-h-72 overflow-y-auto border-t py-1">
                  {PRINT_COLUMNS.map((col) => (
                    <label
                      key={col.key}
                      className="flex cursor-pointer items-center gap-2 px-4 py-1.5 hover:bg-gray-100"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[col.key]}
                        onChange={() => toggleColumn(col.key)}
                      />

                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div
        className="print-paper mx-auto"
        style={{
          width: orientation === "portrait" ? "210mm" : "297mm",

          maxWidth: "100%",
        }}
      >
        <LetterHead />

        <br />

        <h6 className="print-black text-center">
          Dealer Sale Commission Report
        </h6>

        <div className="print-black mt-2 text-center text-sm">
          <div>
            <b>Date Range:</b> {dateRangeLabel}
          </div>

          <div className="text-center text-xs">
            <b>Printed At:</b> {dayjs().format("DD-MM-YYYY hh:mm A")}
          </div>
        </div>

        <br />

        {loading ? (
          <div className="print-black">Loading...</div>
        ) : error ? (
          <div className="print-black">{error}</div>
        ) : rows.length ? (
          <table className="w-full table-auto border-collapse border border-gray-300 text-[11px]">
            <thead>
              <tr>
                {visibleColumns.sn && (
                  <th className="w-[35px] border border-gray-300 p-2 text-center">
                    SN
                  </th>
                )}

                {visibleColumns.dealer && (
                  <th className="border border-gray-300 p-2 text-left">
                    Dealer
                  </th>
                )}

                {visibleColumns.loadPoint && (
                  <th className="border border-gray-300 p-2 text-center">
                    Load Point
                  </th>
                )}

                {visibleColumns.balance && (
                  <th className="border border-gray-300 p-2 text-center">
                    Balance
                  </th>
                )}

                {visibleColumns.saleTon && (
                  <th className="border border-gray-300 p-2 text-right">
                    Qty(Ton)
                  </th>
                )}

                {visibleColumns.saleBag && (
                  <th className="border border-gray-300 p-2 text-right">
                    Qty(Bag)
                  </th>
                )}

                {visibleColumns.commission && (
                  <th className="border border-gray-300 p-2 text-right">
                    Commission
                  </th>
                )}

                {visibleColumns.mt && (
                  <th className="border border-gray-300 p-2 text-right">MT</th>
                )}

                {visibleColumns.yt && (
                  <th className="border border-gray-300 p-2 text-right">YT</th>
                )}

                {visibleColumns.remaining && (
                  <th className="border border-gray-300 p-2 text-right">
                    Remaining
                  </th>
                )}

                {visibleColumns.saleAmount && (
                  <th className="border border-gray-300 p-2 text-right">
                    S Amount
                  </th>
                )}

                {visibleColumns.prTotal && (
                  <th className="border border-gray-300 p-2 text-right">
                    Payment
                  </th>
                )}

                {visibleColumns.dueLimit && (
                  <th className="border border-gray-300 p-2 text-right">
                    Due Limit
                  </th>
                )}

                {visibleColumns.dueAmount && (
                  <th className="border border-gray-300 p-2 text-right">
                    Due Amount
                  </th>
                )}

                {visibleColumns.icPc && (
                  <th className="border border-gray-300 p-1 text-center">
                    IC & PC
                  </th>
                )}
                {visibleColumns.saleDetails && (
                  <th className="border border-gray-300 p-1 text-left">
                    Sale Details
                  </th>
                )}
              </tr>
            </thead>

            <tbody>
              {rows.map((r, idx) => (
                <tr key={`${r.dealerId || "dealer"}-${idx}`}>
                  {visibleColumns.sn && (
                    <td className="w-[35px] border border-gray-300 p-2 text-center">
                      {idx + 1}
                    </td>
                  )}

                  {visibleColumns.dealer && (
                    <td className="border border-gray-300 p-2">
                      <div className="font-bold">{r.tradeName || "-"}</div>
                      <div className="font-bold">{r.dealerCode || "-"}</div>

                      {/* <div className="text-[9px]">
                        Dealer ID: {r.dealerId || "-"}
                        {r.dealerCode ? ` | ${r.dealerCode}` : ""}
                      </div> */}

                      {r.phone && (
                        <div className="mt-1 text-[9px] leading-4">
                          Contact: {r.phone}
                        </div>
                      )}

                      {Array.isArray(r.salesPersons) &&
                      r.salesPersons.length > 0 ? (
                        <div className="mt-1 text-[9px] leading-4">
                          {/* <span className="font-semibold">Sales: </span> */}

                          <span>
                            {r.salesPersons

                              .map(formatSalesPerson)

                              .filter(Boolean)

                              .join(", ")}
                          </span>
                        </div>
                      ) : null}
                    </td>
                  )}

                  {visibleColumns.loadPoint && (
                    <td className="border border-gray-300 p-2 text-center">
                      {r.loadPoint || "-"}
                    </td>
                  )}

                  {visibleColumns.balance && (
                    <td className="border border-gray-300 p-2 text-center">
                      <div className="font-medium">
                        C: {nf(r.currentBalance)}
                      </div>

                      <div className="font-medium">
                        L:{" "}
                        {r.ledgerRunningBalance === null
                          ? "-"
                          : nf(r.ledgerRunningBalance)}
                      </div>
                    </td>
                  )}

                  {visibleColumns.saleTon && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(bagToTon(r.totalSaleQtyBag))}
                    </td>
                  )}

                  {visibleColumns.saleBag && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.totalSaleQtyBag)}
                    </td>
                  )}

                  {visibleColumns.commission && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.commissionTotal)}
                    </td>
                  )}

                  {visibleColumns.mt && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.monthlyTargetQuantity)}
                    </td>
                  )}

                  {visibleColumns.yt && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.yearlyTargetQuantity)}
                    </td>
                  )}

                  {visibleColumns.remaining && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(
                        bagToTon(r.totalSaleQtyBag) -
                          Number(r.yearlyTargetQuantity || 0),
                      )}
                    </td>
                  )}

                  {visibleColumns.saleAmount && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.totalSaleAmount)}
                    </td>
                  )}

                  {visibleColumns.prTotal && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.companyWiseReceivedTotal)}
                    </td>
                  )}

                  {visibleColumns.dueLimit && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.dueLimit)}
                    </td>
                  )}

                  {visibleColumns.dueAmount && (
                    <td className="border border-gray-300 p-2 text-right">
                      {nf(r.dueAmount)}
                    </td>
                  )}

                  {visibleColumns.icPc && (
                    <td className="border border-gray-300 p-1 text-center align-middle">
                      <div>IC: {nf(r.incentiveCashBack)}</div>
                      <div>PC: {nf(r.productCount)}</div>
                    </td>
                  )}
                  {visibleColumns.saleDetails && (
                    <td
                      className="border border-gray-300 p-1 align-top"
                      style={{ minWidth: "126px" }}
                    >
                      {saleDetailsByDealer[r.dealerId]?.error ? (
                        <span className="text-red-600">Failed</span>
                      ) : !saleDetailsByDealer[r.dealerId] ? (
                        <span className="text-gray-500">Loading...</span>
                      ) : saleDetailsByDealer[r.dealerId].rows.length === 0 ? (
                        "-"
                      ) : (
                        <div className="space-y-1 text-[9px] leading-tight">
                          {saleDetailsByDealer[r.dealerId].rows.map((p, i) => (
                            <div key={`${p.productId}-${i}`}>
                              <div className="font-semibold">
                                {p.shortName || p.productName}
                              </div>
                              <div>
                                {nf(p.qtyBag)} bag ×{" "}
                                {Number(p.avgSalePrice || 0).toLocaleString(
                                  "en-BD",
                                  {
                                    maximumFractionDigits: 6,
                                  },
                                )}{" "}
                                ≈ {nf(p.saleAmount)}
                              </div>
                            </div>
                          ))}

                          <div className="border-t pt-1 font-bold">
                            Total:{" "}
                            {nf(
                              saleDetailsByDealer[r.dealerId].totals
                                ?.productSaleAmount,
                            )}
                          </div>
                          {Math.abs(
                            Number(
                              saleDetailsByDealer[r.dealerId].totals
                                ?.difference || 0,
                            ),
                          ) >= 0.01 && (
                            <div className="text-red-600">
                              Difference:{" "}
                              {nf(
                                saleDetailsByDealer[r.dealerId].totals
                                  .difference,
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}

              <tr className="font-bold">
                {visibleColumns.sn && (
                  <td className="border border-gray-300 p-2 text-center">-</td>
                )}

                {visibleColumns.dealer && (
                  <td className="border border-gray-300 p-2 text-right">
                    TOTAL
                  </td>
                )}

                {visibleColumns.loadPoint && (
                  <td className="border border-gray-300 p-2 text-center">-</td>
                )}

                {visibleColumns.balance && (
                  <td className="border border-gray-300 p-2 text-center">
                    <div className="font-medium">
                      C: {nf(totals.currentBalance)}
                    </div>

                    <div className="font-medium">
                      L:{" "}
                      {totals.ledgerRunningBalance
                        ? nf(totals.ledgerRunningBalance)
                        : "-"}
                    </div>
                  </td>
                )}

                {visibleColumns.saleTon && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(bagToTon(totals.totalSaleQtyBag))}
                  </td>
                )}

                {visibleColumns.saleBag && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.totalSaleQtyBag)}
                  </td>
                )}

                {visibleColumns.commission && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totalCommission)}
                  </td>
                )}

                {visibleColumns.mt && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.monthlyTargetQuantity)}
                  </td>
                )}

                {visibleColumns.yt && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.yearlyTargetQuantity)}
                  </td>
                )}

                {visibleColumns.remaining && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(
                      bagToTon(totals.totalSaleQtyBag) -
                        Number(totals.yearlyTargetQuantity || 0),
                    )}
                  </td>
                )}

                {visibleColumns.saleAmount && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.totalSaleAmount)}
                  </td>
                )}

                {visibleColumns.prTotal && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.companyWiseReceivedTotal)}
                  </td>
                )}

                {visibleColumns.dueLimit && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.dueLimitTotal)}
                  </td>
                )}

                {visibleColumns.dueAmount && (
                  <td className="border border-gray-300 p-2 text-right">
                    {nf(totals.dueAmount)}
                  </td>
                )}

                {visibleColumns.icPc && (
                  <td className="border border-gray-300 p-1 text-center">
                    <div>IC: {nf(totals.incentiveCashBack)}</div>
                    <div>PC: {nf(totals.productCount)}</div>
                  </td>
                )}
                {visibleColumns.saleDetails && (
                  <td className="border border-gray-300 p-1 text-center">-</td>
                )}
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="print-black">No data available.</p>
        )}

        <div className="print-black mt-6 grid grid-cols-3 gap-6">
          <div>
            <Signature name="Prepared By" />
          </div>

          <div>
            <Signature name="Authorized By" />
          </div>

          <div>
            <Signature name="Approved By" />
          </div>
        </div>
      </div>
    </div>
  );
}
