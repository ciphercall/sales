import {
  GRADIENTS,
  FALLBACK_GRADIENTS,
} from "@/components/cards/GRADIENTS.jsx";
import { ICONS } from "@/components/cards/ICONS.jsx";

export default function GlobalCards({ cards = [], loading, className }) {
  const count = cards.length || 8;

  const getGridCols = (n) => {
    if (n === 1) return "grid-cols-1";
    if (n === 2) return "grid-cols-2";
    if (n === 3) return "grid-cols-2 sm:grid-cols-3";
    if (n === 4) return "grid-cols-2 sm:grid-cols-4";
    if (n === 5) return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5";
    if (n === 6) return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6";
    if (n === 7) return "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7";
    if (n === 8) return "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8";
    if (n === 9) return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-9";
    if (n === 10) return "grid-cols-2 sm:grid-cols-5 lg:grid-cols-10";
    if (n === 11) return "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6";
    if (n === 12) return "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6";
    // fallback for large counts
    return "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6";
  };

  const display = cards.length > 0 ? cards : Array(count).fill(null);

  return (
    <div className={`grid gap-2 ${className ? className : getGridCols(count)}`}>
      {display.map((card, i) => {
        const key = card?.key;
        const gradient =
          GRADIENTS[key] ?? FALLBACK_GRADIENTS[i % FALLBACK_GRADIENTS.length];
        const icon = ICONS[key] ?? "📦";

        return (
          <div
            key={key ?? i}
            className={`group relative overflow-hidden rounded-xl p-4 text-white shadow-md transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl ${gradient}`}
          >
            {/* animated glow */}
            <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <div className="absolute -left-10 top-0 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            </div>

            {/* background icon watermark */}
            <span className="absolute -right-2 -top-1 select-none text-5xl opacity-20 transition-transform duration-500 group-hover:rotate-12">
              {icon}
            </span>

            <p className="relative z-10 text-[10px] font-semibold uppercase tracking-widest text-gray-950 dark:text-white/80">
              {loading ? "—" : (card?.label ?? "—")}
            </p>
            <p className="relative z-10 mt-1 text-xl font-bold leading-tight text-gray-950 transition-transform duration-300 group-hover:scale-105 dark:text-white/80">
              {loading
                ? "..."
                : Number(card?.value ?? 0).toLocaleString("en-BD")}
            </p>
          </div>
        );
      })}
    </div>
  );
}
