import {
  Pagination,
  SectionCard,
  usePagination,
} from "@/pages/chicks-dashboard/ui.jsx";

const data = [
  {
    productId: 80,
    productName: "Cock Dekalb White",
    deliveryCount: 10,
    scheduledQty: 31500,
    deliveredQty: 16650,
    receivedQty: 0,
    pendingQty: 14850,
  },
  {
    productId: 67,
    productName: "Broiler Ross 308 (A Grade)",
    deliveryCount: 97,
    scheduledQty: 237350,
    deliveredQty: 15200,
    receivedQty: 0,
    pendingQty: 222150,
  },
  {
    productId: 78,
    productName: "Cock Shaver Brown",
    deliveryCount: 31,
    scheduledQty: 66770,
    deliveredQty: 8600,
    receivedQty: 0,
    pendingQty: 58170,
  },
  {
    productId: 75,
    productName: "Layer Shaver Brown",
    deliveryCount: 33,
    scheduledQty: 72320,
    deliveredQty: 1800,
    receivedQty: 0,
    pendingQty: 70520,
  },
  {
    productId: 77,
    productName: "Layer Dekalb White",
    deliveryCount: 12,
    scheduledQty: 30000,
    deliveredQty: 1660,
    receivedQty: 0,
    pendingQty: 28340,
  },
  {
    productId: 65,
    productName: "Broiler Ep (A Grade)",
    deliveryCount: 116,
    scheduledQty: 210070,
    deliveredQty: 1040,
    receivedQty: 0,
    pendingQty: 209030,
  },
  {
    productId: 73,
    productName: "Color Hubbard (A Grade)",
    deliveryCount: 42,
    scheduledQty: 111040,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 111040,
  },
  {
    productId: 74,
    productName: "Color Hubbard (B Grade)",
    deliveryCount: 11,
    scheduledQty: 1650,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 1650,
  },
  {
    productId: 70,
    productName: "Color SASSO (B Grade)",
    deliveryCount: 10,
    scheduledQty: 950,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 950,
  },
  {
    productId: 69,
    productName: "Color SASSO (A Grade)",
    deliveryCount: 28,
    scheduledQty: 59300,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 59300,
  },
  {
    productId: 68,
    productName: "Broiler Ross 308 (B Grade)",
    deliveryCount: 11,
    scheduledQty: 7760,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 7760,
  },
  {
    productId: 66,
    productName: "Broiler Ep (B Grade)",
    deliveryCount: 11,
    scheduledQty: 7820,
    deliveredQty: 0,
    receivedQty: 0,
    pendingQty: 7820,
  },
];

const fmt = (n) => n?.toLocaleString() ?? "0";

function DeliveryProgress({ scheduled, delivered }) {
  const pct = scheduled > 0 ? Math.min(100, (delivered / scheduled) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${pct}%`,
            background:
              pct === 0
                ? "#e5e7eb"
                : pct < 30
                  ? "#f97316"
                  : pct < 70
                    ? "#eab308"
                    : "#22c55e",
          }}
        />
      </div>
      <span className="w-8 text-right text-[10px] font-medium text-gray-400">
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}

function StatusBadge({ pending, scheduled }) {
  const pct = scheduled > 0 ? (pending / scheduled) * 100 : 0;
  if (pending === 0)
    return (
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
        Complete
      </span>
    );
  if (pct > 90)
    return (
      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
        Critical
      </span>
    );
  return (
    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
      In Progress
    </span>
  );
}

export default function ChicksProductDeliveryTable({ rows }) {
  const sorted = [...rows].sort((a, b) => b.netAmount - a.netAmount);
  const paged = usePagination(sorted, 10);

  const totals = rows.reduce(
    (acc, r) => ({
      deliveryCount: acc.deliveryCount + r.deliveryCount,
      scheduledQty: acc.scheduledQty + r.scheduledQty,
      deliveredQty: acc.deliveredQty + r.deliveredQty,
      receivedQty: acc.receivedQty + r.receivedQty,
      pendingQty: acc.pendingQty + r.pendingQty,
    }),
    {
      deliveryCount: 0,
      scheduledQty: 0,
      deliveredQty: 0,
      receivedQty: 0,
      pendingQty: 0,
    },
  );

  const HEADERS = [
    { label: "#", align: "center" },
    { label: "Product", align: "left" },
    { label: "Deliveries", align: "right" },
    { label: "Scheduled", align: "right" },
    { label: "Delivered", align: "right" },
    { label: "Received", align: "right" },
    { label: "Pending", align: "right" },
    { label: "Progress", align: "left" },
    { label: "Status", align: "center" },
  ];

  return (
    <SectionCard title="Product delivery summary">
      <div className="dashboard-card-glow dashboard-card-glow--chicks overflow-x-auto rounded-xl dark:border-gray-800">
        <table className="w-full min-w-[780px] text-xs">
          {/* Head */}
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/60">
              {HEADERS.map((h) => (
                <th
                  key={h.label}
                  className={`px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 text-${h.align}`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.productId}
                className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-800/50 dark:hover:bg-gray-800/30"
              >
                {/* # */}
                <td className="px-3 py-2.5 text-center font-mono text-gray-400 dark:text-gray-600">
                  {String(i + 1).padStart(2, "0")}
                </td>

                {/* Product name */}
                <td className="max-w-[180px] px-3 py-2.5 font-medium text-gray-700 dark:text-gray-200">
                  {r.productName}
                </td>

                {/* Deliveries */}
                <td className="px-3 py-2.5 text-right font-mono text-gray-500 dark:text-gray-400">
                  {fmt(r.deliveryCount)}
                </td>

                {/* Scheduled */}
                <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-700 dark:text-gray-300">
                  {fmt(r.scheduledQty)}
                </td>

                {/* Delivered */}
                <td
                  className={`px-3 py-2.5 text-right font-mono font-semibold ${r.deliveredQty > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-gray-300 dark:text-gray-600"}`}
                >
                  {fmt(r.deliveredQty)}
                </td>

                {/* Received */}
                <td
                  className={`px-3 py-2.5 text-right font-mono ${r.receivedQty > 0 ? "text-sky-600 dark:text-sky-400" : "text-gray-300 dark:text-gray-600"}`}
                >
                  {fmt(r.receivedQty)}
                </td>

                {/* Pending */}
                <td
                  className={`px-3 py-2.5 text-right font-mono font-semibold ${r.pendingQty > 0 ? "text-rose-500 dark:text-rose-400" : "text-gray-300 dark:text-gray-600"}`}
                >
                  {fmt(r.pendingQty)}
                </td>

                {/* Progress bar */}
                <td className="w-32 px-3 py-2.5">
                  <DeliveryProgress
                    scheduled={r.scheduledQty}
                    delivered={r.deliveredQty}
                  />
                </td>

                {/* Status badge */}
                <td className="px-3 py-2.5 text-center">
                  <StatusBadge
                    pending={r.pendingQty}
                    scheduled={r.scheduledQty}
                  />
                </td>
              </tr>
            ))}
          </tbody>

          {/* Totals footer */}
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/60">
              <td className="px-3 py-2.5" />
              <td className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Total ({rows.length} products)
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-bold text-gray-700 dark:text-gray-200">
                {fmt(totals.deliveryCount)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-bold text-gray-700 dark:text-gray-200">
                {fmt(totals.scheduledQty)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {fmt(totals.deliveredQty)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-bold text-sky-600 dark:text-sky-400">
                {fmt(totals.receivedQty)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-bold text-rose-500 dark:text-rose-400">
                {fmt(totals.pendingQty)}
              </td>
              <td className="w-32 px-3 py-2.5">
                <DeliveryProgress
                  scheduled={totals.scheduledQty}
                  delivered={totals.deliveredQty}
                />
              </td>
              <td className="px-3 py-2.5" />
            </tr>
          </tfoot>
        </table>

        <Pagination
          page={paged.page}
          total={paged.total}
          setPage={paged.setPage}
        />
      </div>
    </SectionCard>
  );
}
