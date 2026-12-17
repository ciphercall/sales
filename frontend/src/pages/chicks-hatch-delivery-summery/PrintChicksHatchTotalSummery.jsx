import React, { useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";
import ChicksDeliveryService from "@/services/ChicksDeliveryService";
import { sectorLabel } from "@/services/SectorService";

const deliverySvc = new ChicksDeliveryService();
const ALL = "__ALL__";

/* Helper */
const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

//-----------------------------------------////------------------------------------------------

const mapApiToRows = (groups = []) => {
  const out = [];
  groups.forEach((g) => {
    (g?.deliveries || [])
      .filter((d) => String(d?.status || "").toLowerCase() !== "declined")
      .forEach((d) => {
        const dealer = d?.dealer || d?.mainDelivery?.dealer || {};
        const sector = d?.sector || d?.mainDelivery?.sector || {};
        const road = d?.road || d?.mainDelivery?.road || {};
        const chick = d?.chicks || d?.mainDelivery?.chicks || {};

        const isSub =
          String(d?.receiverType || d?.role || "").toLowerCase() === "sub";

        const dealerName = isSub
          ? d?.recName || dealer?.tradeNameBn || dealer?.tradeName || "—"
          : dealer?.tradeNameBn || dealer?.tradeName || "—";

        const dealerPhone = isSub
          ? d?.recPhone || dealer?.phone || ""
          : dealer?.phone || d?.recPhone || "";

        const ddsRaw = Array.isArray(d?.delivery_details)
          ? d.delivery_details
          : [];
        const dds = ddsRaw.filter((dd) => toNum(dd?.sQty) > 0);

        const saleQty = dds.reduce((a, b) => a + toNum(b?.sQty), 0);
        const dTotal = dds.reduce((a, b) => a + toNum(b?.dQty), 0);

        const totalsByProd = new Map();

        const chicksDetails = dds.map((dd, idx) => {
          const p = dd?.product || {};

          const invoiceName = String(dd?.invoiceName || "").trim();
          const prodName = String(p?.productName || "").trim();

          const name = invoiceName || prodName || "—";
          const batch = dd?.batchNo || p?.batchNo || "";
          const pcs = Number(dd?.sQty || 0);
          const size = Number(p?.sizeOrWeight || 0);
          const boxes = size > 0 ? pcs / size : 0;

          const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
          acc.pcs += pcs;
          acc.boxes += boxes;
          totalsByProd.set(name, acc);

          const boxesStr =
            size > 0
              ? `${Number.isInteger(boxes) ? boxes : boxes.toFixed(2)}box`
              : "";
          const batchStr = batch ? ` [${batch}]` : "";

          const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();
          const showStar =
            invoiceName && prodName && norm(invoiceName) !== norm(prodName);

          return (
            <span key={idx}>
              {showStar && (
                <b title="Invoice name differs from product name">★ </b>
              )}
              {`${name}${batchStr} — ${pcs.toLocaleString("en-US")}pcs${
                boxesStr ? ` (${boxesStr})` : ""
              }`}
            </span>
          );
        });

        const chicksTotals = Array.from(totalsByProd.entries()).map(
          ([prodName, v]) => {
            const boxStr = Number.isInteger(v.boxes)
              ? v.boxes
              : v.boxes.toFixed(2);
            return `${prodName} — ${v.pcs.toLocaleString("en-US")}pcs (${boxStr}box)`;
          },
        );

        const driverName =
          d?.driverInfo?.name ||
          d?.driver?.name ||
          d?.mainDelivery?.driverInfo?.name ||
          d?.mainDelivery?.driver?.name ||
          "";

        const driverPhone =
          d?.driverInfo?.phone ||
          d?.driver?.phone ||
          d?.mainDelivery?.driverInfo?.phone ||
          d?.mainDelivery?.driver?.phone ||
          d?.outDriverInfo?.phone ||
          "";

        const helperName =
          d?.helperInfo?.name || d?.mainDelivery?.helperInfo?.name || "";
        const helperPhone =
          d?.helperInfo?.phone || d?.mainDelivery?.helperInfo?.phone || "";

        const vehicleNo =
          d?.vehicle?.vehicleNo ||
          d?.mainDelivery?.vehicle?.vehicleNo ||
          (d?.outSideVehicleInfo && typeof d.outSideVehicleInfo === "object"
            ? d.outSideVehicleInfo.vehicleNo
            : "") ||
          "";

        const role =
          String(d?.receiverType || d?.role || "").toLowerCase() === "main"
            ? "m"
            : "s";

        out.push({
          saleId: g?.saleId,
          invoiceDate: d?.invoiceDate || g?.lastInvoiceDate,
          sectorId: sector?.id,
          sectorName: sectorLabel(sector, "—"),
          routeId: road?.id,
          routeName: road?.name || "—",
          dealerName,
          dealerPhone,
          dAddress: d?.dAddress || d?.mainDelivery?.dAddress || "—",
          chicksDetails,
          chicksTotals,
          saleQty,
          dQty: dTotal,
          salesPerson: chick?.employeeName || "",
          salesPhone: chick?.employeePhone || "",
          driverName,
          driverPhone,
          helperName,
          helperPhone,
          vehicleNo,
          role,
          dOrderId: d?.dOrderId ?? null,
        });
      });
  });
  return out;
};
//-----------------------------------------////---------------------------------------------------

// === replace this function ===
// const mapApiToRows = (groups = []) => {
//   const out = [];
//   groups.forEach((g) => {
//     (g?.deliveries || []).forEach((d) => {
//       const dealer = d?.dealer || d?.mainDelivery?.dealer || {};
//       const sector = d?.sector || d?.mainDelivery?.sector || {};
//       const road = d?.road || d?.mainDelivery?.road || {};
//       const chick = d?.chicks || d?.mainDelivery?.chicks || {};

//       const isSub =
//         String(d?.receiverType || d?.role || "").toLowerCase() === "sub";

//       const dealerName = isSub
//         ? d?.recName || dealer?.tradeNameBn || dealer?.tradeName || "—"
//         : dealer?.tradeNameBn || dealer?.tradeName || "—";

//       const dealerPhone = isSub
//         ? d?.recPhone || dealer?.phone || ""
//         : dealer?.phone || d?.recPhone || "";

//       const ddsRaw = Array.isArray(d?.delivery_details)
//         ? d.delivery_details
//         : [];
//       const dds = ddsRaw.filter((dd) => toNum(dd?.sQty) > 0);

//       const saleQty = dds.reduce((a, b) => a + toNum(b?.sQty), 0);
//       const dTotal = dds.reduce((a, b) => a + toNum(b?.dQty), 0);

//       const totalsByProd = new Map();

//       // const chicksDetails = dds.map((dd) => {
//       //   const p = dd?.product || {};
//       //   const name = p?.shortName || p?.productName || dd?.invoiceName || "—";
//       //   const batch = dd?.batchNo || p?.batchNo || "";
//       //   const pcs = toNum(dd?.sQty);
//       //   const size = toNum(p?.sizeOrWeight);
//       //   const boxes = size > 0 ? pcs / size : 0;

//       //   const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
//       //   acc.pcs += pcs;
//       //   acc.boxes += boxes;
//       //   totalsByProd.set(name, acc);

//       //   const batchStr = batch ? ` [${batch}]` : "";
//       //   const boxStr =
//       //     size > 0
//       //       ? `${Number.isInteger(boxes) ? boxes : boxes.toFixed(2)}box`
//       //       : "";
//       //   return `${name}${batchStr} — ${pcs.toLocaleString("en-US")}pcs${
//       //     boxStr ? ` (${boxStr})` : ""
//       //   }`;
//       // });
//       const chicksDetails = dds.map((dd, idx) => {
//         const p = dd?.product || {};

//         const invoiceName = String(dd?.invoiceName || "").trim();
//         const prodName = String(p?.productName || "").trim();

//         // label to show
//         const name = invoiceName || prodName || "—";
//         const batch = dd?.batchNo || p?.batchNo || "";
//         const pcs = Number(dd?.sQty || 0);
//         const size = Number(p?.sizeOrWeight || 0);
//         const boxes = size > 0 ? pcs / size : 0;

//         // aggregate for totals (use display name as key)
//         const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
//         acc.pcs += pcs;
//         acc.boxes += boxes;
//         totalsByProd.set(name, acc);

//         const boxesStr =
//           size > 0
//             ? `${Number.isInteger(boxes) ? boxes : boxes.toFixed(2)}box`
//             : "";
//         const batchStr = batch ? ` [${batch}]` : "";

//         // normalize for comparison (ignore case & extra spaces)
//         const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();
//         const showStar =
//           invoiceName && prodName && norm(invoiceName) !== norm(prodName);

//         // use a stable key (idx is fine here because table row has its own stable key)
//         return (
//           <span key={idx}>
//             {showStar && (
//               <b title="Invoice name differs from product name">★ </b>
//             )}
//             {`${name}${batchStr} — ${pcs.toLocaleString("en-US")}pcs${
//               boxesStr ? ` (${boxesStr})` : ""
//             }`}
//           </span>
//         );
//       });

//       const chicksTotals = Array.from(totalsByProd.entries()).map(
//         ([prodName, v]) => {
//           const boxStr = Number.isInteger(v.boxes)
//             ? v.boxes
//             : v.boxes.toFixed(2);
//           return `${prodName} — ${v.pcs.toLocaleString("en-US")}pcs (${boxStr}box)`;
//         },
//       );

//       const driverName =
//         d?.driverInfo?.name ||
//         d?.driver?.name ||
//         d?.mainDelivery?.driverInfo?.name ||
//         d?.mainDelivery?.driver?.name ||
//         "";

//       const driverPhone =
//         d?.driverInfo?.phone ||
//         d?.driver?.phone ||
//         d?.mainDelivery?.driverInfo?.phone ||
//         d?.mainDelivery?.driver?.phone ||
//         d?.outDriverInfo?.phone ||
//         "";

//       const helperName =
//         d?.helperInfo?.name || d?.mainDelivery?.helperInfo?.name || "";
//       const helperPhone =
//         d?.helperInfo?.phone || d?.mainDelivery?.helperInfo?.phone || "";
//       const vehicleNo =
//         d?.vehicle?.vehicleNo ||
//         d?.mainDelivery?.vehicle?.vehicleNo ||
//         (d?.outSideVehicleInfo && typeof d.outSideVehicleInfo === "object"
//           ? d.outSideVehicleInfo.vehicleNo
//           : "") ||
//         "";
//       const role =
//         String(d?.receiverType || d?.role || "").toLowerCase() === "main"
//           ? "m"
//           : "s";

//       out.push({
//         saleId: g?.saleId,
//         invoiceDate: d?.invoiceDate || g?.lastInvoiceDate,
//         sectorId: sector?.id,
//         sectorName: sectorLabel(sector, "—"),
//         routeId: road?.id,
//         routeName: road?.name || "—",
//         dealerName,
//         dealerPhone,
//         dAddress: d?.dAddress || d?.mainDelivery?.dAddress || "—",
//         chicksDetails,
//         chicksTotals,
//         saleQty,
//         dQty: dTotal,
//         salesPerson: chick?.employeeName || "",
//         salesPhone: chick?.employeePhone || "",
//         driverName,
//         driverPhone,
//         helperName,
//         helperPhone,
//         vehicleNo,

//         role,
//         dOrderId: d?.dOrderId ?? null,
//       });
//     });
//   });
//   return out;
// };

// === replace this function ===

const COLS = {
  sn: "3%",
  dealer: "20%",
  address: "22%",
  chicks: "26%",
  sale: "8%",
  dlv: "6%",
  salesPerson: "16%",
};

export default function PrintChicksHatchTotalSummery() {
  const { state } = useLocation();
  const filters = state?.filters;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  /* fetch all */
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!filters) {
        setLoading(false);
        return;
      }

      try {
        const sectorParam =
          !filters.sectorId || filters.sectorId === ALL
            ? ALL
            : Number(filters.sectorId);

        const routeParam =
          !filters.routeIds?.length || filters.routeIds.includes(ALL)
            ? "__ALL__"
            : filters.routeIds.map((v) => Number(v));

        const LIMIT = 1000;
        let page = 1;
        let allRows = [];

        while (true) {
          const { mergedData, meta } = await deliverySvc.getAll({
            sectorId: sectorParam,
            routeId: routeParam,
            startDate: filters.startDate,
            endDate: filters.endDate,
            limit: LIMIT,
            page,
          });

          const chunk = mapApiToRows(mergedData || []);
          allRows = allRows.concat(chunk);

          const total = Number(meta?.total ?? 0);
          const perPage = Number(meta?.per_page ?? meta?.perPage ?? LIMIT);
          const last = Number(
            meta?.last_page ?? (perPage ? Math.ceil(total / perPage) : page),
          );
          const noMore = (mergedData?.length ?? 0) < LIMIT || page >= last;
          if (noMore) break;
          page += 1;
        }

        if (alive) setRows(allRows);
      } catch (e) {
        console.error("Print fetch failed", e);
        if (alive) setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [filters]);

  /* group Sector -> Route */
  const grouped = useMemo(() => {
    const bySector = new Map();
    rows.forEach((r) => {
      const sKey = `${r.sectorId || "NA"}::${r.sectorName || "—"}`;
      if (!bySector.has(sKey)) bySector.set(sKey, new Map());
      const byRoute = bySector.get(sKey);
      const rtKey = `${r.routeId || "NA"}::${r.routeName || "—"}`;
      if (!byRoute.has(rtKey)) byRoute.set(rtKey, []);
      byRoute.get(rtKey).push(r);
    });
    return bySector;
  }, [rows]);

  // === Invoice date shown ONCE (top) ===
  const dateRange = useMemo(() => {
    const ds = [
      ...new Set(rows.map((r) => r.invoiceDate).filter(Boolean)),
    ].sort();
    if (ds.length === 0) return "";
    if (ds.length === 1) return `Invoice Date: ${ds[0]}`;
    return `Invoice Dates: ${ds[0]} – ${ds[ds.length - 1]}`;
  }, [rows]);

  if (!filters) {
    return (
      <div className="p-6 text-center text-red-500">
        ❌ Nothing to print <br />
        Go back and click <b>Print</b> from the report page.
      </div>
    );
  }

  return (
    <div className="print-black chicks-hatch-summary-print text-slate-900 dark:text-slate-100">
      <style>{`
      @media print {
        body{color:black!important;background:white!important}
        .print-black{color:black!important}
        table,th,td{color:black!important;border-color:black!important}
        .chicks-hatch-summary-print h3,
        .chicks-hatch-summary-print h4{color:#000!important}
        .chicks-hatch-summary-print thead,
        .chicks-hatch-summary-print thead tr,
        .chicks-hatch-summary-print thead th,
        .chicks-hatch-summary-print .report-total,
        .chicks-hatch-summary-print .report-total td{
          background:#fff!important;
          color:#000!important;
        }
      }
    `}</style>

      <LetterHead />

      <div className="mb-4 flex gap-3 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-700 text-white hover:bg-success-800 dark:bg-success-600 dark:text-white dark:hover:bg-success-700"
        />
        <Link to="/chicks-hatch-summery-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-500 dark:text-white dark:hover:bg-primary-600"
          />
        </Link>
      </div>

      <h3 className="text-center text-xl font-bold text-slate-900 dark:text-slate-100">
        বাচ্চা ডেলিভারি রিপোর্ট
      </h3>
      {dateRange && (
        <div className="mb-2 text-center font-semibold">{dateRange}</div>
      )}

      {loading ? (
        <div className="p-6 text-center">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="p-6 text-center">No data found.</div>
      ) : (
        Array.from(grouped.entries()).map(([sKey, byRoute], sIdx) => {
          const [, sName] = sKey.split("::");
          const sectorSale = Array.from(byRoute.values())
            .flat()
            .reduce((a, b) => a + toNum(b.saleQty), 0);
          const sectorDelv = Array.from(byRoute.values())
            .flat()
            .reduce((a, b) => a + toNum(b.dQty), 0);

          return (
            <div key={sKey} className={sIdx > 0 ? "page-break" : ""}>
              {/* sector header + totals (NO GAP below) */}
              <div className="mb-0 flex justify-between border p-2 font-semibold">
                <span>{sName}</span>
                <span>
                  সর্বমোট বিক্রয়: {sectorSale} — সর্বমোট ডেলিভারি: {sectorDelv}
                </span>
              </div>

              {Array.from(byRoute.entries())
                .sort(([aKey], [bKey]) => {
                  const aRouteId = Number(aKey.split("::")[0]);
                  const bRouteId = Number(bKey.split("::")[0]);

                  if (Number.isFinite(aRouteId) && Number.isFinite(bRouteId)) {
                    return aRouteId - bRouteId;
                  }

                  return aKey.localeCompare(bKey);
                })
                .map(([rKey, list]) => {
                  const [, rName] = rKey.split("::");
                  const rSale = list.reduce((a, b) => a + toNum(b.saleQty), 0);
                  const rDelv = list.reduce((a, b) => a + toNum(b.dQty), 0);
                  const {
                    driverName,
                    driverPhone,
                    helperName,
                    helperPhone,
                    vehicleNo,
                  } = list[0] || {};

                  return (
                    // BIGGER GAP between route cards (mb-10)
                    <div key={rKey} className="no-break mb-10">
                      <div className="mb-3 text-center font-semibold">
                        রোড: {rName}
                        {driverName && (
                          <>
                            {" "}
                            — ড্রাইভার: {driverName}
                            {driverPhone ? ` (${driverPhone})` : ""}
                          </>
                        )}
                        {helperName && (
                          <>
                            {" "}
                            — হেল্পার: {helperName}
                            {helperPhone ? ` (${helperPhone})` : ""}
                          </>
                        )}
                        {vehicleNo && (
                          <>
                            {" "}
                            — গাড়ি: {vehicleNo}
                            {vehicleNo ? ` ` : ""}
                          </>
                        )}
                      </div>

                      <table className="w-full border-collapse border text-sm">
                        <colgroup>
                          <col style={{ width: COLS.sn }} />
                          <col style={{ width: COLS.dealer }} />
                          <col style={{ width: COLS.address }} />
                          <col style={{ width: COLS.chicks }} />
                          <col style={{ width: COLS.sale }} />
                          <col style={{ width: COLS.dlv }} />
                          <col style={{ width: COLS.salesPerson }} />
                        </colgroup>
                        <thead className="bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100">
                          <tr className="text-center font-bold">
                            <th className="border p-2">অ.নং</th>
                            <th className="border p-2">ডিলার</th>
                            <th className="border">ডেলিভারি ঠিকানা</th>
                            <th className="border">বাচ্চার বিবরণ</th>
                            <th className="border p-2">বিক্রয়</th>
                            <th className="border p-2">ডেলিভারি</th>
                            <th className="border p-2">বিক্রয়কর্মী</th>
                          </tr>
                        </thead>
                        <tbody className="text-center font-semibold">
                          {list
                            ?.slice() // create a shallow copy (to avoid mutating state)
                            .sort(
                              (a, b) => (a.dOrderId ?? 0) - (b.dOrderId ?? 0),
                            )
                            .map((row, idx) => (
                              <tr
                                key={idx}
                                className="text-slate-900 dark:text-slate-100"
                              >
                                <td className="border p-2">
                                  {row.dOrderId ?? idx + 1}
                                </td>
                                {/* <td className="border p-2">{row.dealerName}</td> */}
                                <td className="border p-2">
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "flex-start",
                                      justifyContent: "space-between",
                                      gap: 8,
                                    }}
                                  >
                                    <div>
                                      <div>{row.dealerName}</div>
                                      {row.dealerPhone ? (
                                        <div
                                          style={{
                                            fontSize: 11,
                                            opacity: 0.85,
                                          }}
                                        >
                                          {row.dealerPhone}
                                        </div>
                                      ) : null}
                                    </div>
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        minWidth: 20,
                                        height: 18,
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderRadius: 4,
                                        fontSize: 11,
                                        fontWeight: 700,
                                        padding: "0 2px",
                                        border: "1px solid #999",
                                      }}
                                      title={
                                        row.role === "m"
                                          ? "Main Delivery"
                                          : "Sub Delivery"
                                      }
                                    >
                                      {row.role}
                                    </span>
                                  </div>
                                </td>
                                <td className="border">{row.dAddress}</td>
                                <td className="border text-left">
                                  {Array.isArray(row.chicksDetails)
                                    ? row.chicksDetails.map((line, i) => (
                                        <div key={i}>{line}</div>
                                      ))
                                    : row.chicksDetails}

                                  {Array.isArray(row.chicksTotals) &&
                                    row.chicksTotals.length > 0 && (
                                      <div
                                        style={{
                                          marginTop: 6,
                                          paddingTop: 4,
                                          borderTop: "2px solid #999",
                                        }}
                                      >
                                        <div
                                          style={{
                                            textAlign: "center",
                                            fontSize: 11,
                                            fontWeight: 700,
                                            marginBottom: 4,
                                          }}
                                        >
                                          — Total —
                                        </div>
                                        {row.chicksTotals.map((t, i) => (
                                          <div
                                            key={i}
                                            style={{
                                              textAlign: "center",
                                              fontSize: 12,
                                            }}
                                          >
                                            {t}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                </td>

                                <td className="border p-2">{row.saleQty}</td>
                                <td className="border p-2">{row.dQty}</td>
                                {/* <td className="border p-2">{row.salesPerson}</td> */}
                                <td className="border">
                                  {row.salesPerson}
                                  {row.salesPhone ? ` — ${row.salesPhone}` : ""}
                                </td>
                              </tr>
                            ))}
                          <tr className="report-total bg-slate-100 font-bold text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                            <td colSpan={4} className="border p-2 text-right">
                              সর্বমোট
                            </td>
                            <td className="border p-2">{rSale}</td>
                            <td className="border p-2">{rDelv}</td>
                            <td className="border p-2"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })}
            </div>
          );
        })
      )}
    </div>
  );
}
