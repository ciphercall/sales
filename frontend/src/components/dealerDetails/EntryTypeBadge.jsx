// Small colored badge so "order" (money owed) vs "payment" (money
// received) is distinguishable at a glance without reading the whole row.
const EntryTypeBadge = ({ type }) => {
  const isPayment = type === "payment";
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        isPayment
          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
          : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
      }`}
    >
      {type}
    </span>
  );
};

export default EntryTypeBadge;
