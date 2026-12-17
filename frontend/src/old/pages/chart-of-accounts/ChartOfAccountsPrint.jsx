import React, { useMemo } from "react";

const DEFAULT_META = {
  companyName: "Axes Business",
  title: "Chart of Accounts",
  subtitle: "Assets, Liabilities and Revenue Ledger",
  currency: "৳",
};

const formatAmount = (value, currency = "৳") => {
  const number = Number(value ?? 0);
  const isNegative = number < 0;

  const formatted = Math.abs(number).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return isNegative ? `(${currency}${formatted})` : `${currency}${formatted}`;
};

const formatDisplayDate = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
};

/*
 * Supports both:
 *
 * 1. Already-built tree:
 *    { id, name, d, c, b, depth, children }
 *
 * 2. Raw tree:
 *    { name, d, c, children }
 *
 * Parent totals are recalculated from children.
 */
const prepareAccountTree = (nodes = [], depth = 0, parentKey = "account") => {
  if (!Array.isArray(nodes)) {
    return [];
  }

  return nodes.map((node, index) => {
    const nodeKey =
      node.id ??
      `${parentKey}-${index}-${String(node.name ?? "account")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`;

    const children = prepareAccountTree(
      node.children ?? [],
      depth + 1,
      nodeKey,
    );

    const hasChildren = children.length > 0;

    const debit = hasChildren
      ? children.reduce((sum, child) => sum + Number(child.d ?? 0), 0)
      : Number(node.d ?? node.debit ?? 0);

    const credit = hasChildren
      ? children.reduce((sum, child) => sum + Number(child.c ?? 0), 0)
      : Number(node.c ?? node.credit ?? 0);

    return {
      ...node,
      id: nodeKey,
      name: node.name ?? node.label ?? "Unnamed Account",
      depth,
      d: debit,
      c: credit,
      b: debit - credit,
      children: hasChildren ? children : null,
    };
  });
};

const removeZeroAccounts = (nodes = []) => {
  return nodes.reduce((result, node) => {
    const children = node.children?.length
      ? removeZeroAccounts(node.children)
      : [];

    const hasValue =
      Math.abs(Number(node.d ?? 0)) > 0.0001 ||
      Math.abs(Number(node.c ?? 0)) > 0.0001 ||
      Math.abs(Number(node.b ?? 0)) > 0.0001;

    if (hasValue || children.length > 0) {
      result.push({
        ...node,
        children: children.length > 0 ? children : null,
      });
    }

    return result;
  }, []);
};

export default function ChartOfAccountsPrint({
  data = [],
  totals,

  companyName = DEFAULT_META.companyName,
  title = DEFAULT_META.title,
  subtitle = DEFAULT_META.subtitle,
  currency = DEFAULT_META.currency,

  reportDate,
  hideZero = false,
}) {
  const preparedData = useMemo(() => {
    const tree = prepareAccountTree(data);

    return hideZero ? removeZeroAccounts(tree) : tree;
  }, [data, hideZero]);

  const calculatedTotals = useMemo(() => {
    return preparedData.reduce(
      (result, node) => {
        result.d += Number(node.d ?? 0);
        result.c += Number(node.c ?? 0);
        result.b += Number(node.b ?? 0);

        return result;
      },
      {
        d: 0,
        c: 0,
        b: 0,
      },
    );
  }, [preparedData]);

  const finalTotals = {
    d: Number(totals?.d ?? calculatedTotals.d),
    c: Number(totals?.c ?? calculatedTotals.c),
    b: Number(
      totals?.b ??
        Number(totals?.d ?? calculatedTotals.d) -
          Number(totals?.c ?? calculatedTotals.c),
    ),
  };

  const renderRows = (nodes = [], depth = 0) => {
    if (!Array.isArray(nodes)) {
      return null;
    }

    return nodes.map((node) => {
      const hasChildren =
        Array.isArray(node.children) && node.children.length > 0;

      const isTopLevel = depth === 0;

      return (
        <React.Fragment key={node.id}>
          <tr
            className={`border-black border-b bg-white ${
              isTopLevel
                ? "border-t-2 font-bold uppercase"
                : hasChildren
                  ? "font-semibold"
                  : ""
            }`}
          >
            <td
              className="border-black text-black border-r px-2 py-1 text-left text-[10px]"
              style={{
                paddingLeft: `${depth * 16 + 8}px`,
              }}
            >
              {node.code ? (
                <span className="font-semibold">{node.code}: </span>
              ) : null}

              {node.name}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(node.d, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(node.c, currency)}
            </td>

            <td
              className={`px-2 py-1 text-right text-[10px] font-semibold tabular-nums ${
                Number(node.b) < 0 ? "text-black" : "text-black"
              }`}
            >
              {formatAmount(node.b, currency)}
            </td>
          </tr>

          {hasChildren ? renderRows(node.children, depth + 1) : null}
        </React.Fragment>
      );
    });
  };

  return (
    <div className="text-black bg-white p-4">
      {/* Report heading */}
      <div className="mb-4 text-center">
        <h1 className="text-black text-lg font-bold">{companyName}</h1>

        <h2 className="text-black mt-1 text-sm font-bold uppercase">{title}</h2>

        {subtitle ? (
          <p className="text-black mt-1 text-xs">{subtitle}</p>
        ) : null}

        {reportDate ? (
          <p className="text-black mt-1 text-xs">
            As on {formatDisplayDate(reportDate)}
          </p>
        ) : null}

        <p className="text-black mt-1 text-[10px]">
          All amounts are shown in {currency}
        </p>
      </div>

      {/* Accounts table */}
      <table className="border-black w-full table-fixed border-collapse border bg-white">
        <colgroup>
          <col style={{ width: "52%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "16%" }} />
        </colgroup>

        <thead>
          <tr className="border-black border-b-2 bg-white">
            <th className="border-black text-black border-r px-2 py-2 text-left text-[10px] font-bold uppercase">
              Account Head
            </th>

            <th className="border-black text-black border-r px-2 py-2 text-right text-[10px] font-bold uppercase">
              Debit
            </th>

            <th className="border-black text-black border-r px-2 py-2 text-right text-[10px] font-bold uppercase">
              Credit
            </th>

            <th className="text-black px-2 py-2 text-right text-[10px] font-bold uppercase">
              Balance
            </th>
          </tr>
        </thead>

        <tbody>
          {preparedData.length > 0 ? (
            renderRows(preparedData)
          ) : (
            <tr>
              <td
                colSpan={4}
                className="text-black px-2 py-8 text-center text-xs"
              >
                No chart of accounts data found
              </td>
            </tr>
          )}
        </tbody>

        <tfoot>
          <tr className="border-black border-t-2 bg-white font-bold">
            <td className="border-black text-black border-r px-2 py-2 text-right text-[10px] uppercase">
              Grand Total
            </td>

            <td className="border-black text-black border-r px-2 py-2 text-right text-[10px] tabular-nums">
              {formatAmount(finalTotals.d, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-2 text-right text-[10px] tabular-nums">
              {formatAmount(finalTotals.c, currency)}
            </td>

            <td className="text-black px-2 py-2 text-right text-[10px] tabular-nums">
              {formatAmount(finalTotals.b, currency)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Balance explanation */}
      <div className="border-black text-black mt-3 border px-3 py-2 text-[10px]">
        <div className="flex items-center justify-between">
          <span>Net Balance</span>

          <span className="font-bold">
            {formatAmount(finalTotals.b, currency)}
          </span>
        </div>

        <div className="mt-1 text-right text-[9px]">
          Balance = Debit − Credit
        </div>
      </div>

      {/* Signature section */}
      <div className="text-black mt-12 grid grid-cols-3 gap-10 text-center text-[10px]">
        <div>
          <div className="border-black border-t pt-1">Prepared By</div>
        </div>

        <div>
          <div className="border-black border-t pt-1">Checked By</div>
        </div>

        <div>
          <div className="border-black border-t pt-1">Authorized By</div>
        </div>
      </div>
    </div>
  );
}
