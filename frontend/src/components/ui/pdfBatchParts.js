export const PDF_BATCH_THRESHOLD = 500;
export function printPartBounds(total, options, part = 0) {
  const from = options.mode === "all" ? 1 : options.from;
  const to = options.mode === "all" ? total : options.to;
  const count = Math.ceil((to - from + 1) / options.size);
  const selected = Math.max(0, Math.min(part, count - 1));
  return {
    from: from + selected * options.size,
    to: Math.min(to, from + (selected + 1) * options.size - 1),
    count,
    part: selected,
  };
}
export function printPartData(data, bounds) {
  const rows = data.slice(bounds.from - 1, bounds.to);
  // Carry the stock/financial opening into each later ledger part.
  if (bounds.from > 1 && data[0]?.isBF && rows.length && !rows[0].isBF) {
    const balance =
      rows[0].openingBalance ?? data[bounds.from - 2]?.balance ?? 0;
    return [
      { ...data[0], balance, _ledgerKey: `batch-opening-${bounds.from}` },
      ...rows,
    ];
  }
  return rows;
}
