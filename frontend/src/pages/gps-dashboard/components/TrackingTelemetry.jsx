export default function TrackingTelemetry({ point }) {
  const t = (label) => label;
  const hasNumber = (value) =>
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value));
  const movement =
    point.moving === true
      ? t("Moving")
      : point.moving === false
        ? t("Stopped")
        : t("Not available");
  return (
    <dl className="mt-2 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 border-t border-gray-200 pt-2 text-xs">
      <dt className="text-gray-500">{t("Movement status")}</dt>
      <dd
        className={`m-0 font-semibold ${point.moving === true ? "text-emerald-700" : point.moving === false ? "text-amber-700" : "text-gray-600"}`}
      >
        {movement}
      </dd>
      <dt className="text-gray-500">{t("Speed")}</dt>
      <dd className="m-0 font-medium">
        {hasNumber(point.speed)
          ? `${point.speed} ${t("km/h")}`
          : t("Not available")}
      </dd>
      <dt className="text-gray-500">{t("Fuel")}</dt>
      <dd className="m-0 font-medium">
        {hasNumber(point.fuelLevel) ? point.fuelLevel : t("Not available")}
      </dd>
    </dl>
  );
}
