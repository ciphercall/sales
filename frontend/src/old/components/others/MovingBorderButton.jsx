import clsx from "clsx";

export default function MovingBorderButton({ children, color }) {
  return (
    <button className="relative w-full overflow-hidden rounded-2xl p-[1px]">
      <div className="absolute inset-0 rounded-2xl">
        <div
          className={clsx(
            "moving-border absolute h-20 w-20 rounded-full bg-gradient-to-r",
            color ? color : "from-cyan-500 via-blue-500 to-purple-500",
          )}
        />
      </div>

      <div className="text-black relative rounded-2xl bg-white dark:bg-slate-900 dark:text-white">
        {children}
      </div>
    </button>
  );
}
