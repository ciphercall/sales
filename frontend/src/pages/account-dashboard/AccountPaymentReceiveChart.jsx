import { useState } from "react";
import { Bar } from "react-chartjs-2";
import { SectionCard, TabBar } from "./ui.jsx";
import { C, baseOpts, fmt, cur, shortDate } from "./constants.js";

const TABS = [
  { label: "Amount", value: "amount" },
  { label: "Count", value: "count" },
  { label: "Dealers", value: "dealerCount" },
];

export default function AccountPaymentReceiveChart({ cards, chart }) {
  const [tab, setTab] = useState("amount");

  const color =
    tab === "amount" ? C.emerald : tab === "count" ? C.skyBlue : C.violet;

  const data = {
    labels: chart.map((c) => shortDate(c.label)),
    datasets: [
      {
        label: TABS.find((t) => t.value === tab)?.label ?? "",
        data: chart.map((c) => c[tab] ?? 0),
        backgroundColor: color.f,
        borderColor: color.s,
        borderWidth: 2,
        borderRadius: 4,
      },
    ],
  };

  const opts = {
    ...baseOpts((v) => (tab === "amount" ? cur(v) : fmt(v))),
    plugins: {
      ...baseOpts().plugins,
      tooltip: {
        ...baseOpts().plugins.tooltip,
        callbacks: {
          label: (c) =>
            ` ${tab === "amount" ? cur(c.raw) : c.raw.toLocaleString()}`,
        },
      },
    },
  };

  return (
    <SectionCard className="lg:col-span-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Payment receive summary
        </h3>
        <TabBar tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {/* Mini stat strip */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        {cards.map((c) => (
          <div
            key={c.key}
            className="rounded-lg bg-gray-50 px-1 py-2 text-center dark:bg-gray-800/60"
          >
            <p className="mb-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">
              {c.label}
            </p>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {c.key.toLowerCase().includes("amount")
                ? cur(c.value)
                : c.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {chart.length > 0 ? (
        <div className="h-52">
          <Bar data={data} options={opts} />
        </div>
      ) : (
        <p className="py-10 text-center text-xs text-gray-400">
          No data for selected period
        </p>
      )}

      {/* Daily table */}
      {chart.length > 0 && (
        <div className="mt-4 max-h-52 overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-[400px] text-xs">
            <thead className="sticky top-0 bg-white dark:bg-gray-900">
              <tr className="border-b border-gray-100 dark:border-gray-800">
                {["Date", "Count", "Dealers", "Amount"].map((h) => (
                  <th
                    key={h}
                    className={`py-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 ${h === "Date" ? "text-left" : "text-right"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.map((r, i) => (
                <tr
                  key={i}
                  className="border-b border-gray-50 hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
                >
                  <td className="py-1 text-gray-600 dark:text-gray-300">
                    {r.label}
                  </td>
                  <td className="py-1 text-right text-gray-500 dark:text-gray-400">
                    {r.count}
                  </td>
                  <td className="py-1 text-right text-gray-500 dark:text-gray-400">
                    {r.dealerCount}
                  </td>
                  <td className="py-1 text-right font-semibold text-gray-700 dark:text-gray-200">
                    {cur(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
