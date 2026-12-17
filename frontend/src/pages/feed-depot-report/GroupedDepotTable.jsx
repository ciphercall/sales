import React, { useEffect, useMemo, useState } from "react";

import dayjs from "dayjs";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";

export default function GroupedDepotTable({
  rows = [],

  groupBy,

  title,

  returnsByProduct = {},

  returnsByGroupAndProduct = {},

  returnsByPBDS = {},

  groupProductFamily = false,

  showDetails = false,

  showGrandTotal = false,

  grandOverride = null,
}) {
  const [openRows, setOpenRows] = useState({});

  // Detail rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  // Depot group labels keep the code too, e.g. "Savar (501)".
  const groupLabelText = (group) =>
    groupBy?.key === "salesPointId"
      ? sectorText({ salesPointId: group.key }, group.label, group.label || "")
      : group.label;

  const n = (v) => Number(v || 0);

  const f = (v) => n(v).toFixed(2);

  // This helper only controls the visual Product Type grouping.

  // Existing Qty/Amount/Return/Net calculations stay unchanged.

  const getProductFamily = (productName) => {
    const original = String(productName || "").trim();

    const cleaned = original

      .replace(/\([^)]*\)/g, " ")

      .replace(/\s+/g, " ")

      .trim();

    const normalized = cleaned.toLowerCase();

    const knownTypes = [
      { terms: ["broiler"], label: "Broiler", order: 1 },

      { terms: ["layer"], label: "Layer", order: 2 },

      { terms: ["sonali"], label: "Sonali", order: 3 },

      { terms: ["cock"], label: "Cock", order: 4 },

      { terms: ["duck"], label: "Duck", order: 5 },

      { terms: ["quail"], label: "Quail", order: 6 },

      { terms: ["turkey"], label: "Turkey", order: 7 },

      {
        terms: ["dairy", "milk cow"],

        label: "Dairy",

        order: 8,
      },

      {
        terms: ["fattening", "beef"],

        label: "Cattle Fattening",

        order: 9,
      },

      { terms: ["cattle", "cow"], label: "Cattle", order: 10 },

      {
        terms: ["fish", "aqua", "floating", "sinking"],

        label: "Fish / Aqua",

        order: 11,
      },

      { terms: ["poultry"], label: "Poultry", order: 12 },
    ];

    const matched = knownTypes.find((type) =>
      type.terms.some((term) => normalized.includes(term)),
    );

    if (matched) {
      return {
        key: matched.label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),

        label: matched.label,

        order: matched.order,
      };
    }

    const words = cleaned.split(/\s+/).filter(Boolean);

    const label = words[0] || "Other";

    return {
      key: `other-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,

      label,

      order: 100,
    };
  };

  const pbdsKey = (obj) => {
    const productId = String(obj?.productId ?? obj?.product_id ?? "");

    const dealerId = String(obj?.dealerId ?? obj?.dealer_id ?? "");

    const salesPerson = String(obj?.salesPerson ?? obj?.sales_person ?? "");

    const salesPointId = String(obj?.salesPointId ?? obj?.sales_point_id ?? "");

    const rawDate = obj?.invoice_date ?? obj?.invoiceDate ?? "";

    const invoiceDate = rawDate ? dayjs(rawDate).format("YYYY-MM-DD") : "";

    return `${productId}::${dealerId}::${salesPointId}::${salesPerson}::${invoiceDate}`;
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
    const qty = products.reduce((s, x) => s + x.qty, 0);

    const amount = products.reduce((s, x) => s + x.amount, 0);

    const rqty = products.reduce((s, x) => s + x.rqty, 0);

    const ramt = products.reduce((s, x) => s + x.ramt, 0);

    ////

    const minPrices = products

      .map((x) => x.minPrice)

      .filter((v) => v != null && Number.isFinite(Number(v)))

      .map(Number);

    const maxPrices = products

      .map((x) => x.maxPrice)

      .filter((v) => v != null && Number.isFinite(Number(v)))

      .map(Number);

    ////

    return {
      qty,

      minPrice: minPrices.length ? Math.min(...minPrices) : null,

      avg: qty > 0 ? amount / qty : 0,

      maxPrice: maxPrices.length ? Math.max(...maxPrices) : null,

      amount,

      rqty,

      ramt,

      nqty: qty - rqty,

      namt: amount - ramt,
    };
  };

  const groups = useMemo(() => {
    const map = new Map();

    rows.forEach((r) => {
      let gKey;

      let gLabel;

      if (groupBy?.key === "__all__") {
        gKey = "__ALL_FILTERED_DATA__";

        gLabel = "All Selected Data";
      } else {
        const keyRaw = r?.[groupBy.key];

        if (keyRaw === null || keyRaw === undefined || keyRaw === "") return;

        gKey = String(keyRaw);

        gLabel =
          r?.[groupBy.labelKey] || r?.spLabel || r?.spname || String(keyRaw);
      }

      if (!map.has(gKey)) {
        map.set(gKey, {
          key: gKey,

          label: gLabel,

          products: new Map(),
        });
      }

      const g = map.get(gKey);

      const productId = String(r.productId ?? r.product_id ?? "");

      const pname = r.productname || "(No product)";

      if (!g.products.has(productId)) {
        g.products.set(productId, {
          name: pname,

          qty: 0,

          amount: 0,

          details: [],
        });
      }

      const p = g.products.get(productId);

      p.qty += n(r.total_bag_qty);

      p.amount += n(r.total_amount);

      p.details.push(r);
    });

    // Preserve the old orphan-return behavior for real primary groups.

    if (groupBy?.key !== "productId" && groupBy?.key !== "__all__") {
      Object.entries(returnsByGroupAndProduct || {}).forEach(
        ([gKey, byProd]) => {
          if (!gKey) return;

          if (!map.has(gKey)) {
            map.set(gKey, {
              key: gKey,

              label: "",

              products: new Map(),
            });
          }

          const g = map.get(gKey);

          Object.keys(byProd || {}).forEach((productId) => {
            if (!g.products.has(productId)) {
              g.products.set(productId, {
                name: "(Unknown Product)",

                qty: 0,

                amount: 0,

                details: [],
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

          if (["productId", "__all__"].includes(groupBy?.key)) {
            ret = returnsByProduct[productId] || ret;
          } else if (returnsByGroupAndProduct?.[g.key]?.[productId]) {
            ret = returnsByGroupAndProduct[g.key][productId];
          }

          // const avg = p.qty > 0 ? p.amount / p.qty : 0;

          // const family = getProductFamily(p.name);

          ////

          const avg = p.qty > 0 ? p.amount / p.qty : 0;

          // Product-wise Min & Max Sale Price

          const prices = (p.details || [])

            .filter((d) => Number(d.total_bag_qty) > 0)

            .map((d) => d.salePrice ?? d.sale_price)

            .filter((v) => v !== null && v !== undefined && v !== "")

            .map(Number)

            .filter(Number.isFinite);

          const minPrice = prices.length ? Math.min(...prices) : null;

          const maxPrice = prices.length ? Math.max(...prices) : null;

          const family = getProductFamily(p.name);

          ////

          return {
            productId,

            productname: p.name,

            familyKey: family.key,

            familyLabel: family.label,

            familyOrder: family.order,

            qty: p.qty,

            amount: p.amount,

            minPrice, // NEW

            avg,

            maxPrice, // NEW

            rqty: n(ret.qty),

            ramt: n(ret.amount),

            nqty: p.qty - n(ret.qty),

            namt: p.amount - n(ret.amount),

            details: p.details || [],
          };
        },
      );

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
          (a, b) =>
            Number(a.order || 1000) - Number(b.order || 1000) ||
            String(a.label).localeCompare(String(b.label)),
        )

        .map((family) => ({
          ...family,

          subtotal: calculateSubtotal(family.products),
        }));

      return {
        ...g,

        products,

        families,

        subtotal: calculateSubtotal(products),
      };
    });

    result = result.filter((g) => g.key !== "__UNKNOWN__");

    return result;
  }, [rows, groupBy, returnsByProduct, returnsByGroupAndProduct]);

  const grand = useMemo(() => {
    //if (grandOverride) return grandOverride;

    const g = {
      qty: 0,

      amount: 0,

      rqty: 0,

      ramt: 0,

      nqty: 0,

      namt: 0,

      avg: 0,

      minPrice: null,

      maxPrice: null,
    };

    groups.forEach((x) => {
      g.qty += x.subtotal.qty;

      g.amount += x.subtotal.amount;

      g.rqty += x.subtotal.rqty;

      g.ramt += x.subtotal.ramt;

      g.nqty += x.subtotal.nqty;

      g.namt += x.subtotal.namt;

      ////

      if (x.subtotal.minPrice != null) {
        g.minPrice =
          g.minPrice == null
            ? x.subtotal.minPrice
            : Math.min(g.minPrice, x.subtotal.minPrice);
      }

      if (x.subtotal.maxPrice != null) {
        g.maxPrice =
          g.maxPrice == null
            ? x.subtotal.maxPrice
            : Math.max(g.maxPrice, x.subtotal.maxPrice);
      }

      ////
    });

    g.avg = g.qty > 0 ? g.amount / g.qty : 0;

    //return g;

    ////

    return grandOverride
      ? {
          ...grandOverride,

          minPrice: g.minPrice,

          maxPrice: g.maxPrice,
        }
      : g;

    ////
  }, [groups, grandOverride]);

  if (!rows?.length) return null;

  const renderDetailsRow = ({ groupItem, product }) => {
    const openKey = getOpenKey(groupItem.key, product.productId);

    const isOpen = showDetails && !!openRows[openKey];

    if (!showDetails || !isOpen) return null;

    return (
      <tr key={`${openKey}-details`}>
        <td className="border p-0"></td>

        <td className="border p-0" colSpan={10}>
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
                      <th className="border p-2">Depot</th>

                      <th className="border p-2">Dealer</th>

                      <th className="border p-2">Product</th>

                      <th className="border p-2">Sale Date</th>

                      <th className="border p-2">SP</th>

                      <th className="border p-2">Qty (bags)</th>

                      <th className="border p-2">Sale P</th>

                      <th className="border p-2">Amt</th>

                      <th className="border p-2">Return (bags)</th>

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
                          key={`${openKey}-${detailIndex}`}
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
                            {detail.invoice_date || detail.invoiceDate
                              ? dayjs(
                                  detail.invoice_date || detail.invoiceDate,
                                ).format("DD/MM/YYYY")
                              : "—"}
                          </td>

                          <td className="border p-2">
                            {detail.spLabel || detail.spname || "N/A"}
                          </td>

                          <td className="border p-2">
                            {f(detail.total_bag_qty)}
                          </td>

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

          <th className="border p-2">Qty (bags)</th>

          <th className="border p-2">Min Price</th>

          <th className="border p-2">Avg Price</th>

          <th className="border p-2">Max Price</th>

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

                  details: [],
                },
              ];

          const expandedRows = showDetails
            ? items.reduce((count, product) => {
                const key = getOpenKey(g.key, product.productId);

                return count + (openRows[key] ? 1 : 0);
              }, 0)
            : 0;

          const rowSpan = items.length + expandedRows + 1;

          return (
            <React.Fragment key={g.key}>
              {items.map((product, productIndex) => {
                const openKey = getOpenKey(g.key, product.productId);

                const isOpen = showDetails && !!openRows[openKey];

                const showGroupCells = productIndex === 0;

                return (
                  <React.Fragment
                    key={`${g.key}-${product.productId}-${productIndex}`}
                  >
                    <tr className="text-center">
                      {showDetails && (
                        <td className="w-10 border p-0">
                          <button
                            type="button"
                            onClick={() => toggleRow(g.key, product.productId)}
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
                            {gi + 1}
                          </td>

                          <td
                            className="w-72 border p-2 text-left align-top font-semibold md:w-96"
                            rowSpan={rowSpan}
                          >
                            {groupLabelText(g)}
                          </td>
                        </>
                      )}

                      <td className="border p-2 text-left">
                        <span className="block max-w-[16rem] truncate md:max-w-[18rem]">
                          {product.productname}
                        </span>
                      </td>

                      <td className="border p-2">{f(product.qty)}</td>

                      <td className="border p-2">
                        {product.minPrice == null ? "—" : f(product.minPrice)}
                      </td>

                      <td className="border p-2">{f(product.avg)}</td>

                      <td className="border p-2">
                        {product.maxPrice == null ? "—" : f(product.maxPrice)}
                      </td>

                      <td className="border p-2">{f(product.amount)}</td>

                      <td className="border p-2">{f(product.rqty)}</td>

                      <td className="border p-2">{f(product.ramt)}</td>

                      <td className="border p-2">{f(product.nqty)}</td>

                      <td className="border p-2">{f(product.namt)}</td>
                    </tr>

                    {renderDetailsRow({ groupItem: g, product })}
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
                  {f(g.subtotal.qty)}
                </td>

                <td className="border p-2">
                  {g.subtotal.minPrice == null ? "—" : f(g.subtotal.minPrice)}
                </td>

                <td className="border p-2 text-amber-700 dark:text-amber-300">
                  {f(g.subtotal.avg)}
                </td>

                <td className="border p-2">
                  {g.subtotal.maxPrice == null ? "—" : f(g.subtotal.maxPrice)}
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
            <td className="border p-2" colSpan={showDetails ? 3 : 2}></td>

            <td className="border p-2 text-right text-success-700 dark:text-success-500">
              Total:
            </td>

            <td className="border p-2 text-success-700 dark:text-success-500">
              {f(grand.qty)}
            </td>

            <td className="border p-2">
              {grand.minPrice == null ? "—" : f(grand.minPrice)}
            </td>

            <td className="border p-2 text-success-700 dark:text-success-500">
              {f(grand.avg)}
            </td>

            <td className="border p-2">
              {grand.maxPrice == null ? "—" : f(grand.maxPrice)}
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

          <th className="w-36 border p-2">Product Type</th>

          <th className="w-64 border p-2">Product</th>

          <th className="border p-2">Qty (bags)</th>

          <th className="border p-2">Min Price</th>

          <th className="border p-2">Avg Price</th>

          <th className="border p-2">Max Price</th>

          <th className="border p-2">Amount</th>

          <th className="border p-2">Return (bags)</th>

          <th className="border p-2">Return Amt</th>

          <th className="border p-2">Net (bags)</th>

          <th className="border p-2">Net Amount</th>
        </tr>
      </thead>

      <tbody>
        {groups.map((g, gi) => {
          const familyRowSpans = g.families.map((family) => {
            const expandedRows = showDetails
              ? family.products.reduce((count, product) => {
                  const key = getOpenKey(g.key, product.productId);

                  return count + (openRows[key] ? 1 : 0);
                }, 0)
              : 0;

            return family.products.length + expandedRows + 1;
          });

          const groupRowSpan =
            familyRowSpans.reduce((sum, value) => sum + value, 0) + 1;

          return (
            <React.Fragment key={g.key}>
              {g.families.map((family, familyIndex) => {
                const familyRowSpan = familyRowSpans[familyIndex];

                return (
                  <React.Fragment key={`${g.key}-${family.key}`}>
                    {family.products.map((product, productIndex) => {
                      const openKey = getOpenKey(g.key, product.productId);

                      const isOpen = showDetails && !!openRows[openKey];

                      const showGroup = familyIndex === 0 && productIndex === 0;

                      const showFamily = productIndex === 0;

                      return (
                        <React.Fragment
                          key={`${g.key}-${family.key}-${product.productId}`}
                        >
                          <tr className="text-center">
                            {showDetails && (
                              <td className="w-10 border p-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleRow(g.key, product.productId)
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

                            {showGroup && (
                              <>
                                <td
                                  className="border p-2 align-top"
                                  rowSpan={groupRowSpan}
                                >
                                  {gi + 1}
                                </td>

                                <td
                                  className="w-72 border p-2 text-left align-top font-semibold md:w-96"
                                  rowSpan={groupRowSpan}
                                >
                                  {groupLabelText(g)}
                                </td>
                              </>
                            )}

                            {showFamily && (
                              <td
                                className="border p-2 text-left align-top font-semibold"
                                rowSpan={familyRowSpan}
                              >
                                {family.label}
                              </td>
                            )}

                            <td className="border p-2 text-left">
                              {product.productname}
                            </td>

                            <td className="border p-2">{f(product.qty)}</td>

                            <td className="border p-2">
                              {product.minPrice == null
                                ? "—"
                                : f(product.minPrice)}
                            </td>

                            <td className="border p-2">{f(product.avg)}</td>

                            <td className="border p-2">
                              {product.maxPrice == null
                                ? "—"
                                : f(product.maxPrice)}
                            </td>

                            <td className="border p-2">{f(product.amount)}</td>

                            <td className="border p-2">{f(product.rqty)}</td>

                            <td className="border p-2">{f(product.ramt)}</td>

                            <td className="border p-2">{f(product.nqty)}</td>

                            <td className="border p-2">{f(product.namt)}</td>
                          </tr>

                          {renderDetailsRow({ groupItem: g, product })}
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
                        {family.subtotal.minPrice == null
                          ? "—"
                          : f(family.subtotal.minPrice)}
                      </td>

                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {f(family.subtotal.avg)}
                      </td>

                      <td className="border p-2 text-amber-700 dark:text-amber-300">
                        {family.subtotal.maxPrice == null
                          ? "—"
                          : f(family.subtotal.maxPrice)}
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
                  {f(g.subtotal.qty)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {g.subtotal.minPrice == null ? "—" : f(g.subtotal.minPrice)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.avg)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {g.subtotal.maxPrice == null ? "—" : f(g.subtotal.maxPrice)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.amount)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.rqty)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.ramt)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.nqty)}
                </td>

                <td className="border p-2 text-success-700 dark:text-success-500">
                  {f(g.subtotal.namt)}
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
              {grand.minPrice == null ? "—" : f(grand.minPrice)}
            </td>

            <td className="border p-2 text-success-700 dark:text-success-500">
              {f(grand.avg)}
            </td>

            <td className="border p-2 text-success-700 dark:text-success-500">
              {grand.maxPrice == null ? "—" : f(grand.maxPrice)}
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
