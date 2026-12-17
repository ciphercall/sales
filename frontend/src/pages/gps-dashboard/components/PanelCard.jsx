export default function PanelCard({ children, className = "" }) {
  return (
    <div
      className={`min-w-0 rounded-2xl border-[1.5px] border-emerald-400/70 bg-gradient-to-br from-emerald-400/10 via-white/50 to-emerald-100/10 p-5 shadow-sm dark:border dark:border-emerald-400/15 dark:from-emerald-400/5 dark:via-white/[0.02] dark:to-transparent ${className}`}
    >
      {children}
    </div>
  );
}
