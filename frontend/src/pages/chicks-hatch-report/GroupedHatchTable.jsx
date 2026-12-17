import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";

export default function GroupedHatchTable({
  rows = [],
  groupBy,
  title,
  returnsByProduct = {},
  returnsByGroupAndProduct = {},
  returnsByPBDS = {},
  groupProductFamily = false,
  showDetails = true,
  showGrandTotal = false,
}) {
  const [openRows, setOpenRows] = useState({});

  // Detail rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  // Hatchery/Sales Point group labels keep the code too, e.g. "Savar (501)".
  const groupLabelText = (group) =>
    groupBy?.key === "salesPointId"
      ? sectorText({ salesPointId: group.key }, group.label, group.label || "")
      : group.label;

  const n = (v) => Number(v || 0);
  const f = (v) => n(v).toFixed(2);

  // Existing product calculations stay unchanged. This helper only determines
  // the secondary visual Product Type shown inside the main Group.
  const getProductFamily = (productName) => {
    const original = String(productName || "").trim();
    const normalized = original.toLowerCase();

    if (normalized.includes("broiler")) {
      return { key: "broiler", label: "Broiler", order: 1 };
    }

    if (normalized.includes("layer")) {
      return { key: "layer", label: "Layer", order: 2 };
    }

    if (normalized.includes("color") || normalized.includes("colour")) {
      return { key: "color", label: "Color", order: 3 };
    }

    if (normalized.includes("cock")) {
      return { key: "cock", label: "Cock", order: 4 };
    }

    const firstWord = original.split(/\s+/).filter(Boolean)[0] || "Other";

    return {
      key: `other-${firstWord.toLowerCase()}`,
      label: firstWord,
      order: 100,
    };
  };

  const pick = (obj, keys, def = undefined) => {
    for (const key of keys) {
      if (obj && obj[key] != null) return obj[key];
    }

    return def;
  };

  const pbdsKey = (obj) => {
    const pid = String(
      pick(obj, ["productId", "pId", "pid", "product_id"], ""),
    );
    const batch = String(pick(obj, ["batchNo", "batch_no"], ""));
    const dealer = String(pick(obj, ["dealerId", "dealer_id"], ""));
    const sp = String(pick(obj, ["salesPerson", "sales_person"], ""));
    const sector = String(pick(obj, ["salesPointId", "sales_point_id"], ""));

    return `${pid}::${batch}::${dealer}::${sector}::${sp}`;
  };

  const getOpenKey = (groupKey, productId) =>
    `${String(groupKey)}::${String(productId)}`;

  const toggleRow = (groupKey, productId) => {
    if (!showDetails) return;

    const key = getOpenKey(groupKey, productId);

    setOpenRows((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  useEffect(() => {
    setOpenRows({});
  }, [rows, groupBy?.key, groupProductFamily, showDetails]);

  const calculateSubtotal = (products) => {
    const qty = products.reduce((sum, item) => sum + item.qty, 0);
    const amount = products.reduce((sum, item) => sum + item.amount, 0);
    const rqty = products.reduce((sum, item) => sum + item.rqty, 0);
    const ramt = products.reduce((sum, item) => sum + item.ramt, 0);

    return {
      qty,
      avg: qty > 0 ? amount / qty : 0,
      amount,
      rqty,
      ramt,
      nqty: qty - rqty,
      namt: amount - ramt,
    };
  };

  const groups = useMemo(() => {
    const map = new Map();

    rows.forEach((row) => {
      let groupKey;
      let groupLabel;

      if (groupBy?.key === "__all__") {
        groupKey = "__ALL_FILTERED_DATA__";
        groupLabel = "All Selected Data";
      } else {
        const directGroupValue = row?.[groupBy.key];
        const snakeGroupKey = groupBy.key.replace(
          /[A-Z]/g,
          (character) => `_${character.toLowerCase()}`,
        );
        const fallbackGroupValue = row?.[snakeGroupKey];
        const rawGroupValue = directGroupValue ?? fallbackGroupValue;

        groupKey =
          rawGroupValue != null ? String(rawGroupValue) : "__UNKNOWN__";
        groupLabel = row?.[groupBy.labelKey] || "Unknown";
      }

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          key: groupKey,
          label: groupLabel,
          products: new Map(),
        });
      }

      const group = map.get(groupKey);
      const pid = String(
        row.pId ?? row.pid ?? row.productId ?? row.product_id ?? "",
      );
      const productName = row.productname || "(No product)";

      if (!group.products.has(pid)) {
        group.products.set(pid, {
          name: productName,
          qty: 0,
          amount: 0,
          details: [],
        });
      }

      const product = group.products.get(pid);
      product.qty += n(row.total_qty);
      product.amount += n(row.total_amount);
      product.details.push(row);
    });

    return Array.from(map.values()).map((group) => {
      const products = Array.from(group.products.entries()).map(([pid, p]) => {
        let ret = { qty: 0, amount: 0 };

        if (["pId", "__all__"].includes(groupBy?.key)) {
          ret = returnsByProduct[pid] || ret;
        } else {
          const groupReturn =
            returnsByGroupAndProduct?.[group.key]?.[pid] || null;

          if (groupReturn) ret = groupReturn;
        }

        const avg = p.qty > 0 ? p.amount / p.qty : 0;
        const family = getProductFamily(p.name);

        return {
          pid,
          productname: p.name,
          familyKey: family.key,
          familyLabel: family.label,
          familyOrder: family.order,
          qty: p.qty,
          amount: p.amount,
          avg,
          rqty: n(ret.qty),
          ramt: n(ret.amount),
          nqty: p.qty - n(ret.qty),
          namt: p.amount - n(ret.amount),
          details: p.details,
        };
      });

      const familyMap = new Map();

      products.forEach((product) => {
        if (!familyMap.has(product.familyKey)) {
          familyMap.set(product.familyKey, {
            key: product.familyKey,
            label: product.familyLabel,
            order: product.familyOrder,
            products: [],
          });
        }

        familyMap.get(product.familyKey).products.push(product);
      });

      const families = Array.from(familyMap.values())
        .sort(
          (first, second) =>
            Number(first.order || 1000) - Number(second.order || 1000) ||
            String(first.label).localeCompare(String(second.label)),
        )
        .map((family) => ({
          ...family,
          subtotal: calculateSubtotal(family.products),
        }));

      return {
        ...group,
        products,
        families,
        subtotal: calculateSubtotal(products),
      };
    });
  }, [rows, groupBy, returnsByProduct, returnsByGroupAndProduct]);

  const grand = useMemo(() => {
    const total = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramt: 0,
      nqty: 0,
      namt: 0,
      avg: 0,
    };

    groups.forEach((group) => {
      total.qty += group.subtotal.qty;
      total.amount += group.subtotal.amount;
      total.rqty += group.subtotal.rqty;
      total.ramt += group.subtotal.ramt;
      total.nqty += group.subtotal.nqty;
      total.namt += group.subtotal.namt;
    });

    total.avg = total.qty > 0 ? total.amount / total.qty : 0;

    return total;
  }, [groups]);

  if (!rows?.length) return null;

  const renderDetailsRow = ({ group, product }) => {
    const openKey = getOpenKey(group.key, product.pid);
    const isOpen = showDetails && !!openRows[openKey];

    if (!showDetails || !isOpen) return null;

    return (
      <tr key={`${openKey}-details`}>
        <td className="border p-0"></td>
        <td className="border p-0" colSpan={8}>
          <div className="bg-neutral-50 p-2 dark:bg-neutral-900">
            {!product.details?.length ? (
              <div className="p-3 text-center text-xs opacity-70">
                No details for this product.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className="border p-2">Hatchery</th>
                      <th className="border p-2">Dealer</th>
                      <th className="border p-2">Product</th>
                      <th className="border p-2">Batch No</th>
                      <th className="border p-2">Hatch Date</th>
                      <th className="border p-2">SP</th>
                      <th className="border p-2">Qty (pcs)</th>
                      <th className="border p-2">Sale P</th>
                      <th className="border p-2">Amt</th>
                      <th className="border p-2">Return (pcs)</th>
                      <th className="border p-2">Return Amt</th>
                    </tr>
                  </thead>

                  <tbody>
                    {product.details.map((detail, detailIndex) => {
                      const exactReturn = returnsByPBDS[pbdsKey(detail)] || {
                        qty: 0,
                        amount: 0,
                      };

                      return (
                        <tr
                          key={`${openKey}-detail-${detailIndex}`}
                          className="text-center"
                        >
                          <td className="border p-2">
                            {sectorText(detail, detail.salespointname)}
                          </td>
                          <td className="border p-2">
                            {detail.dealername || "N/A"}
                          </td>
                          <td className="border p-2">
                            {detail.productname || "N/A"}
                          </td>
                          <td className="border p-2">
                            {detail.batchNo || detail.batch_no || "—"}
                          </td>
                          <td className="border p-2">
                            {detail.invoice_date
                              ? dayjs(detail.invoice_date).format("DD/MM/YYYY")
                              : "—"}
                          </td>
                          <td className="border p-2">
                            {detail.spname || "N/A"}
                          </td>
                          <td className="border p-2">{f(detail.total_qty)}</td>
                          <td className="border p-2">
                            {f(detail.salePrice ?? detail.sale_price)}
                          </td>
                          <td className="border p-2">
                            {f(detail.total_amount)}
                          </td>
                          <td className="border p-2">{f(exactReturn.qty)}</td>
                          <td className="border p-2">
                            {f(exactReturn.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const renderStandardTable = () => (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr>
          {showDetails && <th className="w-10 border p-2"></th>}
          <th className="w-12 border p-2">#</th>
          <th className="w-72 border p-2 md:w-96">Group</th>
          <th className="w-64 max-w-[16rem] truncate border p-2 md:w-72 md:max-w-[18rem]">
            Product
          </th>
          <th className="border p-2">Qty (pcs)</th>
          <th className="border p-2">Avg Price</th>
          <th className="border p-2">Amount</th>
          <th className="border p-2">Return (pcs)</th>
          <th className="border p-2">Return Amt</th>
          <th className="border p-2">Net Qty</th>
          <th className="border p-2">Net Amount</th>
        </tr>
      </thead>

      <tbody>
        {groups.map((group, groupIndex) => {
          const items = group.products.length
            ? group.products
            : [
                {
                  pid: "",
                  productname: "",
                  qty: 0,
                  avg: 0,
                  amount: 0,
                  rqty: 0,
                  ramt: 0,
                  nqty: 0,
                  namt: 0,
                  details: [],
                },
              ];

          const expandedRows = showDetails
            ? items.reduce((count, product) => {
                const key = getOpenKey(group.key, product.pid);
                return count + (openRows[key] ? 1 : 0);
              }, 0)
            : 0;

          const rowSpan = items.length + expandedRows + 1;

          return (
            <React.Fragment key={group.key}>
              {items.map((product, productIndex) => {
                const openKey = getOpenKey(group.key, product.pid);
                const isOpen = showDetails && !!openRows[openKey];
                const showGroupCells = productIndex === 0;

                return (
                  <React.Fragment
                    key={`${group.key}-${product.pid}-${productIndex}`}
                  >
                    <tr className="text-center">
                      {showDetails && (
                        <td className="w-10 border p-0">
                          <button
                            type="button"
                            onClick={() => toggleRow(group.key, product.pid)}
                            className="mx-auto my-1 inline-flex h-7 w-7 items-center justify-center rounded border"
                            title={isOpen ? "Hide details" : "Show details"}
                          >
                            {isOpen ? "▾" : "▸"}
                          </button>
                        </td>
                      )}

                      {showGroupCells && (
                        <>
                          <td
                            className="border p-2 align-top"
                            rowSpan={rowSpan}
                          >
                            {groupIndex + 1}
                          </td>
                          <td
                            className="w-72 border p-2 text-left align-top font-semibold md:w-96"
                            rowSpan={rowSpan}
                          >
                            {groupLabelText(group)}
                          </td>
                        </>
                      )}

                      <td className="border p-2 text-left">
                        <span className="block max-w-[16rem] truncate md:max-w-[18rem]">
                          {product.productname}
                        </span>
                      </td>
                      <td className="border p-2">{f(product.qty)}</td>
                      <td className="border p-2">{f(product.avg)}</td>
                      <td className="border p-2">{f(product.amount)}</td>
                      <td className="border p-2">{f(product.rqty)}</td>
                      <td className="border p-2">{f(product.ramt)}</td>
                      <td className="border p-2">{f(product.nqty)}</td>
                      <td className="border p-2">{f(product.namt)}</td>
                    </tr>

                    {renderDetailsRow({ group, product })}
                  </React.Fragment>
                );
              })}

              <tr className="text-center font-semibold">
                {showDetails && <td className="border p-2"></td>}
                <td className="border p-2 text-right">
                  <span className="text-amber-700 dark:text-amber-300">
                    Subtotal:
                  </span>
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.qty)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.avg)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.amount)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.rqty)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.ramt)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.nqty)}
                </td>
                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(group.subtotal.namt)}
                </td>
              </tr>
            </React.Fragment>
          );
        })}

        {showGrandTotal && (
          <tr className="text-center font-bold">
            <td className="border p-2" colSpan={showDetails ? 3 : 2}></td>
            <td className="border p-2 text-right text-success-700 dark:text-success-500">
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
  );

  const renderProductFamilyTable = () => (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr>
          {showDetails && <th className="w-10 border p-2"></th>}
          <th className="w-12 border p-2">#</th>
          <th className="w-72 border p-2 md:w-96">Group</th>
          <th className="w-32 border p-2">Product Type</th>
          <th className="w-64 max-w-[16rem] truncate border p-2 md:w-72 md:max-w-[18rem]">
            Product
          </th>
          <th className="border p-2">Qty (pcs)</th>
          <th className="border p-2">Avg Price</th>
          <th className="border p-2">Amount</th>
          <th className="border p-2">Return (pcs)</th>
          <th className="border p-2">Return Amt</th>
          <th className="border p-2">Net Qty</th>
          <th className="border p-2">Net Amount</th>
        </tr>
      </thead>

      <tbody>
        {groups.map((group, groupIndex) => {
          const familyRowSpans = group.families.map((family) => {
            const expandedRows = showDetails
              ? family.products.reduce((count, product) => {
                  const key = getOpenKey(group.key, product.pid);
                  return count + (openRows[key] ? 1 : 0);
                }, 0)
              : 0;

            return family.products.length + expandedRows + 1;
          });

          const groupRowSpan =
            familyRowSpans.reduce((sum, value) => sum + value, 0) + 1;

          return (
            <React.Fragment key={group.key}>
              {group.families.map((family, familyIndex) => {
                const familyRowSpan = familyRowSpans[familyIndex];

                return (
                  <React.Fragment key={`${group.key}-${family.key}`}>
                    {family.products.map((product, productIndex) => {
                      const openKey = getOpenKey(group.key, product.pid);
                      const isOpen = showDetails && !!openRows[openKey];
                      const showGroupCells =
                        familyIndex === 0 && productIndex === 0;
                      const showFamilyCell = productIndex === 0;

                      return (
                        <React.Fragment
                          key={`${group.key}-${family.key}-${product.pid}-${productIndex}`}
                        >
                          <tr className="text-center">
                            {showDetails && (
                              <td className="w-10 border p-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleRow(group.key, product.pid)
                                  }
                                  className="mx-auto my-1 inline-flex h-7 w-7 items-center justify-center rounded border"
                                  title={
                                    isOpen ? "Hide details" : "Show details"
                                  }
                                >
                                  {isOpen ? "▾" : "▸"}
                                </button>
                              </td>
                            )}

                            {showGroupCells && (
                              <>
                                <td
                                  className="border p-2 align-top"
                                  rowSpan={groupRowSpan}
                                >
                                  {groupIndex + 1}
                                </td>
                                <td
                                  className="w-72 border p-2 text-left align-top font-semibold md:w-96"
                                  rowSpan={groupRowSpan}
                                >
                                  {groupLabelText(group)}
                                </td>
                              </>
                            )}

                            {showFamilyCell && (
                              <td
                                className="border p-2 text-left align-top font-semibold"
                                rowSpan={familyRowSpan}
                              >
                                {family.label}
                              </td>
                            )}

                            <td className="border p-2 text-left">
                              <span className="block max-w-[16rem] truncate md:max-w-[18rem]">
                                {product.productname}
                              </span>
                            </td>
                            <td className="border p-2">{f(product.qty)}</td>
                            <td className="border p-2">{f(product.avg)}</td>
                            <td className="border p-2">{f(product.amount)}</td>
                            <td className="border p-2">{f(product.rqty)}</td>
                            <td className="border p-2">{f(product.ramt)}</td>
                            <td className="border p-2">{f(product.nqty)}</td>
                            <td className="border p-2">{f(product.namt)}</td>
                          </tr>

                          {renderDetailsRow({ group, product })}
                        </React.Fragment>
                      );
                    })}

                    <tr className="text-center font-semibold">
                      {showDetails && <td className="border p-2"></td>}
                      <td className="border p-2 text-right">
                        <span className="text-amber-700 dark:text-amber-300">
                          {family.label} Subtotal:
                        </span>
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.qty)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.avg)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.amount)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.rqty)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.ramt)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.nqty)}
                      </td>
                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.namt)}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}

              <tr className="text-center font-bold">
                {showDetails && <td className="border p-2"></td>}
                <td className="border p-2"></td>
                <td className="border p-2 text-right text-success-700 dark:text-success-500">
                  Group Total:
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.qty)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.avg)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.amount)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.rqty)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.ramt)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.nqty)}
                </td>
                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(group.subtotal.namt)}
                </td>
              </tr>
            </React.Fragment>
          );
        })}

        {showGrandTotal && (
          <tr className="text-center font-bold">
            <td className="border p-2" colSpan={showDetails ? 4 : 3}></td>
            <td className="border p-2 text-right text-success-700 dark:text-success-500">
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
  );

  return (
    <div className="mb-6 overflow-x-auto rounded border">
      <div className="border-b px-4 py-2 text-sm font-semibold">
        {title || "Grouped Summary"}
      </div>

      {groupProductFamily ? renderProductFamilyTable() : renderStandardTable()}
    </div>
  );
}
