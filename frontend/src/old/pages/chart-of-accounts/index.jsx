import React, { useState, useMemo } from "react";
import { ChevronRight, ChevronDown, Search } from "lucide-react";
import SimpleViewPrint from "@/old/components/printing/SimpleViewPrint.jsx";
import ChartOfAccountsPrint from "@/old/pages/chart-of-accounts/ChartOfAccountsPrint.jsx";
import { LabelField, TailwindDatePicker } from "@/old/components/ui/FromField.jsx";

/**
 * RAW LEDGER DATA
 * -----------------------------------------------------------------------
 * Only LEAF accounts carry real debit/credit figures. In the original
 * file, parent rows (Assets, Liabilities, Revenue, and several
 * sub-groups) had hand-typed debit/credit/balance numbers that didn't
 * match the sum of their own children (e.g. "Liabilities" showed the
 * exact figures that belonged to "Current Assets"). That's the bug.
 * Fix: parents no longer store numbers at all — every subtotal is
 * derived by walking the tree, so it can never drift from its children.
 */
const RAW_DATA = [
  {
    name: "Assets",
    section: "assets",
    children: [
      {
        name: "Non Current Assets",
        children: [
          {
            name: "Fixed Assets",
            children: [
              { name: "Service Tools & Equipment", d: 0, c: 0 },
              { name: "Furniture, Fixture & Interiors", d: 0, c: 0 },
            ],
          },
          { name: "Investments", d: 0, c: 0 },
          { name: "Advances, Deposits & Prepayment", d: 0, c: 0 },
          { name: "Intangible Assets", d: 0, c: 0 },
          { name: "Tangible Asset", d: 0, c: 0 },
          { name: "Other Non Current Assets", d: 0, c: 0 },
          {
            name: "Customer Previous Balance",
            children: [{ name: "Customer Opening Balance", d: 0, c: 0 }],
          },
        ],
      },
      {
        name: "Current Assets",
        children: [
          {
            name: "Cash In Hand",
            children: [
              { name: "Petty Cash", d: 15500, c: 0 },
              { name: "Cash", d: 2190, c: 16090 },
            ],
          },
          { name: "Cash At Bank", d: 0, c: 0 },
          {
            name: "Inventory",
            children: [
              { name: "Test Product", d: 220, c: 70 },
              { name: "Test 2", d: 210, c: 162 },
              { name: "Test 3", d: 150, c: 54 },
              { name: "Serial Product 1", d: 2500, c: 2500 },
            ],
          },
          {
            name: "Account Receivables",
            children: [{ name: "OLI ULLAH", d: 70, c: 100 }],
          },
          { name: "Other Current Assets", d: 0, c: 0 },
          {
            name: "Cash At Mobile Account",
            children: [{ name: "Bkash Payment - 01859590012", d: 0, c: 0 }],
          },
        ],
      },
    ],
  },
  {
    name: "Liabilities",
    section: "liabilities",
    children: [
      {
        name: "Non Current Liabilities",
        children: [
          { name: "Long Term Borrowings", d: 0, c: 0 },
          { name: "Institutional Borrowings", d: 0, c: 0 },
          { name: "Other Non Current Liabilities", d: 0, c: 0 },
          { name: "Bank & Over Draft", d: 0, c: 0 },
          { name: "Other Loan & Mortgage", d: 0, c: 0 },
        ],
      },
      {
        name: "Current Liabilities",
        children: [
          {
            name: "Account Payable",
            children: [
              { name: "Sundry Expenses", d: 0, c: 0 },
              { name: "Licences & Renewals", d: 0, c: 0 },
              { name: "Sales Commission", d: 0, c: 0 },
              { name: "Tips & Donations", d: 0, c: 0 },
              { name: "Personal Expenses", d: 0, c: 0 },
              { name: "Home Delivery", d: 0, c: 0 },
              { name: "Office Rent", d: 0, c: 0 },
              { name: "Labour & Transportation", d: 0, c: 0 },
              { name: "Entertainment", d: 0, c: 0 },
              { name: "Selling Expenses", d: 0, c: 0 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: "Revenue",
    section: "revenue",
    children: [
      {
        name: "Operating Revenue",
        children: [
          {
            name: "Goods Sales",
            children: [{ name: "Sales Revenue", d: 0, c: 1660 }],
          },
          { name: "Other Operating Sales", d: 0, c: 0 },
          {
            name: "Cost Of Goods Sold",
            children: [{ name: "Cost Of Good Sold", d: 1126, c: 0 }],
          },
          {
            name: "Damage Recover",
            children: [{ name: "Damage Revenue", d: 0, c: 0 }],
          },
        ],
      },
      {
        name: "Non Operating Revenue",
        children: [
          {
            name: "Service Income",
            children: [{ name: "Commission Income", d: 0, c: 0 }],
          },
          {
            name: "Interest Income",
            children: [{ name: "Interest On FDR", d: 0, c: 0 }],
          },
          {
            name: "Other Income",
            children: [
              { name: "Freight Receipt", d: 0, c: 0 },
              { name: "Service Charges Receipts", d: 0, c: 0 },
              { name: "Less Paid On Purchase", d: 0, c: 0 },
              { name: "Less Paid On Sales Return", d: 0, c: 0 },
            ],
          },
        ],
      },
      { name: "Incentive Income", d: 0, c: 0 },
    ],
  },
];

// Theming presets — built entirely from Tailwind's default palette,
// with a matching dark-mode variant for every color role.
const THEMES = {
  Ledger: {
    assets: {
      text: "text-emerald-700 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      dot: "bg-emerald-600 dark:bg-emerald-500",
      rail: "bg-emerald-600 dark:bg-emerald-500",
    },
    liabilities: {
      text: "text-amber-800 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/40",
      dot: "bg-amber-700 dark:bg-amber-500",
      rail: "bg-amber-700 dark:bg-amber-500",
    },
    revenue: {
      text: "text-blue-800 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/40",
      dot: "bg-blue-700 dark:bg-blue-500",
      rail: "bg-blue-700 dark:bg-blue-500",
    },
  },
  Slate: {
    assets: {
      text: "text-sky-700 dark:text-sky-400",
      bg: "bg-sky-50 dark:bg-sky-950/40",
      dot: "bg-sky-600 dark:bg-sky-500",
      rail: "bg-sky-600 dark:bg-sky-500",
    },
    liabilities: {
      text: "text-yellow-800 dark:text-yellow-400",
      bg: "bg-yellow-50 dark:bg-yellow-950/40",
      dot: "bg-yellow-700 dark:bg-yellow-500",
      rail: "bg-yellow-700 dark:bg-yellow-500",
    },
    revenue: {
      text: "text-violet-800 dark:text-violet-400",
      bg: "bg-violet-50 dark:bg-violet-950/40",
      dot: "bg-violet-700 dark:bg-violet-500",
      rail: "bg-violet-700 dark:bg-violet-500",
    },
  },
  Ink: {
    assets: {
      text: "text-indigo-800 dark:text-indigo-400",
      bg: "bg-indigo-50 dark:bg-indigo-950/40",
      dot: "bg-indigo-700 dark:bg-indigo-500",
      rail: "bg-indigo-700 dark:bg-indigo-500",
    },
    liabilities: {
      text: "text-rose-800 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/40",
      dot: "bg-rose-700 dark:bg-rose-500",
      rail: "bg-rose-700 dark:bg-rose-500",
    },
    revenue: {
      text: "text-purple-800 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-950/40",
      dot: "bg-purple-700 dark:bg-purple-500",
      rail: "bg-purple-700 dark:bg-purple-500",
    },
  },
};

// Tag every node with a stable id, depth, section and derived d/c/b totals.
function buildTree(rawNodes, section = null, depth = 0, idPrefix = "n") {
  return rawNodes.map((raw, i) => {
    const id = `${idPrefix}-${i}`;
    const sec = raw.section || section;
    const kids = raw.children
      ? buildTree(raw.children, sec, depth + 1, id)
      : null;

    let d, c;
    if (kids) {
      d = kids.reduce((sum, k) => sum + k.d, 0);
      c = kids.reduce((sum, k) => sum + k.c, 0);
    } else {
      d = raw.d;
      c = raw.c;
    }

    return {
      id,
      name: raw.name,
      section: sec,
      depth,
      d,
      c,
      b: d - c,
      children: kids,
    };
  });
}

function fmt(v) {
  const s = Math.abs(v).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return v < 0 ? `-${s}` : s;
}

function nodeMatches(node, query) {
  if (!query) return true;
  if (node.name.toLowerCase().includes(query)) return true;
  if (node.children) return node.children.some((c) => nodeMatches(c, query));
  return false;
}

// Local YYYY-MM-DD for "today" (avoids UTC off-by-one from toISOString).
function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ChartOfAccounts() {
  const [themeName, setThemeName] = useState("Ledger");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [hideZero, setHideZero] = useState(false);
  const [openMap, setOpenMap] = useState({}); // id -> bool, default open = depth < 1
  const [filter, setFilter] = useState(() => {
    const today = todayISO();
    return {
      startDate: today,
      endDate: today,
    };
  });

  const tree = useMemo(() => buildTree(RAW_DATA), []);
  const theme = THEMES[themeName];
  const query = search.trim().toLowerCase();

  const isOpen = (node) =>
    node.id in openMap ? openMap[node.id] : node.depth < 1;
  const toggle = (id) =>
    setOpenMap((m) => ({ ...m, [id]: !(id in m ? m[id] : true) }));

  function isVisible(node) {
    if (typeFilter !== "all" && node.section !== typeFilter) return false;
    if (hideZero && node.d === 0 && node.c === 0 && node.b === 0) return false;
    if (query && !nodeMatches(node, query)) return false;
    return true;
  }

  function setAllOpen(nodes, value, out = {}) {
    nodes.forEach((n) => {
      if (n.children) {
        out[n.id] = value;
        setAllOpen(n.children, value, out);
      }
    });
    return out;
  }

  const rows = [];
  function collect(node) {
    if (!isVisible(node)) return;
    rows.push(node);
    const forceOpen = !!query; // auto-expand while searching
    if (node.children && (forceOpen || isOpen(node))) {
      node.children.forEach(collect);
    }
  }
  tree.forEach(collect);

  const totals = tree.reduce(
    (acc, n) => ({ d: acc.d + n.d, c: acc.c + n.c, b: acc.b + n.b }),
    { d: 0, c: 0, b: 0 },
  );

  return (
    <div className="min-h-screen bg-white p-7 font-sans text-stone-900 dark:bg-gray-900 dark:text-stone-100">
      <div>
        {/* Header */}
        <div className="mb-4 flex items-baseline justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight">
              Chart of accounts
            </h1>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Assets, liabilities and revenue ledger — live balances
            </p>
          </div>
          <div className="flex items-center gap-2">
            {Object.keys(THEMES).map((name) => (
              <button
                key={name}
                onClick={() => setThemeName(name)}
                title={`${name} theme`}
                className={`flex h-5 w-5 overflow-hidden rounded-full border-2 ${
                  themeName === name
                    ? "border-stone-900 dark:border-stone-100"
                    : "border-transparent"
                }`}
              >
                <span className={`h-full w-1/2 ${THEMES[name].assets.dot}`} />
                <span className={`h-full w-1/2 ${THEMES[name].revenue.dot}`} />
              </button>
            ))}
            <SimpleViewPrint>
              <ChartOfAccountsPrint
                data={tree}
                totals={totals}
                companyName="Axes Business"
                title="Chart of Accounts"
                subtitle="Assets, Liabilities and Revenue Ledger"
                currency="৳"
                hideZero={hideZero}
              />
            </SimpleViewPrint>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">
                Search account
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. Petty Cash, Sales Revenue..."
                  className="h-9 min-w-[220px] rounded-md border border-stone-300 bg-white pl-8 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none dark:border-stone-700 dark:bg-gray-800 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] uppercase tracking-wide text-stone-500 dark:text-stone-400">
                Account type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 min-w-[150px] rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none dark:border-stone-700 dark:bg-gray-800 dark:text-stone-100 dark:focus:border-emerald-500"
              >
                <option value="all">All types</option>
                <option value="assets">Assets</option>
                <option value="liabilities">Liabilities</option>
                <option value="revenue">Revenue</option>
              </select>
            </div>
            <label className="flex h-9 items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
              <input
                type="checkbox"
                checked={hideZero}
                onChange={(e) => setHideZero(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600 dark:accent-emerald-500"
              />
              Hide zero balances
            </label>

            <div className="">
              <div className="flex-1">
                <LabelField htmlFor="date">Date</LabelField>
                <TailwindDatePicker
                  value={{
                    startDate: filter?.startDate || null,
                    endDate: filter?.endDate || null,
                  }}
                  onChange={(newValue) => {
                    setFilter((prev) => ({
                      ...prev,
                      startDate: newValue?.startDate || "",
                      endDate: newValue?.endDate || "",
                    }));
                  }}
                  inputClassName="h-10"
                />
              </div>
            </div>
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setOpenMap(setAllOpen(tree, true))}
                className="h-9 rounded-md border border-stone-300 bg-white px-3 text-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-gray-800 dark:text-stone-100 dark:hover:bg-gray-700"
              >
                Expand all
              </button>
              <button
                onClick={() =>
                  setOpenMap(
                    setAllOpen(
                      tree.flatMap((n) => n.children || []),
                      false,
                    ),
                  )
                }
                className="h-9 rounded-md border border-stone-300 bg-white px-3 text-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-gray-800 dark:text-stone-100 dark:hover:bg-gray-700"
              >
                Collapse all
              </button>
            </div>
          </div>
          <div className="mt-2.5 flex gap-4 text-xs text-stone-500 dark:text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${theme.assets.dot}`}
              />{" "}
              Assets
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${theme.liabilities.dot}`}
              />{" "}
              Liabilities
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${theme.revenue.dot}`}
              />{" "}
              Revenue
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-gray-900">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-1/2 border-b border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-[11px] uppercase tracking-wide text-stone-500 dark:border-stone-800 dark:bg-gray-800 dark:text-stone-400">
                  Account head
                </th>
                <th className="border-b border-stone-200 bg-stone-50 px-3.5 py-2.5 text-right text-[11px] uppercase tracking-wide text-stone-500 dark:border-stone-800 dark:bg-gray-800 dark:text-stone-400">
                  Debit
                </th>
                <th className="border-b border-stone-200 bg-stone-50 px-3.5 py-2.5 text-right text-[11px] uppercase tracking-wide text-stone-500 dark:border-stone-800 dark:bg-gray-800 dark:text-stone-400">
                  Credit
                </th>
                <th className="border-b border-stone-200 bg-stone-50 px-3.5 py-2.5 text-right text-[11px] uppercase tracking-wide text-stone-500 dark:border-stone-800 dark:bg-gray-800 dark:text-stone-400">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 text-center text-sm text-stone-500 dark:text-stone-400"
                  >
                    No accounts match your filters.
                  </td>
                </tr>
              )}
              {rows.map((node) => {
                const t = theme[node.section];
                const hasKids = !!node.children;
                const isTop = node.depth === 0;
                return (
                  <tr
                    key={node.id}
                    className={`${t.bg} border-b border-stone-200 last:border-none hover:brightness-[0.98] dark:border-stone-800 dark:hover:brightness-110`}
                  >
                    <td
                      className={`whitespace-nowrap px-3.5 py-2 ${isTop ? "font-serif text-[15px] font-semibold" : node.depth === 1 ? "font-semibold" : "font-normal"} ${t.text}`}
                      style={{ paddingLeft: 14 + node.depth * 20 }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-block w-[3px] self-stretch rounded-sm ${isTop ? t.rail : "opacity-30 " + t.rail}`}
                          style={{ height: 16 }}
                        />
                        {hasKids ? (
                          <button
                            onClick={() => toggle(node.id)}
                            className="text-stone-400 hover:text-stone-600 dark:text-stone-500 dark:hover:text-stone-300"
                          >
                            {isOpen(node) || query ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </button>
                        ) : (
                          <span className="inline-block h-3.5 w-3.5" />
                        )}
                        <span
                          className={
                            node.depth >= 3
                              ? "font-normal text-stone-500 dark:text-stone-400"
                              : ""
                          }
                        >
                          {node.name}
                        </span>
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-right font-mono text-xs tabular-nums text-stone-700 dark:text-stone-300">
                      {fmt(node.d)}
                    </td>
                    <td className="px-3.5 py-2 text-right font-mono text-xs tabular-nums text-stone-700 dark:text-stone-300">
                      {fmt(node.c)}
                    </td>
                    <td
                      className={`px-3.5 py-2 text-right font-mono text-xs tabular-nums ${node.b < 0 ? "text-red-600 dark:text-red-400" : "text-stone-700 dark:text-stone-300"}`}
                    >
                      {fmt(node.b)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-stone-50 dark:bg-gray-800">
                <td className="px-3.5 py-3 text-right font-serif font-semibold">
                  Total
                </td>
                <td className="px-3.5 py-3 text-right font-mono font-semibold tabular-nums">
                  {fmt(totals.d)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono font-semibold tabular-nums">
                  {fmt(totals.c)}
                </td>
                <td className="px-3.5 py-3 text-right font-mono font-semibold tabular-nums">
                  {fmt(totals.b)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
