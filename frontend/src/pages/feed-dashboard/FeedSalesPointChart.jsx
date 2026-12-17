import { useEffect, useMemo, useState } from "react";
import { Bar } from "react-chartjs-2";
import { SectionCard, TabBar, usePagination } from "./ui.jsx";
import { C, baseOpts, fmt, cur } from "./constants.js";

const SP_COLORS = [
  C.skyBlue.s,
  C.teal.s,
  C.amber.s,
  C.violet.s,
  C.emerald.s,
  C.orange.s,
  C.rose.s,
  C.indigo.s,
  C.fuchsia.s,
  C.lime.s,
  C.cyan.s,
  C.pink.s,
  C.slate.s,
  C.yellow.s,
];

const SP_FILLS = SP_COLORS.map(
  (_, i) => C[Object.keys(C)[i % Object.keys(C).length]].f,
);

const TABS = [
  { label: "Bag qty", value: "qty" },
  { label: "KG", value: "kg" },
  { label: "Amount", value: "amount" },
];

export default function FeedSalesPointChart({
  salesPoints = [],
  onQueryChange,
}) {
  const [tab, setTab] = useState("qty");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(3);
  const [showAll, setShowAll] = useState(false);

  // -----------------------------
  // SORT GLOBAL
  // -----------------------------
  const sortedData = useMemo(() => {
    return [...salesPoints].sort((a, b) => b.orderAmount - a.orderAmount);
  }, [salesPoints]);

  // -----------------------------
  // SMART PAGE SIZE OPTIONS (FIXED)
  // -----------------------------
  const pageSizeOptions = useMemo(() => {
    const len = sortedData.length;

    const options = [];

    if (len >= 3) options.push(3);
    if (len >= 5) options.push(5);
    if (len >= 10) options.push(10);
    if (len >= 15) options.push(15);
    if (len >= 20) options.push(20);

    return options;
  }, [sortedData]);

  // auto fix invalid pageSize
  useEffect(() => {
    if (!pageSizeOptions.includes(pageSize)) {
      setPageSize(pageSizeOptions[0] || 3);
    }
  }, [pageSizeOptions]);

  const effectivePageSize = showAll ? sortedData.length : pageSize;

  const paginatedData = useMemo(() => {
    if (showAll) return sortedData;

    const start = (page - 1) * effectivePageSize;
    return sortedData.slice(start, start + effectivePageSize);
  }, [sortedData, page, effectivePageSize, showAll]);

  useEffect(() => {
    setPage(1);
  }, [tab, pageSize, showAll]);

  // -----------------------------
  // VALUE
  // -----------------------------
  const getValue = (s) =>
    tab === "qty" ? s.orderQty : tab === "kg" ? s.orderKg : s.orderAmount;

  // -----------------------------
  // CHART
  // -----------------------------
  const chartData = {
    labels: sortedData.map((s) => s.salesPointName),
    datasets: [
      {
        label: "Sales",
        data: sortedData.map(getValue),
        borderWidth: 1,
        borderRadius: 5,
        backgroundColor: SP_COLORS,
        borderColor: SP_FILLS,
      },
    ],
  };

  const options = {
    ...baseOpts((v) => fmt(v)),
    indexAxis: "y",
    plugins: { legend: { display: false } },
  };

  // -----------------------------
  // RANK
  // -----------------------------
  const rankMap = useMemo(() => {
    return new Map(sortedData.map((s, i) => [s.salesPointId, i]));
  }, [sortedData]);

  const getBadge = (r) => {
    if (r === 0) return "🥇";
    if (r === 1) return "🥈";
    if (r === 2) return "🥉";
    return "";
  };

  return (
    <SectionCard title="Sales point performance">
      {/* TAB */}
      <div className="mb-3 flex items-center justify-between">
        {/* CONTROLS */}
        <div className="mb-2 flex flex-wrap gap-2 text-xs">
          {/* SHOW ALL */}
          <button
            onClick={() => setShowAll((p) => !p)}
            className={`rounded border px-2 py-1 ${
              showAll ? "bg-gray-200 dark:bg-gray-700" : ""
            }`}
          >
            Show All
          </button>

          {/* PAGE SIZE (ONLY VALID ONES) */}
          {!showAll &&
            pageSizeOptions.map((n) => (
              <button
                key={n}
                onClick={() => setPageSize(n)}
                className={`rounded border px-2 py-1 ${
                  pageSize === n ? "bg-gray-200 dark:bg-gray-700" : ""
                }`}
              >
                {n}
              </button>
            ))}
        </div>

        <TabBar tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {/* CHART */}
      <div className="mb-4 h-52">
        <Bar data={chartData} options={options} />
      </div>

      {/* TABLE (NO FRAMER MOTION — STABLE ANIMATION VIA CSS) */}
      <div className="max-h-64 overflow-y-auto">
        <div className="text-xs">
          {/* HEADER */}
          <div className="sticky top-0 grid grid-cols-6 border-b bg-white py-1 font-semibold dark:bg-gray-900">
            <div>Depot</div>
            <div className="text-right">Rank</div>
            <div className="text-right">Orders</div>
            <div className="text-right">Qty</div>
            <div className="text-right">KG</div>
            <div className="text-right">Amount</div>
          </div>

          {/* ROWS */}
          {paginatedData.map((sp) => {
            const rank = rankMap.get(sp.salesPointId);

            return (
              <div
                key={sp.salesPointId}
                className="grid grid-cols-6 border-b py-1 transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <div className="flex items-center gap-2">
                  <span>{getBadge(rank)}</span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: SP_COLORS[rank % SP_COLORS.length],
                    }}
                  />
                  {sp.salesPointName}
                </div>

                <div className="text-right">#{rank + 1}</div>
                <div className="text-right">{sp.orderCount}</div>
                <div className="text-right">{fmt(sp.orderQty)}</div>
                <div className="text-right">{fmt(sp.orderKg)}</div>
                <div className="text-right font-semibold">
                  {cur(sp.orderAmount)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionCard>
  );
}
