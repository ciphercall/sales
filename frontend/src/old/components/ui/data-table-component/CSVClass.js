class CSVClass {
  /**
   * Escape a single CSV value:
   * - `null`/`undefined` become an empty cell
   * - values containing the delimiter, quotes or line breaks are quoted
   * - embedded double quotes are doubled
   */
  escapeValue(value) {
    if (value === null || value === undefined) return '';

    let raw;

    if (value instanceof Date) {
      raw = value.toISOString();
    } else if (typeof value === 'object') {
      try {
        raw = JSON.stringify(value);
      } catch (err) {
        raw = String(value);
      }
    } else {
      raw = String(value);
    }

    const escaped = raw.replace(/"/g, '""');

    return /[",\n\r]/.test(raw) ? `"${escaped}"` : escaped;
  }

  /**
   * Build CSV text.
   *
   * @param {Array<object>} arr rows to export
   * @param {Array<string|{key: string, label: string}>} [columns] optional
   *   explicit column list so headers stay friendly and stable (defaults to
   *   the keys of the first row).
   */
  arrToCSV(arr = [], columns) {
    if (!Array.isArray(arr) || arr.length === 0) return '';

    const columnDelimiter = ',';
    const lineDelimiter = '\n';

    const resolvedColumns =
      Array.isArray(columns) && columns.length > 0
        ? columns.map((column) =>
            typeof column === 'string'
              ? { key: column, label: column }
              : column,
          )
        : Object.keys(arr[0] || {}).map((key) => ({ key, label: key }));

    const header = resolvedColumns
      .map((column) => this.escapeValue(column.label ?? column.key))
      .join(columnDelimiter);

    const body = arr.map((item) =>
      resolvedColumns
        .map((column) => this.escapeValue(item?.[column.key]))
        .join(columnDelimiter),
    );

    return [header, ...body].join(lineDelimiter);
  }

  download(arr, filename = 'export.csv', columns) {
    const csv = this.arrToCSV(arr, columns);

    if (!csv) return;

    // BOM keeps Excel happy with UTF-8 (Bangla names, ৳ signs, etc.)
    const blob = new Blob([`\ufeff${csv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }
}

export default CSVClass;
