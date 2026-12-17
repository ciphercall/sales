import React from "react";

const DEFAULT_META = {
  companyName: "Axes Business",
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

const formatDisplayDate = (isoDate) => {
  if (!isoDate) return "";

  const date = new Date(`${isoDate}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return date
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
};

export default function AccountTrialBalancePrint({
  data = [],
  companyName = DEFAULT_META.companyName,
  currency = DEFAULT_META.currency,

  fromDate,
  toDate,

  totalBeginning = 0,
  totalDebit = 0,
  totalCredit = 0,
  totalNet,
  totalEnding,
  mismatch,
}) {
  /*
   * Fallback calculations are included so the component
   * will still work when totalNet, totalEnding or mismatch
   * are not explicitly passed.
   */
  const calculatedNet =
    totalNet !== undefined
      ? Number(totalNet)
      : Number(totalDebit) - Number(totalCredit);

  const calculatedEnding =
    totalEnding !== undefined
      ? Number(totalEnding)
      : Number(totalBeginning) + calculatedNet;

  const calculatedMismatch =
    mismatch !== undefined
      ? Number(mismatch)
      : Number(totalDebit) - Number(totalCredit);

  const isBalanced = Math.abs(calculatedMismatch) < 0.005;

  const renderRows = (nodes = [], depth = 0) => {
    if (!Array.isArray(nodes)) {
      return null;
    }

    return nodes.map((node) => {
      const hasChildren =
        Array.isArray(node.children) && node.children.length > 0;

      const beginning = Number(node.beginning ?? 0);
      const debit = Number(node.debit ?? 0);
      const credit = Number(node.credit ?? 0);

      const net = node.net !== undefined ? Number(node.net) : debit - credit;

      const ending =
        node.ending !== undefined ? Number(node.ending) : beginning + net;

      return (
        <React.Fragment key={node.id}>
          <tr
            className={`border-black border-b ${
              hasChildren ? "font-semibold" : ""
            }`}
          >
            <td
              className="border-black text-black border-r px-2 py-1 text-left text-[10px]"
              style={{
                paddingLeft: `${depth * 14 + 8}px`,
              }}
            >
              {node.code ? (
                <span className="font-medium">{node.code}: </span>
              ) : null}

              {node.label}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(beginning, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(debit, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(credit, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(net, currency)}
            </td>

            <td className="text-black px-2 py-1 text-right text-[10px] font-semibold tabular-nums">
              {formatAmount(ending, currency)}
            </td>
          </tr>

          {hasChildren ? renderRows(node.children, depth + 1) : null}
        </React.Fragment>
      );
    });
  };

  return (
    <div className="text-black bg-white">
      {/* Company and report heading */}
      <div className="mb-4 text-center">
        <h1 className="text-black text-lg font-bold">{companyName}</h1>

        <h2 className="text-black mt-1 text-sm font-bold uppercase">
          Trial Balance
        </h2>

        <p className="text-black mt-1 text-xs">
          From {formatDisplayDate(fromDate)} to {formatDisplayDate(toDate)}
        </p>

        <p className="text-black mt-1 text-[10px]">
          All amounts are shown in {currency}
        </p>
      </div>

      {/* Trial balance table */}
      <table className="border-black w-full table-fixed border-collapse border bg-white">
        <colgroup>
          <col style={{ width: "31%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "15%" }} />
        </colgroup>

        <thead>
          <tr className="border-black border-b bg-white">
            <th
              rowSpan={3}
              className="border-black text-black border-r px-2 py-1 text-left text-[10px] font-bold"
            >
              Head of Accounts
            </th>

            <th
              rowSpan={3}
              className="border-black text-black border-r px-2 py-1 text-right text-[10px] font-bold"
            >
              Beginning Balance
              <div className="mt-1 text-[9px] font-normal">
                {formatDisplayDate(fromDate)}
              </div>
            </th>

            <th
              colSpan={3}
              className="border-black text-black border-b border-r px-2 py-1 text-center text-[10px] font-bold"
            >
              During the Period
            </th>

            <th
              rowSpan={3}
              className="text-black px-2 py-1 text-right text-[10px] font-bold"
            >
              Ending Balance
              <div className="mt-1 text-[9px] font-normal">
                {formatDisplayDate(toDate)}
              </div>
            </th>
          </tr>

          <tr className="border-black border-b bg-white">
            <th
              colSpan={3}
              className="border-black text-black border-r px-2 py-1 text-center text-[9px] font-normal"
            >
              From {formatDisplayDate(fromDate)} to {formatDisplayDate(toDate)}
            </th>
          </tr>

          <tr className="border-black border-b-2 bg-white">
            <th className="border-black text-black border-r px-2 py-1 text-right text-[10px] font-bold">
              Debit
            </th>

            <th className="border-black text-black border-r px-2 py-1 text-right text-[10px] font-bold">
              Credit
            </th>

            <th className="border-black text-black border-r px-2 py-1 text-right text-[10px] font-bold">
              Net Activity
            </th>
          </tr>
        </thead>

        <tbody>
          {data.length > 0 ? (
            renderRows(data)
          ) : (
            <tr>
              <td
                colSpan={6}
                className="text-black px-2 py-6 text-center text-xs"
              >
                No trial balance data found
              </td>
            </tr>
          )}
        </tbody>

        <tfoot>
          <tr className="border-black border-t-2 bg-white font-bold">
            <td className="border-black text-black border-r px-2 py-1 text-[10px]">
              Grand Total
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(totalBeginning, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(totalDebit, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(totalCredit, currency)}
            </td>

            <td className="border-black text-black border-r px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(calculatedNet, currency)}
            </td>

            <td className="text-black px-2 py-1 text-right text-[10px] tabular-nums">
              {formatAmount(calculatedEnding, currency)}
            </td>
          </tr>

          <tr className="border-black border-t bg-white font-bold">
            <td
              colSpan={4}
              className="border-black text-black border-r px-2 py-1 text-[10px]"
            >
              Debit/Credit Mismatch
            </td>

            <td
              colSpan={2}
              className="text-black px-2 py-1 text-right text-[10px] tabular-nums"
            >
              {formatAmount(calculatedMismatch, currency)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Balance status */}
      <div className="border-black text-black mt-3 border px-3 py-2 text-center text-[10px] font-bold">
        {isBalanced
          ? "Books are balanced — Total Debit equals Total Credit"
          : "Mismatch detected — Total Debit does not equal Total Credit"}
      </div>

      {/* Signature area */}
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
