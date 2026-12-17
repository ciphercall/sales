const n = (value) => Number(value || 0);
const getProductFamily = (productName) => {
  const original = String(productName || "").trim();

  // Remove grade/size text inside brackets so variants such as
  // "White Egg (A Grade)" and "White Egg (B Grade)" stay together.
  const cleaned = original
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(?:a|b|c)\s*grade\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const normalized = cleaned.toLowerCase();

  const knownTypes = [
    { terms: ["hatching egg", "hatch egg"], label: "Hatching Egg", order: 1 },
    { terms: ["commercial egg"], label: "Commercial Egg", order: 2 },
    { terms: ["table egg"], label: "Table Egg", order: 3 },
    { terms: ["fertile egg"], label: "Fertile Egg", order: 4 },
    { terms: ["cull egg"], label: "Cull Egg", order: 5 },
    { terms: ["cracked egg", "crack egg"], label: "Cracked Egg", order: 6 },
    { terms: ["broken egg"], label: "Broken Egg", order: 7 },
    { terms: ["dirty egg"], label: "Dirty Egg", order: 8 },
  ];

  const matchedType = knownTypes.find((type) =>
    type.terms.some((term) => normalized.includes(term)),
  );

  if (matchedType) {
    return {
      key: matchedType.label.toLowerCase().replace(/\s+/g, "-"),
      label: matchedType.label,
      order: matchedType.order,
    };
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const eggIndex = words.findIndex((word) =>
    word.toLowerCase().includes("egg"),
  );

  // Keep the words up to "Egg" as the product type:
  // "Brown Egg Large" -> "Brown Egg".
  const label =
    eggIndex >= 0
      ? words.slice(0, eggIndex + 1).join(" ")
      : words[0] || "Other";

  return {
    key: `other-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    label,
    order: 100,
  };
};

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

export function buildEggGroups(
  rows,
  groupBy,
  returnsByProduct = {},
  returnsByGroupAndProduct = {},
) {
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

      groupKey = rawGroupValue != null ? String(rawGroupValue) : "__UNKNOWN__";
      groupLabel =
        row?.[groupBy.labelKey] ||
        row?.employeeName ||
        row?.employeename ||
        row?.spname ||
        (rawGroupValue != null ? String(rawGroupValue) : "Unknown");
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
}
