import { useEffect, useState } from "react";

function FlipUnit({ value }) {
  return (
    <div className="relative h-10 min-w-[14px] overflow-hidden rounded-md px-0.5 text-gray-900 dark:text-white">
      <div
        key={value}
        className="animate-flip flex h-full w-full items-center justify-center text-lg font-bold"
      >
        {value}
      </div>
    </div>
  );
}

export default function LiveDateTime() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ✅ Get raw values
  const hour24 = now.getHours();
  const minute = now.getMinutes();
  const second = now.getSeconds();

  // ✅ Convert to 12-hour format
  const hour12 = hour24 % 12 || 12;

  // ✅ Force 2-digit format
  const formattedHour = String(hour12).padStart(2, "0");
  const formattedMinute = String(minute).padStart(2, "0");
  const formattedSecond = String(second).padStart(2, "0");

  const ampm = hour24 >= 12 ? "PM" : "AM";

  // ✅ Date formatting
  const weekday = now.toLocaleDateString("en-US", { weekday: "short" });
  const month = now.toLocaleDateString("en-US", { month: "short" });
  const day = String(now.getDate()).padStart(2, "0");

  const formattedDate = `${weekday}, ${month}-${day}`;

  return (
    <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
      {/* Time */}
      <div className="flex items-center">
        <FlipUnit value={formattedHour} />
        <span className="text-xl font-bold">:</span>
        <FlipUnit value={formattedMinute} />
        <span className="text-xl font-bold">:</span>
        <FlipUnit value={formattedSecond} />
        <span className="text-sm font-semibold">{ampm}</span>
      </div>

      {/* Date */}
      <div className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-200">
        {formattedDate}
      </div>
    </div>
  );
}
