import React, { useEffect, useState } from "react";
import dayjs from "dayjs";
import clsx from "clsx";
import PrintHeader from "@/pages/distributions/newPrintForSimple/PrintHeader.jsx";

const Status = [
  { value: "delivered", label: "DLD" },
  { value: "Approved", label: "APD" },
  { value: "declined", label: "DND" },
  { value: "pending", label: "PND" },
];

export default function PrintDeliveryBody({
  rows,
  view,
  landscape,
  printLevel,
}) {
  const [road, setRoad] = useState([]);
  const [invoiceDate, setInvoiceDate] = useState([]);
  const [deliveryDate, setDeliveryDate] = useState([]);
  const [totalChgQty, setTotalChgQty] = useState({
    totalChgQty: 0,
    totalCountData: 0,
    changedItems: [],
  });
  const [productSummary, setProductSummary] = useState([]);
  // ✅ Product-wise Total Sale Summary
  const productMap = new Map();

  const processItems = (items) => {
    items.forEach((it) => {
      const name =
        it?.product?.shortName || it?.product?.productName || "Unknown";
      const qty = parseFloat(it?.sQty || 0);
      const box = it.product?.sizeOrWeight
        ? Math.ceil(qty / parseFloat(it.product?.sizeOrWeight))
        : 0;

      if (productMap.has(name)) {
        const old = productMap.get(name);
        productMap.set(name, {
          qty: old.qty + qty,
          box: old.box + box,
        });
      } else {
        productMap.set(name, { qty, box });
      }
    });
  };
  useEffect(() => {
    if (!rows) return;

    // ----------------------------
    // ✅ UNIQUE ROAD + DATE LOGIC
    // ----------------------------
    const uniqueRoads = [
      ...new Set(
        Array.isArray(rows)
          ? rows.map((row) =>
              typeof row?.road === "object" ? row.road?.name : row?.road,
            )
          : [rows.road?.name || rows.road],
      ),
    ];

    const uniqueInvoiceDates = [
      ...new Set(
        Array.isArray(rows)
          ? rows.map((row) => row?.invoiceDate)
          : [rows.invoiceDate],
      ),
    ];

    const uniqueDeliveryDates = [
      ...new Set(
        Array.isArray(rows)
          ? rows.map((row) => row?.deliveryDate)
          : [rows.deliveryDate],
      ),
    ];

    // -----------------------------------------------------
    // ✅ CHANGED NAME ITEMS (Your Existing CNG Qty Logic)
    // -----------------------------------------------------
    let totalQty = 0;
    let totalCount = 0;
    const changedMap = new Map();

    const collectDetails = (details) => {
      details.forEach((d) => {
        if (d?.invoiceName !== d?.product?.productName) {
          let rawFrom = d?.product?.productName || "Unknown";
          let rawTo = d?.invoiceName || "Unknown";

          // normalize keys (case insensitive)
          let keyFrom = rawFrom.trim().toLowerCase();
          let keyTo = rawTo.trim().toLowerCase();
          let key = `${keyFrom} → ${keyTo}`;

          const qty = parseFloat(d?.sQty || 0);

          totalQty += qty;
          totalCount++;

          if (changedMap.has(key)) {
            let old = changedMap.get(key);
            changedMap.set(key, {
              qty: old.qty + qty,
              display: old.display,
            });
          } else {
            changedMap.set(key, {
              qty,
              display: `${rawFrom} → ${rawTo}`, // original casing
            });
          }
        }
      });
    };

    setTotalChgQty({
      totalChgQty: totalQty,
      totalCountData: totalCount,
      changedItems: Array.from(changedMap, ([key, d]) => ({
        name: d.display,
        qty: d.qty,
      })),
    });

    if (Array.isArray(rows)) {
      rows.forEach((r) => {
        collectDetails(r?.mainDelivery?.delivery_details || []);
        r?.subDeliveries?.forEach((sub) => {
          collectDetails(sub?.delivery_details || []);
        });
      });
    } else if (typeof rows === "object") {
      collectDetails(
        rows.mainDelivery?.delivery_details || rows.delivery_details || [],
      );
    }

    // ✅ Save changed summary
    setRoad(uniqueRoads);
    setInvoiceDate(uniqueInvoiceDates);
    setDeliveryDate(uniqueDeliveryDates);
    setTotalChgQty({
      totalChgQty: totalQty,
      totalCountData: totalCount,
      changedItems: Array.from(changedMap, ([key, d]) => ({
        name: d.display,
        qty: d.qty,
      })),
    });

    // ---------------------------------------------
    // ✅ ✅ PRODUCT WISE TOTAL SUMMARY CALCULATION
    // ---------------------------------------------
    const productMap = new Map();

    const processItems = (items) => {
      items.forEach((it) => {
        const displayName =
          it?.product?.shortName || it?.product?.productName || "Unknown";

        const key = displayName.trim().toLowerCase(); // ✅ normalized key

        const qty = parseFloat(it?.sQty || 0);

        const box = it.product?.sizeOrWeight
          ? Math.ceil(qty / parseFloat(it.product?.sizeOrWeight))
          : 0;

        if (productMap.has(key)) {
          const old = productMap.get(key);
          productMap.set(key, {
            displayName: old.displayName, // ✅ keep original name only once
            qty: old.qty + qty,
            box: old.box + box,
          });
        } else {
          productMap.set(key, { displayName, qty, box });
        }
      });
    };

    if (Array.isArray(rows)) {
      rows.forEach((r) => {
        processItems(r?.mainDelivery?.delivery_details || []);
        r?.subDeliveries?.forEach((sub) => {
          processItems(sub?.delivery_details || []);
        });
      });
    } else {
      processItems(rows?.mainDelivery?.delivery_details || []);
    }

    setProductSummary(
      Array.from(productMap, ([name, d]) => ({
        name,
        qty: d.qty,
        box: d.box,
      })),
    );
  }, [rows]);

  return (
    <div
      className={clsx(
        "overflow-x-auto bg-white text-gray-900",
        view === "view"
          ? landscape
            ? "mx-auto max-w-[1122px] px-5 py-10"
            : "mx-auto max-w-5xl px-5 py-10"
          : null,
        view === "print" && "w-full",
      )}
    >
      <div className="">
        <PrintHeader printLevel={printLevel} barcode={false} />
      </div>

      <div className="relative pb-1">
        {/* ✅ Product Total Summary Card */}
        <div className="mb-2 grid grid-cols-3">
          {productSummary.map((p, i) => (
            <div
              key={i}
              className="rounded-lg border bg-gray-100 p-1 shadow-sm"
            >
              <p className="text-sm font-bold text-gray-700">{p.name}</p>
              <p className="text-xs text-gray-600">
                Total Qty: <span className="font-bold">{p.qty}</span>
              </p>
              <p className="text-xs text-gray-600">
                Total Box: <span className="font-bold">{p.box}</span>
              </p>
            </div>
          ))}
          <div className="right-0 top-0 grid w-[360px] grid-cols-1 rounded-lg bg-gray-900 px-1 text-xs text-white shadow-md">
            <p className="mb-2 border-b border-gray-600 pb-1 font-bold">
              CNG Products ({totalChgQty.totalCountData}) | Qty:{" "}
              {totalChgQty.totalChgQty}
            </p>

            <div className="space-y-1">
              {totalChgQty.changedItems.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between rounded bg-gray-700 px-2 py-1 text-[11px]"
                >
                  <span className="font-semibold">{item.name}</span>
                  <span className="font-bold">{item.qty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p>
            Invoice Date:{" "}
            {invoiceDate
              .map((date) => dayjs(date).format("DD-MM-YYYY"))
              .join(", ")}
          </p>
          <p>
            Delivery Date:{" "}
            {deliveryDate
              .map((date) => dayjs(date).format("DD-MM-YYYY"))
              .join(", ")}
          </p>
          <p className="w-[80%]">Road: {road.join(", ")}</p>
        </div>
      </div>

      <table className="w-full table-fixed border-collapse border border-gray-500">
        <thead>
          <tr className="bg-gray-200 text-xs">
            <th className="w-[5%] border border-gray-500 p-1">ID</th>
            <th className="w-[12%] border border-gray-500 p-1">Sector</th>
            <th className="w-[15%] border border-gray-500 p-1">Distribution</th>
            <th className="w-[33%] border border-gray-500 p-1">Products</th>
            <th className="w-[10%] border border-gray-500 p-1">S.Person</th>
            <th className="w-[13%] border border-gray-500 p-1">Address</th>
            <th className="w-[8%] border border-gray-500 p-1">Note</th>
            <th className="w-[4%] border border-gray-500 p-1">Status</th>
          </tr>
        </thead>

        <tbody>
          {road.map((roadName, roadIndex) => {
            const roadRows = rows?.filter(
              (r) =>
                (typeof r?.road === "object" ? r.road?.name : r?.road) ===
                roadName,
            );

            return (
              <React.Fragment key={roadIndex}>
                {/* Road Title Row */}
                <tr className="bg-gray-100">
                  <td
                    colSpan={8}
                    className="border border-gray-500 p-2 text-left text-sm font-bold text-blue-800"
                  >
                    {(() => {
                      const firstRow = roadRows[0]?.mainDelivery;

                      // Driver
                      const driver = firstRow?.driverInfo?.name || null;
                      const outDriver = firstRow?.outDriverInfo?.name || null;
                      const driverPhone = firstRow?.driverInfo?.phone || null;
                      const outDriverPhone =
                        firstRow?.outDriverInfo?.phone || null;

                      // Helper
                      const helper = firstRow?.helperInfo?.name || null;
                      const outHelper = firstRow?.outHelperInfo?.name || null;
                      const helperPhone = firstRow?.helperInfo?.phone || null;
                      const outHelperPhone =
                        firstRow?.outHelperInfo?.phone || null;

                      // Vehicle
                      const vehicle = firstRow?.vehicle?.vehicleNo || null;
                      const outVehicle = firstRow?.outSideVehicleInfo || null;

                      // Driver label
                      let driverLabel = "";
                      if (driver) driverLabel = "D";
                      else if (outDriver) driverLabel = "O.D";

                      // Helper label
                      let helperLabel = "";
                      if (helper) helperLabel = "H";
                      else if (outHelper) helperLabel = "O.H";

                      // Vehicle label
                      let vehicleLabel = "";
                      if (vehicle) vehicleLabel = "V";
                      else if (outVehicle) vehicleLabel = "O.V";

                      return (
                        <div className="flex flex-wrap gap-2">
                          <p>Road: {roadName || "—"}</p>

                          {driverLabel && (
                            <p>
                              {driverLabel}: {driver || outDriver}{" "}
                              {driverPhone || outDriverPhone
                                ? `(${driverPhone || outDriverPhone})`
                                : ""}
                            </p>
                          )}

                          {helperLabel && (
                            <p>
                              {helperLabel}: {helper || outHelper}{" "}
                              {helperPhone || outHelperPhone
                                ? `(${helperPhone || outHelperPhone})`
                                : ""}
                            </p>
                          )}

                          {vehicleLabel && (
                            <p>
                              {vehicleLabel}: {vehicle || outVehicle}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                </tr>

                {/* Rows under this road */}
                {roadRows.map((row, index) => (
                  <tr
                    key={row?.id}
                    className="border-b border-gray-500 text-center text-xs font-semibold"
                  >
                    {/* ID */}
                    <td className="w-[5%] border border-gray-500 p-1 text-center">
                      {index + 1}
                    </td>

                    {/* Sector */}
                    <td className="w-[15%] border border-gray-500 p-1 font-semibold">
                      <div>
                        S ID:{" "}
                        {row?.chicks
                          ? typeof row.chicks === "string"
                            ? row?.chicks
                            : row?.chicks.chicksId
                          : "—"}
                      </div>
                      <div>{row?.sector || "—"}</div>
                      <div>
                        IN D:{" "}
                        {row?.invoiceDate
                          ? dayjs(row.invoiceDate).format("DD-MM-YYYY")
                          : "—"}
                      </div>
                      <div>
                        Dl D:{" "}
                        {row?.deliveryDate
                          ? dayjs(row.deliveryDate).format("DD-MM-YYYY")
                          : "—"}
                      </div>
                    </td>

                    {/* Distribution */}
                    <td className="w-[15%] break-words border border-gray-500 p-1 font-semibold">
                      {row.mainDelivery && (
                        <div
                          className={clsx(
                            row?.subDeliveries.length > 0
                              ? "border-b border-gray-500"
                              : "",
                          )}
                        >
                          (M) {row.mainDelivery.dealer?.tradeName || "—"}{" "}
                          {row.mainDelivery.dealer?.dealerCode || "—"} —{" "}
                          {row.mainDelivery?.recPhone}
                        </div>
                      )}
                      {row.subDeliveries?.map((sub, subIndex) => (
                        <div
                          key={sub.id || subIndex}
                          className={clsx(
                            subIndex < row.subDeliveries.length - 1
                              ? "border-b border-gray-500"
                              : "",
                          )}
                        >
                          (S) {sub?.recName || "—"} — {sub?.recPhone || "—"}
                        </div>
                      ))}
                    </td>

                    {/* Products */}
                    <td className="w-[30%] break-words border border-gray-500 p-1 text-left font-semibold">
                      {row.mainDelivery?.delivery_details?.map((item, i) => {
                        const boxCount =
                          parseFloat(item?.sQty || 0) /
                          parseFloat(item.product?.sizeOrWeight || 1);
                        return (
                          <div key={`main-${i}`} className="mb-1">
                            {Number(item?.sQty || 0) > 0 && (
                              <>
                                <div className="text-sm font-bold">
                                  {item.product?.shortName || "—"}{" "}
                                  {item.batchNo ? `(B: ${item?.batchNo})` : ""}
                                </div>
                                <div className="text-sm font-bold">
                                  {item?.invoiceName !==
                                    item.product?.productName && (
                                    <span className="rounded bg-black-900 px-1 py-0.5 text-white">
                                      {item?.invoiceName}
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-bold">
                                  S: {item.sQty} | Box:{" "}
                                  {boxCount % 1 !== 0
                                    ? Math.floor(boxCount) + 1
                                    : boxCount}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}

                      {/* Total Sale */}
                      {row.mainDelivery?.delivery_details?.length > 1 && (
                        <div
                          className={clsx(
                            "mt-1 text-base font-bold",
                            row?.subDeliveries.length > 0
                              ? "border-b border-gray-500"
                              : "",
                          )}
                        >
                          Total Sale:{" "}
                          {row.mainDelivery.delivery_details.reduce(
                            (sum, item) => sum + parseFloat(item.sQty || 0),
                            0,
                          )}{" "}
                          | Total Box:{" "}
                          {row.mainDelivery.delivery_details.reduce(
                            (sum, item) => {
                              const boxCount =
                                parseFloat(item?.sQty || 0) /
                                parseFloat(item?.product?.sizeOrWeight || 1);
                              return (
                                sum +
                                (boxCount % 1 !== 0
                                  ? Math.floor(boxCount) + 1
                                  : boxCount)
                              );
                            },
                            0,
                          )}
                        </div>
                      )}

                      {row.subDeliveries?.map((sub, subIndex) => (
                        <div
                          key={sub.id}
                          className={
                            subIndex < row?.subDeliveries.length - 1
                              ? "border-b border-gray-500 pb-1"
                              : "pb-1"
                          }
                        >
                          {sub.delivery_details?.map((item, i) => {
                            const boxes = item.product?.sizeOrWeight
                              ? Math.ceil(
                                  parseFloat(item.sQty || 0) /
                                    parseFloat(item.product?.sizeOrWeight),
                                )
                              : 0;

                            return (
                              <div key={`${sub?.id}-${i}`} className="mb-1">
                                <div className="text-sm font-bold">
                                  {item.product?.shortName || "—"}{" "}
                                  {item?.batchNo
                                    ? `(Batch: ${item?.batchNo})`
                                    : ""}
                                </div>
                                <div className="text-sm font-bold">
                                  S: {item?.sQty} | Box: {boxes}
                                </div>
                              </div>
                            );
                          })}

                          {sub.delivery_details?.length > 0 &&
                            (() => {
                              let totalSale = 0;
                              let totalBox = 0;
                              sub.delivery_details.forEach((item) => {
                                const boxes = item.product?.sizeOrWeight
                                  ? Math.ceil(
                                      parseFloat(item?.sQty || 0) /
                                        parseFloat(item.product?.sizeOrWeight),
                                    )
                                  : 0;
                                totalSale += parseFloat(item?.sQty || 0);
                                totalBox += boxes;
                              });
                              return (
                                <div className="mt-1 text-base font-bold">
                                  Total Sale: {totalSale} | Total Box:{" "}
                                  {totalBox}
                                </div>
                              );
                            })()}
                        </div>
                      ))}
                    </td>

                    {/* S.Person */}
                    <td className="w-[10%] border border-gray-500 p-1 font-semibold">
                      <p>{row.mainDelivery?.chicks?.employeeName || "—"}</p>
                      <p>{row.mainDelivery?.chicks?.employeePhone || "—"}</p>
                    </td>

                    {/* Address */}
                    <td className="w-[15%] break-words border border-gray-500 p-1 font-semibold">
                      {row?.mainDelivery && (
                        <div
                          className={clsx(
                            "border-gray-500 text-sm font-semibold",
                            row?.subDeliveries?.length > 0 && "border-b",
                          )}
                        >
                          {row?.mainDelivery?.dAddress || "—"}
                        </div>
                      )}
                      {row?.subDeliveries?.map((sub, subIndex) => (
                        <div
                          key={sub?.id || subIndex}
                          className={
                            subIndex < row?.subDeliveries.length - 1
                              ? "border-b border-gray-500 text-sm"
                              : "text-[9px]"
                          }
                        >
                          {sub?.dAddress || "—"}
                        </div>
                      ))}
                    </td>

                    {/* Note */}
                    <td className="w-[7%] break-words border border-gray-500 p-1 font-semibold">
                      {row?.note || "—"}
                    </td>

                    {/* Status */}
                    <td className="w-[3%] border border-gray-500 p-1 font-semibold">
                      {Status.find(
                        (s) =>
                          s?.value.toLowerCase() ===
                          (row?.status || "").toLowerCase(),
                      )?.label || "—"}
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
