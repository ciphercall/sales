import { Doughnut } from "react-chartjs-2";
import { SectionCard } from "./ui.jsx";
import { C, PROD_COLOR_KEYS, cur, fmt } from "./constants.js";

const COLORS = PROD_COLOR_KEYS.map((k) => C[k].s);

export default function AccountPaymentForWiseChart({ chart, table }) {
  const total = chart.reduce((s, c) => s + (c.paymentAmount ?? 0), 0);

  const donutData = {
    labels: chart.map((c) => c.label),
    datasets: [
      {
        data: chart.map((c) => c.paymentAmount ?? 0),
        backgroundColor: COLORS.slice(0, chart.length),
        borderWidth: 2,
        borderColor: "#fff",
        hoverOffset: 6,
      },
    ],
  };

  const donutOpts = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "62%",
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(15,23,42,0.92)",
        titleColor: "#e2e8f0",
        bodyColor: "#cbd5e1",
        padding: 10,
        callbacks: {
          label: (c) =>
            ` ${cur(c.raw)} (${total ? ((c.raw / total) * 100).toFixed(1) : 0}%)`,
        },
      },
    },
  };

  if (!chart.length) return null;

  return (
    <SectionCard title="Payment by category" className="lg:col-span-3">
      <div className="flex flex-col items-start gap-6 md:flex-row">
        {/* Doughnut */}
        <div
          className="relative flex-shrink-0"
          style={{ width: 180, height: 180 }}
        >
          <Doughnut data={donutData} options={donutOpts} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[10px] text-gray-400">Total</p>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">
              {cur(total)}
            </p>
          </div>
        </div>

        {/* Legend + table */}
        <div className="w-full flex-1">
          {/* Legend dots */}
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
            {chart.map((c, i) => (
              <div key={c.paymentFor} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-sm"
                  style={{ background: COLORS[i % COLORS.length] }}
                />
                <span className="text-[10px] text-gray-500 dark:text-gray-400">
                  {c.label}
                </span>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[340px] text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Category", "Payments", "Dealers", "Amount", "Share"].map(
                    (h) => (
                      <th
                        key={h}
                        className={`py-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 ${h === "Category" ? "text-left" : "text-right"}`}
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {table.map((r, i) => (
                  <tr
                    key={r.paymentFor}
                    className="border-b border-gray-50 hover:bg-gray-50 dark:border-gray-800/60 dark:hover:bg-gray-800/40"
                  >
                    <td className="flex items-center gap-1.5 py-1.5">
                      <span
                        className="h-2 w-2 flex-shrink-0 rounded-full"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {r.paymentForName}
                      </span>
                    </td>
                    <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">
                      {r.paymentCount?.toLocaleString()}
                    </td>
                    <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">
                      {r.dealerCount?.toLocaleString()}
                    </td>
                    <td className="py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">
                      {cur(r.paymentAmount)}
                    </td>
                    <td className="py-1.5 text-right text-gray-400">
                      {total ? ((r.paymentAmount / total) * 100).toFixed(1) : 0}
                      %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
