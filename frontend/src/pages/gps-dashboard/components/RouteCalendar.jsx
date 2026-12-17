import { useEffect, useState } from "react";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const focusStyle =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900";

export default function RouteCalendar({
  dates,
  onChange,
  today,
  startTime = "",
  endTime = "",
  onStartTimeChange,
  onEndTimeChange,
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  // Vehicle changes and Today shortcuts should bring the selected day into view.
  const selectionKey = dates.join(",");
  useEffect(() => {
    if (selectionKey === today) setMonth(today.slice(0, 7));
  }, [selectionKey, today]);
  const [year, monthNumber] = month.split("-").map(Number);
  const offset = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const slots = Math.ceil((offset + count) / 7) * 7;
  const changeMonth = (delta) => {
    const next = new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
      .toISOString()
      .slice(0, 7);
    if (next <= today.slice(0, 7)) setMonth(next);
  };
  const selectRecent = (count) => {
    const days = Array.from({ length: count }, (_, index) => {
      const date = new Date(`${today}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() - index);
      return date.toISOString().slice(0, 10);
    }).sort();
    setMonth(today.slice(0, 7));
    onChange(days);
  };

  return (
    <section
      aria-label="Route calendar"
      className="w-full overflow-hidden rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50 dark:border-emerald-900 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 px-3 py-2 dark:border-emerald-900">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            Route calendar
          </span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
            UTC
          </span>
        </div>
        <div className="flex gap-1">
          {[1, 3, 7].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => selectRecent(count)}
              className={`rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-gray-800 dark:text-emerald-300 dark:hover:bg-emerald-900 ${focusStyle}`}
            >
              {count === 1 ? "Today" : `Last ${count} days`}
            </button>
          ))}
        </div>
      </div>
      <div className="px-3 pb-2 pt-2">
        <div className="mb-2 grid grid-cols-2 gap-2">
          <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">
            Start time{" "}
            <span className="font-normal text-gray-400">(00:00 AM)</span>
            <input
              type="time"
              value={startTime}
              onChange={(event) => onStartTimeChange?.(event.target.value)}
              className={`mt-1 w-full rounded-md border border-emerald-200 bg-white px-2 py-1.5 text-xs dark:border-emerald-800 dark:bg-gray-800 dark:text-gray-100 ${focusStyle}`}
            />
          </label>
          <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">
            End time{" "}
            <span className="font-normal text-gray-400">(11:59 PM)</span>
            <input
              type="time"
              value={endTime}
              onChange={(event) => onEndTimeChange?.(event.target.value)}
              className={`mt-1 w-full rounded-md border border-emerald-200 bg-white px-2 py-1.5 text-xs dark:border-emerald-800 dark:bg-gray-800 dark:text-gray-100 ${focusStyle}`}
            />
          </label>
        </div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <input
            type="month"
            aria-label="Calendar month"
            value={month}
            max={today.slice(0, 7)}
            onChange={(event) => {
              const value = event.target.value;
              if (
                /^\d{4}-\d{2}$/.test(value) &&
                value >= "0100-01" &&
                value <= today.slice(0, 7)
              )
                setMonth(value);
            }}
            className={`min-w-0 rounded-md border-0 bg-transparent py-1 text-sm font-semibold text-gray-700 dark:text-gray-200 dark:[color-scheme:dark] ${focusStyle}`}
          />
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => changeMonth(-1)}
              className={`h-7 w-8 rounded-md text-lg text-gray-600 hover:bg-emerald-100 dark:text-gray-300 dark:hover:bg-gray-700 ${focusStyle}`}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next month"
              disabled={month >= today.slice(0, 7)}
              onClick={() => changeMonth(1)}
              className={`h-7 w-8 rounded-md text-lg text-gray-600 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-25 dark:text-gray-300 dark:hover:bg-gray-700 ${focusStyle}`}
            >
              ›
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-x-1 gap-y-0.5">
          {weekdays.map((day) => (
            <span
              key={day}
              className="py-1 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500"
            >
              {day}
            </span>
          ))}
          {Array.from({ length: slots }, (_, index) => {
            const day = index - offset + 1;
            if (day < 1 || day > count)
              return <span key={index} aria-hidden="true" />;
            const date = `${month}-${String(day).padStart(2, "0")}`;
            const selected = dates.includes(date);
            const isToday = date === today;
            return (
              <button
                key={index}
                type="button"
                aria-label={date}
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                disabled={date > today}
                onClick={() =>
                  onChange(
                    selected
                      ? dates.filter((value) => value !== date)
                      : [...dates, date].sort(),
                  )
                }
                className={`relative h-7 rounded-md text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-25 ${focusStyle} ${selected ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700" : isToday ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-400 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-200" : "text-gray-600 hover:bg-emerald-100 dark:text-gray-300 dark:hover:bg-emerald-900/50"}`}
              >
                {day}
                {isToday && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${selected ? "bg-white" : "bg-amber-500"}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 px-3 py-2 text-[11px] dark:border-emerald-900">
        <span
          aria-live="polite"
          className="font-medium text-emerald-700 dark:text-emerald-300"
        >
          {dates.length} day{dates.length === 1 ? "" : "s"} selected
        </span>
        <span className="text-gray-500 dark:text-gray-400">
          Click a day to select / remove
        </span>
      </div>
    </section>
  );
}
