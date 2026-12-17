import React from "react";

const REPORT_META = {
  companyName: "Nova Retail Trading Co.",
  currency: "৳",
};

const fmt = (value, currency = "৳") => {
  const number = Number(value ?? 0);
  const neg = number < 0;

  const abs = Math.abs(number).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return neg ? `(${currency}${abs})` : `${currency}${abs}`;
};

const formatDisplayDate = (isoDate) => {
  if (!isoDate) return "";

  const d = new Date(`${isoDate}T00:00:00`);

  if (Number.isNaN(d.getTime())) {
    return isoDate;
  }

  return d
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
};

export default function BalanceSheetPrint({
  assets = [],
  liabilities = [],
  equity = [],
  totalAssets = { opening: 0, change: 0 },
  totalLiabilities = { opening: 0, change: 0 },
  totalEquity = { opening: 0, change: 0 },
  totalLiabEquity = 0,
  fromDate,
  toDate,
}) {
  const renderRows = (nodes = [], depth = 0) => {
    if (!Array.isArray(nodes)) {
      return null;
    }

    return nodes.map((node) => (
      <React.Fragment key={node.id}>
        <tr className="border-black border-b">
          <td
            className="text-black px-2 py-1 text-left text-xs"
            style={{
              paddingLeft: `${depth * 16 + 8}px`,
            }}
          >
            {node.label}
          </td>

          <td className="text-black px-2 py-1 text-right text-xs">
            {fmt(node.opening, REPORT_META.currency)}
          </td>

          <td className="text-black px-2 py-1 text-right text-xs">
            {fmt(node.change, REPORT_META.currency)}
          </td>

          <td className="text-black px-2 py-1 text-right text-xs font-semibold">
            {fmt(node.closing, REPORT_META.currency)}
          </td>
        </tr>

        {Array.isArray(node.children) && node.children.length > 0
          ? renderRows(node.children, depth + 1)
          : null}
      </React.Fragment>
    ));
  };

  const PrintSection = ({ title, nodes = [], totals }) => {
    const opening = Number(totals?.opening ?? 0);
    const change = Number(totals?.change ?? 0);
    const closing = opening + change;

    return (
      <div className="mb-4">
        <h3 className="border-black text-black border bg-white px-2 py-1 text-sm font-bold uppercase">
          {title}
        </h3>

        <table className="border-black w-full border-collapse border bg-white">
          <thead>
            <tr className="border-black border-b bg-white">
              <th className="border-black text-black border-r px-2 py-1 text-left text-xs">
                Account
              </th>

              <th className="border-black text-black border-r px-2 py-1 text-right text-xs">
                Opening
              </th>

              <th className="border-black text-black border-r px-2 py-1 text-right text-xs">
                During Period
              </th>

              <th className="text-black px-2 py-1 text-right text-xs">
                Closing
              </th>
            </tr>
          </thead>

          <tbody>{renderRows(nodes)}</tbody>

          <tfoot>
            <tr className="border-black border-t-2 bg-white font-bold">
              <td className="text-black px-2 py-1 text-xs">Total {title}</td>

              <td className="text-black px-2 py-1 text-right text-xs">
                {fmt(opening, REPORT_META.currency)}
              </td>

              <td className="text-black px-2 py-1 text-right text-xs">
                {fmt(change, REPORT_META.currency)}
              </td>

              <td className="text-black px-2 py-1 text-right text-xs">
                {fmt(closing, REPORT_META.currency)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  return (
    <div className="bg-white p-4">
      <div className="mb-4 text-center">
        <h2 className="text-black text-lg font-bold">
          {REPORT_META.companyName}
        </h2>

        <p className="text-black text-sm">
          Balance Sheet from {formatDisplayDate(fromDate)} to{" "}
          {formatDisplayDate(toDate)}
        </p>
      </div>

      <PrintSection title="Assets" nodes={assets} totals={totalAssets} />

      <PrintSection
        title="Liabilities"
        nodes={liabilities}
        totals={totalLiabilities}
      />

      <PrintSection title="Equity" nodes={equity} totals={totalEquity} />

      <div className="border-black mt-4 border-t-2 bg-white font-bold">
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className="text-black px-2 py-1 text-xs">
                Total Liabilities &amp; Equity
              </td>

              <td className="text-black px-2 py-1 text-right text-xs">
                {fmt(totalLiabEquity, REPORT_META.currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
