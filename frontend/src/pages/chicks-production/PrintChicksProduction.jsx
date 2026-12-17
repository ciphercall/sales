import { useState, useEffect, useMemo } from "react";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import ChicksProductionService from "@/services/ChicksProductionService";
import dayjs from "dayjs";

const columns = [
  "ID",
  "productionId",
  "Hatchery",
  "Setting",
  "Flock",
  "Breed & Color",
  "EggSource",
  "Details",
  "TotalEggSetting",
  "Note",
  "Status",
];

const PrintChicksProduction = () => {
  const [farmchicksproductions, setFarmChicksProductions] = useState([]);
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      let filterChicksProduction,
        filterHatchery,
        filterChildCategory,
        filterProduct,
        filterSetting,
        filterFlock,
        filterStatus,
        start,
        end,
        page = 1,
        limit = 1000;

      if (sp) {
        filterChicksProduction = sp.get("filterChicksProduction");
        filterHatchery = sp.get("filterHatchery");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterSetting = sp.get("filterSetting");
        filterFlock = sp.get("filterFlock");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const data = await new ChicksProductionService().getAll(
        filterChicksProduction,
        filterHatchery,
        filterChildCategory,
        filterProduct,
        filterSetting,
        filterFlock,
        filterStatus,
        start,
        end,
        page,
        limit,
      );

      setFarmChicksProductions(data.mergedData || []);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(searchParams);
  }, []);

  const totalESetting = farmchicksproductions.reduce(
    (sum, item) => sum + (parseFloat(item.totalEggSetting) || 0),
    0,
  );

  const totalApproxQty = farmchicksproductions.reduce((sum, item) => {
    const detailsSum = (item.details || []).reduce(
      (subSum, d) => subSum + (parseFloat(d.approxQty) || 0),
      0,
    );
    return sum + detailsSum;
  }, 0);

  const totalFinalQty = farmchicksproductions.reduce((sum, item) => {
    const detailsSum = (item.details || []).reduce(
      (subSum, d) => subSum + (parseFloat(d.finalQty) || 0),
      0,
    );
    return sum + detailsSum;
  }, 0);

  // ---- NEW: Summary (grouped by hatchery, with item lines & totals) ----
  const summaryByHatchery = useMemo(() => {
    const byH = new Map();

    for (const row of farmchicksproductions) {
      const hName = row?.hatchery?.name || "N/A";
      if (!byH.has(hName)) {
        byH.set(hName, { items: new Map(), totalA: 0, totalF: 0 });
      }
      const bucket = byH.get(hName);

      (row.details || []).forEach((d) => {
        const pName = d?.product?.shortName || "N/A";
        const a = Number(d?.approxQty || 0);
        const f = Number(d?.finalQty || 0);

        bucket.totalA += a;
        bucket.totalF += f;

        const prev = bucket.items.get(pName) || { approx: 0, final: 0 };
        prev.approx += a;
        prev.final += f;
        bucket.items.set(pName, prev);
      });
    }

    // convert to array for render
    return Array.from(byH.entries()).map(
      ([name, { items, totalA, totalF }]) => ({
        name,
        items: Array.from(items.entries()).map(([p, v]) => ({
          product: p,
          approx: v.approx,
          final: v.final,
        })),
        totalA,
        totalF,
      }),
    );
  }, [farmchicksproductions]);

  const print = () => window.print();

  return (
    <div>
      {/* Print + page width fixes */}
      <style>
        {`
      .print-wrap { margin: 0; padding: 0; }

      @media print {
        html, body { margin: 0 !important; padding: 0 !important; }
        table { width: 100% !important; }

        /* header  */
        thead { display: table-header-group !important; }

        /* footer  */
        tfoot { display: table-row-group !important; }

        /* details  */
        thead th:nth-child(9), tbody td:nth-child(9) { width: 520px !important; }
      }
    `}
      </style>

      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-productions">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h5 className="print-black text-center">Farm Chicks Production</h5>

      {/* ---- NEW: Summary strip just under the title ---- */}
      {summaryByHatchery.length > 0 && (
        <div className="mt-3 space-y-3">
          {summaryByHatchery.map((h) => (
            <div
              key={h.name}
              className="relative rounded-md border border-emerald-500 p-3 text-sm"
            >
              <div className="mb-1 font-semibold">{h.name}</div>

              <div className="flex flex-wrap gap-x-6 gap-y-1">
                {h.items.map((it, i) => (
                  <div key={i} className="whitespace-nowrap">
                    <span className="font-medium">{it.product}</span>
                    {" - "}
                    <span>
                      Approx: {it.approx.toFixed(2)} | Final:{" "}
                      {it.final.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="absolute right-2 top-2 rounded-full border border-emerald-500 px-2 py-0.5 text-xs font-semibold">
                Total Approx: {h.totalA.toFixed(2)} | Final:{" "}
                {h.totalF.toFixed(2)}
              </div>
            </div>
          ))}

          {/* overall pill like on dashboard */}
          <div className="text-right">
            <span className="inline-block rounded-full border border-emerald-500 px-2 py-0.5 text-xs font-semibold">
              Total Approx: {totalApproxQty.toFixed(2)} | Total Final:{" "}
              {totalFinalQty.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* FULL width table; colgroup locks column sizes */}
      <div className="print-wrap">
        <table className="mt-4 w-full table-auto border-collapse border border-slate-600 dark:border-slate-700">
          <colgroup>
            <col style={{ width: 55 }} /> {/* ID */}
            <col style={{ width: 120 }} /> {/* productionId */}
            <col style={{ width: 170 }} /> {/* Hatchery */}
            <col style={{ width: 158 }} /> {/* Setting */}
            <col style={{ width: 88 }} /> {/* Flock */}
            <col style={{ width: 122 }} /> {/* Breed & Color */}
            <col style={{ width: 90 }} /> {/* EggSource */}
            <col style={{ width: 592 }} /> {/* Details (wider) */}
            <col style={{ width: 130 }} /> {/* TotalEggSetting */}
            <col style={{ width: 110 }} /> {/* Note */}
            <col style={{ width: 100 }} /> {/* Status */}
          </colgroup>

          <thead>
            <tr>
              {columns.map((column, i) => (
                <Th key={i}>{column}</Th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-white">
            {farmchicksproductions.map((fcp, i) => (
              <tr key={i}>
                <Td>{fcp.id}</Td>
                <Td>{fcp.productionId}</Td>
                <Td>
                  {fcp?.hatchery?.name || "N/A"}
                  <br />
                  <strong>H Date:</strong>{" "}
                  {fcp.hatchDate
                    ? dayjs(fcp.hatchDate).format("DD-MM-YYYY")
                    : "N/A"}
                </Td>
                <Td>
                  {fcp.settingId || "N/A"}
                  <br />
                  <strong>S Date:</strong>{" "}
                  {fcp.settingDate
                    ? dayjs(fcp.settingDate).format("DD-MM-YYYY")
                    : "N/A"}
                </Td>
                <Td>{fcp.flock?.flockName}</Td>

                <Td>
                  {fcp.breed?.breedName} <br />
                  {fcp.color}
                </Td>

                <Td>{fcp.eggSource}</Td>

                {/* Details column */}
                <Td
                  className="border border-slate-700 align-top text-sm"
                  style={{ padding: 0 }}
                >
                  {Array.isArray(fcp.details) && fcp.details.length ? (
                    fcp.details.map((d, idx) => (
                      <div
                        key={idx}
                        className={
                          idx !== fcp.details.length - 1
                            ? "border-b border-slate-400"
                            : ""
                        }
                        style={{ margin: 0, padding: "2px 0" }}
                      >
                        <div
                          className="text-sm"
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "baseline",
                            gap: "6px",
                            margin: 0,
                            padding: 0,
                            whiteSpace: "normal",
                            wordBreak: "break-word",
                          }}
                        >
                          <span className="font-normal">{idx + 1}.</span>
                          <span className="font-normal">
                            {d.product?.shortName || "N/A"}
                          </span>
                          <span className="font-normal">
                            B:{d.batchNo || "-"}
                          </span>
                          <span className="font-normal">
                            A:{Number(d.approxQty || 0).toFixed(2)}
                          </span>
                          <span className="font-normal">
                            F:{Number(d.finalQty || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-sm font-normal">-</span>
                  )}
                </Td>

                <Td>{Number(fcp.totalEggSetting || 0).toFixed(2)}</Td>
                <Td>{fcp.note}</Td>
                <Td>{fcp.status}</Td>
              </tr>
            ))}
          </tbody>

          <tfoot className="font-semibold">
            <tr>
              <td colSpan={7} className="pr-2 text-right">
                Total
              </td>
              <Td>{`A: ${Number(totalApproxQty).toFixed(2)}  |  F: ${Number(totalFinalQty).toFixed(2)}`}</Td>
              <Td>{Number(totalESetting).toFixed(2)}</Td>
              <Td></Td>
              <Td></Td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Signature Section */}
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintChicksProduction;
