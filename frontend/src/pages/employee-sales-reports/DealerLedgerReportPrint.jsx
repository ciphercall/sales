// ---------------------------------------------------------------------------

// Print layout for the dealer ledger report.

// Every employee/dealer is rendered fully expanded (no toggles — print can't

// be interactive), with page-break hints so employees don't split mid-table.

// ---------------------------------------------------------------------------

const TYPE_LABELS = {
  feed: "Feed",

  chicks: "Chicks",

  egg: "Egg",

  fertilizer: "Fertilizer",

  live_bird: "Live Bird",

  cull_bird: "Cull Bird",
};

const TYPE_ORDER = Object.keys(TYPE_LABELS);

function taka(n) {
  const num = Number(n) || 0;

  const neg = num < 0;

  const abs = Math.round(Math.abs(num)).toString();

  let out;

  if (abs.length <= 3) {
    out = abs;
  } else {
    const last3 = abs.slice(-3);

    const rest = abs.slice(0, -3);

    out = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  }

  return (neg ? "-" : "") + out;
}

// Format quantity without dropping fractional tons.
function qtyNumber(value) {
  if (value == null) return "—";
  return Number(value).toLocaleString("en-BD", { maximumFractionDigits: 4 });
}

function qtyForPrint(part) {
  if (part.total || part.key === "all") return part.data;
  return ["feed", "fertilizer"].includes(part.key) ? part.data : null;
}

function sumDealers(dealers, key) {
  return (dealers || []).reduce(
    (acc, d) => acc + (Number(d.all?.[key]) || 0),

    0,
  );
}

function dominantStatus(dealers) {
  const due = sumDealers(dealers, "due");

  const extra = sumDealers(dealers, "extra");

  if (due > 0.01) return "DUE";

  if (extra > 0.01) return "EXTRA";

  return "PAID";
}

function activeTypes(dealer) {
  const types = dealer.types || {};

  return TYPE_ORDER.filter((k) => {
    const t = types[k];

    if (!t) return false;

    return (Number(t.sale) || 0) !== 0 || (Number(t.payment) || 0) !== 0;
  });
}

function aggregateTypeTotals(employees) {
  const raw = {};

  TYPE_ORDER.forEach((k) => (raw[k] = { sale: 0, due: 0, extra: 0 }));

  (employees || []).forEach((emp) =>
    (emp.dealers || []).forEach((d) => {
      TYPE_ORDER.forEach((k) => {
        const t = d.types?.[k];

        if (!t) return;

        raw[k].sale += Number(t.sale) || 0;

        raw[k].due += Number(t.due) || 0;

        raw[k].extra += Number(t.extra) || 0;
      });
    }),
  );

  return TYPE_ORDER.filter(
    (k) => raw[k].sale || raw[k].due || raw[k].extra,
  ).map((k) => ({ key: k, label: TYPE_LABELS[k], ...raw[k] }));
}

function StatusLabel({ status }) {
  const label =
    status === "DUE" ? "Due" : status === "EXTRA" ? "Extra" : "Paid";

  const cls =
    status === "DUE"
      ? "text-amber-800"
      : status === "EXTRA"
        ? "text-sky-800"
        : "text-emerald-800";

  return (
    <span className={`text-[10px] font-semibold uppercase ${cls}`}>
      {label}
    </span>
  );
}

// function DealerRows({ dealers }) {

//   return dealers.map((d) => {

//     const keys = activeTypes(d);

//     const parts = [

//       ...keys.map((k) => ({ key: k, label: TYPE_LABELS[k], data: d.types[k] })),

//       { key: "all", label: "All", data: d.all, total: true },

//     ];

//     return (

//       <tbody key={d.dealerId} className="break-inside-avoid">

//         {parts.map((p, pi) => (

//           <tr

//             key={`${d.dealerId}-${p.key}`}

//             className={

//               p.total

//                 ? "bg-stone-100"

//                 : pi % 2 === 1

//                   ? "bg-stone-50"

//                   : "bg-white"

//             }

//           >

//             {pi === 0 && (

//               <td

//                 rowSpan={parts.length}

//                 className="border border-stone-300 px-2 py-1.5 align-top text-[11px] font-semibold text-stone-900"

//               >

//                 {d.dealerName}

//                 <div className="mt-0.5 text-[9px] font-normal text-stone-500">

//                   Zone {d.zoneId}

//                 </div>

//               </td>

//             )}

//             <td

//               className={`border border-stone-300 px-2 py-1 text-[10px] ${p.total ? "font-bold text-stone-900" : "text-stone-600"}`}

//             >

//               {p.label}

//             </td>

//             <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">

//               {taka(p.data.sale)}

//             </td>

//             <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-600">

//               {taka(p.data.payment)}

//             </td>

//             <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">

//               {taka(p.data.due)}

//             </td>

//             <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">

//               {taka(p.data.extra)}

//             </td>

//             <td className="border border-stone-300 px-2 py-1">

//               <StatusLabel status={p.data.status} />

//             </td>

//           </tr>

//         ))}

//       </tbody>

//     );

//   });

// }

function DealerRows({ dealers, zoneNames = {} }) {
  return dealers.map((d) => {
    const keys = activeTypes(d);

    const parts = [
      ...keys.map((k) => ({
        key: k,

        label: TYPE_LABELS[k],

        data: d.types[k],
      })),

      {
        key: "all",

        label: "All",

        data: d.all,

        total: true,
      },
    ];

    const realZoneName = d.zoneName || zoneNames[Number(d.zoneId)] || "";

    return (
      <tbody key={d.dealerId} className="break-inside-avoid">
        {parts.map((p, pi) => (
          <tr
            key={`${d.dealerId}-${p.key}`}
            className={
              p.total
                ? "bg-stone-100"
                : pi % 2 === 1
                  ? "bg-stone-50"
                  : "bg-white"
            }
          >
            {pi === 0 && (
              <td
                rowSpan={parts.length}
                className="border border-stone-300 px-2 py-1.5 align-top text-[11px] font-semibold text-stone-900"
              >
                {d.dealerName}

                {realZoneName && (
                  <span className="ml-1 text-[9px] font-normal text-stone-500">
                    ({realZoneName})
                  </span>
                )}
              </td>
            )}

            <td
              className={`border border-stone-300 px-2 py-1 text-[10px] ${
                p.total ? "font-bold text-stone-900" : "text-stone-600"
              }`}
            >
              {p.label}
            </td>

            <td className="border border-stone-300 px-1 py-1 text-right font-mono text-[9.5px] text-stone-900">
              {qtyForPrint(p)
                ? qtyNumber(
                    qtyForPrint(p)?.qtyBag ??
                      Number(d.feedQtyBag || 0) +
                        Number(d.fertilizerQtyBag || 0),
                  )
                : "—"}
            </td>
            <td className="border border-stone-300 px-1 py-1 text-right font-mono text-[9.5px] text-stone-900">
              {qtyForPrint(p)
                ? qtyNumber(
                    qtyForPrint(p)?.qtyTon ??
                      Number(d.feedQtyTon || 0) +
                        Number(d.fertilizerQtyTon || 0),
                  )
                : "—"}
            </td>
            {/* Chicks Quantity */}
            <td className="border border-stone-300 px-1 py-1 text-right font-mono text-[9.5px] font-semibold text-stone-900">
              {p.total || p.key === "chicks"
                ? qtyNumber(p.data?.chicksQty ?? d.chicksQty ?? 0)
                : "—"}
            </td>
            <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">
              {taka(p.data.sale)}
            </td>

            <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-600">
              {taka(p.data.payment)}
            </td>

            <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">
              {taka(p.data.due)}
            </td>

            <td className="border border-stone-300 px-2 py-1 text-right font-mono text-[10.5px] text-stone-900">
              {taka(p.data.extra)}
            </td>

            <td className="border border-stone-300 px-2 py-1">
              <StatusLabel status={p.data.status} />
            </td>
          </tr>
        ))}
      </tbody>
    );
  });
}

// function EmployeeSection({ emp }) {

//   const dealers = emp.dealers || [];

//   const sale = sumDealers(dealers, "sale");

//   const due = sumDealers(dealers, "due");

//   const extra = sumDealers(dealers, "extra");

//   const status = dominantStatus(dealers);

//   return (

//     <section className="mb-5 break-inside-avoid">

//       <div className="mb-1.5 flex items-baseline justify-between border-b border-stone-400 pb-1">

//         <h3 className="text-[13px] font-bold text-stone-900">

//           {emp.employeeName}{" "}

//           <span className="text-[10px] font-normal text-stone-500">

//             ({emp.dealerCount ?? dealers.length} dealers)

//           </span>

//         </h3>

//         <div className="flex items-center gap-3 text-[10.5px]">

//           <span className="text-stone-600">

//             Sale{" "}

//             <span className="font-mono font-semibold text-stone-900">

//               {taka(sale)}

//             </span>

//           </span>

//           <span className="text-stone-600">

//             {due > 0 ? "Due" : "Extra"}{" "}

//             <span className="font-mono font-semibold text-stone-900">

//               {due > 0 ? taka(due) : taka(extra)}

//             </span>

//           </span>

//           <StatusLabel status={status} />

//         </div>

//       </div>

//       {dealers.length ? (

//         <table className="w-full border-collapse text-left">

//           <thead>

//             <tr className="bg-stone-200">

//               <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">

//                 Dealer

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">

//                 Part

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">

//                 Sale

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">

//                 Payment

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">

//                 Due

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">

//                 Extra

//               </th>

//               <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">

//                 Status

//               </th>

//             </tr>

//           </thead>

//           <DealerRows dealers={dealers} />

//         </table>

//       ) : (

//         <p className="text-[10px] text-stone-400">No dealer records.</p>

//       )}

//     </section>

//   );

// }

function EmployeeSection({ emp, zoneNames = {} }) {
  const dealers = emp.dealers || [];

  const sale = sumDealers(dealers, "sale");

  const due = sumDealers(dealers, "due");

  const extra = sumDealers(dealers, "extra");

  const status = dominantStatus(dealers);

  const employeeZoneNames = [
    ...new Set(
      dealers

        .map((dealer) => dealer.zoneName || zoneNames[Number(dealer.zoneId)])

        .filter(Boolean),
    ),
  ];

  return (
    // <section className="mb-5 break-inside-avoid">

    <section className="mb-3">
      {/* <div className="mb-1.5 flex items-baseline justify-between border-b border-stone-400 pb-1"> */}

      <div className="mb-1.5 flex break-after-avoid items-baseline justify-between border-b border-stone-400 pb-1">
        <h3 className="text-[13px] font-bold text-stone-900">
          {emp.employeeName}

          {employeeZoneNames.length > 0 && (
            <span className="ml-1 text-[10px] font-normal text-stone-500">
              ({employeeZoneNames.join(", ")})
            </span>
          )}

          <span className="ml-1 text-[10px] font-normal text-stone-500">
            ({emp.dealerCount ?? dealers.length} dealers)
          </span>
        </h3>

        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[9.5px]">
          {Number(emp.chicksQty || 0) !== 0 && (
            <span className="text-stone-600">
              Chicks Qty{" "}
              <b className="font-mono font-semibold text-stone-900">
                {qtyNumber(emp.chicksQty)}
              </b>{" "}
              pcs
            </span>
          )}
          {(Number(emp.feedQtyBag || 0) !== 0 ||
            Number(emp.feedQtyTon || 0) !== 0) && (
            <span className="text-stone-600">
              Feed{" "}
              <b className="font-mono text-stone-900">
                {qtyNumber(emp.feedQtyBag)} Bag / {qtyNumber(emp.feedQtyTon)}{" "}
                Ton
              </b>
            </span>
          )}
          {(Number(emp.fertilizerQtyBag || 0) !== 0 ||
            Number(emp.fertilizerQtyTon || 0) !== 0) && (
            <span className="text-stone-600">
              Fertilizer{" "}
              <b className="font-mono text-stone-900">
                {qtyNumber(emp.fertilizerQtyBag)} Bag /{" "}
                {qtyNumber(emp.fertilizerQtyTon)} Ton
              </b>
            </span>
          )}

          <span className="text-stone-600">
            Sale{" "}
            <span className="font-mono font-semibold text-stone-900">
              {taka(sale)}
            </span>
          </span>

          <span className="text-stone-600">
            {due > 0 ? "Due" : "Extra"}{" "}
            <span className="font-mono font-semibold text-stone-900">
              {due > 0 ? taka(due) : taka(extra)}
            </span>
          </span>

          <StatusLabel status={status} />
        </div>
      </div>

      {dealers.length ? (
        <table className="w-full border-collapse text-left">
          {/* <thead> */}

          <thead className="table-header-group">
            <tr className="bg-stone-200">
              <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">
                Dealer
              </th>

              <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">
                Part
              </th>

              <th className="border border-stone-300 px-1 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Bag
              </th>
              <th className="border border-stone-300 px-1 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Ton
              </th>
              <th className="whitespace-nowrap border border-stone-300 px-1 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Chicks Qty
              </th>
              <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Sale
              </th>

              <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Payment
              </th>

              <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Due
              </th>

              <th className="border border-stone-300 px-2 py-1 text-right text-[9px] font-semibold uppercase text-stone-600">
                Extra
              </th>

              <th className="border border-stone-300 px-2 py-1 text-[9px] font-semibold uppercase text-stone-600">
                Status
              </th>
            </tr>
          </thead>

          <DealerRows dealers={dealers} zoneNames={zoneNames} />
        </table>
      ) : (
        <p className="text-[10px] text-stone-400">No dealer records.</p>
      )}
    </section>
  );
}

export default function DealerLedgerReportPrint({ data, zoneNames = {} }) {
  if (!data) return null;

  const employees = data.employees || [];

  const pa = data.paymentAllocation || {};

  const typeTotals = aggregateTypeTotals(employees);

  return (
    <div className="bg-white p-6 text-stone-900 print:p-0">
      <header className="mb-4 border-b-2 border-stone-800 pb-2">
        <h1 className="text-[18px] font-bold">Dealer Collection Ledger</h1>

        <p className="text-[10.5px] text-stone-500">
          {data.meta?.totalEmployees ?? employees.length} employees · printed{" "}
          {new Date().toLocaleDateString()}
        </p>
      </header>

      {(pa.actualApprovedPayment != null || pa.allocatedPayment != null) && (
        <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 border-b border-stone-300 pb-3 text-[10.5px]">
          {pa.actualApprovedPayment != null && (
            <span>
              Approved Payment{" "}
              <b className="font-mono">{taka(pa.actualApprovedPayment)}</b>
            </span>
          )}

          {pa.allocatedPayment != null && (
            <span>
              Allocated Payment{" "}
              <b className="font-mono">{taka(pa.allocatedPayment)}</b>
            </span>
          )}

          {pa.unallocatedPayment != null && (
            <span>
              Unallocated{" "}
              <b className="font-mono">{taka(pa.unallocatedPayment)}</b>
            </span>
          )}
        </div>
      )}

      {employees.some((emp) => Number(emp.chicksQty || 0) > 0) && (
        <div className="mb-2 text-[10.5px] text-stone-700">
          Total Chicks Qty:{" "}
          <b className="font-mono text-stone-900">
            {qtyNumber(
              employees.reduce(
                (sum, emp) => sum + Number(emp.chicksQty || 0),
                0,
              ),
            )}
          </b>{" "}
          pcs
        </div>
      )}

      {typeTotals.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-x-6 gap-y-1 border-b border-stone-300 pb-3 text-[10.5px]">
          {typeTotals.map((t) => (
            <span key={t.key}>
              {t.label} Sale <b className="font-mono">{taka(t.sale)}</b>
              {t.due > 0 && (
                <>
                  {" "}
                  · Due <b className="font-mono">{taka(t.due)}</b>
                </>
              )}
              {t.extra > 0 && (
                <>
                  {" "}
                  · Extra <b className="font-mono">{taka(t.extra)}</b>
                </>
              )}
            </span>
          ))}
        </div>
      )}

      {employees.map((emp) => (
        <EmployeeSection key={emp.employeeId} emp={emp} zoneNames={zoneNames} />
      ))}
    </div>
  );
}
