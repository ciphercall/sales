export function pdfColumnLines(column, row) {
  const result =
    typeof column.lines === "function"
      ? column.lines(row)
      : typeof column.value === "function"
        ? column.value(row)
        : typeof column.selector === "function"
          ? column.selector(row)
          : row?.[column.key];
  return Array.isArray(result) ? result : [result ?? "—"];
}

// Grouped fields carry labels separately from their values. Preserve both when
// selecting PDF subfields; inferred text lines already contain their labels.
export function pdfSelectedColumnLines(
  column,
  fields,
  row,
  hidden = new Set(),
) {
  return fields
    .filter((field) => !hidden.has(field.key))
    .map((field) => {
      const value = field.value(row);
      if (!column.fields?.length) return value;
      if (value && typeof value === "object" && "value" in value) {
        return { ...value, label: value.label ?? field.label };
      }
      return { label: field.label, value: value ?? "—" };
    })
    .filter((line) => line != null && line !== "");
}

export function pdfColumnWidths(columns) {
  const status = (column) =>
    column.key === "status" ||
    String(column.label || "")
      .trim()
      .toLowerCase() === "status";
  const statusColumns = columns.filter(status);
  const others = columns.filter((column) => !status(column));
  if (!statusColumns.length || !others.length) {
    const total = columns.reduce(
      (sum, column) => sum + (parseFloat(column.width) || 1),
      0,
    );
    return columns.map(
      (column) => `${((parseFloat(column.width) || 1) / total) * 100}%`,
    );
  }
  const statusWidth = (column) => Number(column.fixedWidthPercent) || 5;
  const remaining =
    100 - statusColumns.reduce((sum, column) => sum + statusWidth(column), 0);
  const total = others.reduce(
    (sum, column) => sum + (parseFloat(column.width) || 1),
    0,
  );
  return columns.map(
    (column) =>
      `${status(column) ? statusWidth(column) : ((parseFloat(column.width) || 1) / total) * remaining}%`,
  );
}
