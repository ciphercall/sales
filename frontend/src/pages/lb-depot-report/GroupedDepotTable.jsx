import React, { useMemo } from "react";

export default function GroupedDepotTable({
  rows = [],
  groupBy,
  title,
  returnsByProduct = {},
  returnsByGroupAndProduct = {},
  showGrandTotal = false,
  grandOverride = null,
}) {
  const n = (v) => Number(v || 0);
  const f = (v) => n(v).toFixed(2);

  const groups = useMemo(() => {
    const map = new Map();

    rows.forEach((r) => {
      const keyRaw = r?.[groupBy.key];
      if (keyRaw === null || keyRaw === undefined || keyRaw === "") return;
      const gKey = String(keyRaw);
      const gLabel = r?.[groupBy.labelKey] || "";

      if (!map.has(gKey))
        map.set(gKey, { key: gKey, label: gLabel, products: new Map() });

      const g = map.get(gKey);
      const productId = String(r.productId ?? r.product_id ?? "");
      const pname = r.productname || "(No product)";
      if (!g.products.has(productId))
        g.products.set(productId, { name: pname, qty: 0, amount: 0 });

      const p = g.products.get(productId);
      p.qty += n(r.total_bag_qty);
      p.amount += n(r.total_amount);
    });

    // orphan returns inject (no sales rows but return exists)
    if (groupBy?.key !== "productId") {
      Object.entries(returnsByGroupAndProduct || {}).forEach(
        ([gKey, byProd]) => {
          if (!gKey) return;
          if (!map.has(gKey))
            map.set(gKey, {
              key: gKey,
              label: "",
              products: new Map(),
            });
          const g = map.get(gKey);
          Object.keys(byProd || {}).forEach((productId) => {
            if (!g.products.has(productId)) {
              g.products.set(productId, {
                name: "(Unknown Product)",
                qty: 0,
                amount: 0,
              });
            }
          });
        },
      );
    }

    let result = Array.from(map.values()).map((g) => {
      const products = Array.from(g.products.entries()).map(
        ([productId, p]) => {
          let ret = { qty: 0, amount: 0 };
          if (groupBy?.key === "productId")
            ret = returnsByProduct[productId] || ret;
          else if (returnsByGroupAndProduct?.[g.key]?.[productId])
            ret = returnsByGroupAndProduct[g.key][productId];

          const avg = p.qty > 0 ? p.amount / p.qty : 0;

          return {
            productId,
            productname: p.name,
            qty: p.qty,
            amount: p.amount,
            avg,
            rqty: n(ret.qty),
            ramt: n(ret.amount),
            nqty: p.qty - n(ret.qty),
            namt: p.amount - n(ret.amount),
          };
        },
      );

      const stQty = products.reduce((s, x) => s + x.qty, 0);
      const stAmt = products.reduce((s, x) => s + x.amount, 0);
      const stRQty = products.reduce((s, x) => s + x.rqty, 0);
      const stRAmt = products.reduce((s, x) => s + x.ramt, 0);

      return {
        ...g,
        products,
        subtotal: {
          qty: stQty,
          avg: stQty > 0 ? stAmt / stQty : 0,
          amount: stAmt,
          rqty: stRQty,
          ramt: stRAmt,
          nqty: stQty - stRQty,
          namt: stAmt - stRAmt,
        },
      };
    });

    result = result.filter((g) => g.key !== "__UNKNOWN__");

    return result;
  }, [rows, groupBy, returnsByProduct, returnsByGroupAndProduct]);

  const grand = useMemo(() => {
    if (grandOverride) return grandOverride;
    const g = { qty: 0, amount: 0, rqty: 0, ramt: 0, nqty: 0, namt: 0, avg: 0 };
    groups.forEach((x) => {
      g.qty += x.subtotal.qty;
      g.amount += x.subtotal.amount;
      g.rqty += x.subtotal.rqty;
      g.ramt += x.subtotal.ramt;
      g.nqty += x.subtotal.nqty;
      g.namt += x.subtotal.namt;
    });
    g.avg = g.qty > 0 ? g.amount / g.qty : 0;
    return g;
  }, [groups, grandOverride]);

  if (!rows?.length) return null;

  return (
    <div className="mb-6 overflow-x-auto rounded border">
      <div className="border-b px-4 py-2 text-sm font-semibold">
        {title || "Grouped Summary"}
      </div>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-12 border p-2">#</th>
            <th className="w-72 border p-2 md:w-96">Group</th>
            <th className="w-64 max-w-[16rem] truncate border p-2 md:w-72 md:max-w-[18rem]">
              Product
            </th>
            <th className="border p-2">Qty (bags)</th>
            <th className="border p-2">Avg Price</th>
            <th className="border p-2">Amount</th>
            <th className="border p-2">Return (bags)</th>
            <th className="border p-2">Return Amt</th>
            <th className="border p-2">Net (bags)</th>
            <th className="border p-2">Net Amount</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g, gi) => {
            const items = g.products.length
              ? g.products
              : [
                  {
                    productId: "",
                    productname: "",
                    qty: 0,
                    avg: 0,
                    amount: 0,
                    rqty: 0,
                    ramt: 0,
                    nqty: 0,
                    namt: 0,
                  },
                ];
            const rowSpan = items.length + 1;

            return (
              <React.Fragment key={g.key}>
                <tr className="text-center">
                  <td className="border p-2 align-top" rowSpan={rowSpan}>
                    {gi + 1}
                  </td>
                  <td
                    className="w-72 border p-2 text-left align-top font-semibold md:w-96"
                    rowSpan={rowSpan}
                  >
                    {g.label || ""}
                  </td>
                  <td className="border p-2 text-left">
                    <span className="block max-w-[16rem] truncate md:max-w-[18rem]">
                      {items[0].productname}
                    </span>
                  </td>
                  <td className="border p-2">{f(items[0].qty)}</td>
                  <td className="border p-2">{f(items[0].avg)}</td>
                  <td className="border p-2">{f(items[0].amount)}</td>
                  <td className="border p-2">{f(items[0].rqty)}</td>
                  <td className="border p-2">{f(items[0].ramt)}</td>
                  <td className="border p-2">{f(items[0].nqty)}</td>
                  <td className="border p-2">{f(items[0].namt)}</td>
                </tr>

                {items.slice(1).map((p, pi) => (
                  <tr key={pi} className="text-center">
                    <td className="border p-2 text-left">
                      <span className="block max-w-[16rem] truncate md:max-w-[18rem]">
                        {p.productname}
                      </span>
                    </td>
                    <td className="border p-2">{f(p.qty)}</td>
                    <td className="border p-2">{f(p.avg)}</td>
                    <td className="border p-2">{f(p.amount)}</td>
                    <td className="border p-2">{f(p.rqty)}</td>
                    <td className="border p-2">{f(p.ramt)}</td>
                    <td className="border p-2">{f(p.nqty)}</td>
                    <td className="border p-2">{f(p.namt)}</td>
                  </tr>
                ))}

                <tr className="text-center font-semibold">
                  <td className="border p-2 text-right" colSpan={1}>
                    <span className="text-amber-700 dark:text-amber-300">
                      Subtotal:
                    </span>
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.qty)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.avg)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.amount)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.rqty)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.ramt)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.nqty)}
                  </td>
                  <td className="border p-2 text-amber-700 dark:text-amber-300">
                    {f(g.subtotal.namt)}
                  </td>
                </tr>
              </React.Fragment>
            );
          })}

          {showGrandTotal && (
            <tr className="text-center font-bold">
              <td className="border p-2 text-right" colSpan={2}></td>
              <td className="border p-2 text-right text-success-700 dark:text-success-500">
                {" "}
                Total:
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.qty)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.avg)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.amount)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.rqty)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.ramt)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.nqty)}
              </td>
              <td className="border p-2 text-success-700 dark:text-success-500">
                {f(grand.namt)}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
