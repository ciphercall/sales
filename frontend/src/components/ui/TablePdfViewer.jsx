import ServerPrintPreview from "./ServerPrintPreview";
import BatchPrintPreview from "./BatchPrintPreview";
import { PDF_BATCH_THRESHOLD } from "./pdfBatchParts";
import React, { useEffect, useMemo, useState } from "react";
import GlobalPdfViewer from "./GlobalPdfViewer";
import WaveLoader from "./WaveLoader";
import TableDocument from "./TablePdfDocument";
import companyLogo from "@/assets/images/logo/logo.svg";
import { getMonochromeLogo } from "./pdfMonochromeLogo";
import { Popover } from "@headlessui/react";
import Icon from "./Icon";
import { getErrorMessage } from "@/lib/errorEnvelope";
import {
  pdfColumnLines,
  pdfSelectedColumnLines,
  pdfColumnWidths,
} from "./pdfColumnLines";
const EMPTY_FIELDS = Object.freeze([]);

// Keep the report document independent from the shared, themed PDF controls.
const TablePdfViewer = ({
  title,
  columns,
  data,
  totalRows = data.length,
  detailFields = EMPTY_FIELDS,
  filename = "report.pdf",
  getRowLabel,
  maxDetailColumns,
  detailLayout = "table",
  compactHeader = true,
  summarySections = EMPTY_FIELDS,
  recordSections = EMPTY_FIELDS,
  recordTables = EMPTY_FIELDS,
}) => {
  const [expandedTables, setExpandedTables] = useState(() => new Set());
  const [hiddenTables, setHiddenTables] = useState(() => new Set());
  const [hiddenTableColumns, setHiddenTableColumns] = useState(() => new Map());
  const selectedRecordTables = useMemo(
    () =>
      recordTables
        .filter((table) => !hiddenTables.has(table.key))
        .map((table) => ({
          ...table,
          columns: table.columns.filter(
            (column) => !hiddenTableColumns.get(table.key)?.has(column.key),
          ),
        }))
        .filter((table) => table.columns.length),
    [recordTables, hiddenTables, hiddenTableColumns],
  );
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState("");
  const [hiddenColumns, setHiddenColumns] = useState(() => new Set());
  const [hiddenFields, setHiddenFields] = useState(() => new Map());
  const [expandedFilterKey, setExpandedFilterKey] = useState(null);
  const [includeDetails, setIncludeDetails] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [orientation, setOrientation] = useState("landscape");
  const columnFields = useMemo(
    () =>
      new Map(
        columns.map((column) => {
          if (column.fields?.length) return [column.key, column.fields];
          const lineCount = data.reduce(
            (maximum, row) =>
              Math.max(maximum, pdfColumnLines(column, row).length),
            0,
          );
          const fields = Array.from({ length: lineCount }, (_, index) => ({
            key: `line-${index}`,
            label:
              column.lineLabels?.[index] ||
              column.subfields?.[index]?.label ||
              `Value ${index + 1}`,
            value: (row) => pdfColumnLines(column, row)[index] ?? "—",
          }));
          return [column.key, fields];
        }),
      ),
    [columns, data],
  );
  const selectedColumns = useMemo(() => {
    const visible = columns.filter((column) => !hiddenColumns.has(column.key));
    const selected = visible.length ? visible : columns.slice(0, 1);
    const widths = pdfColumnWidths(selected);
    return selected.map((column, index) => {
      const hidden = hiddenFields.get(column.key) || new Set();
      const fields = columnFields.get(column.key) || EMPTY_FIELDS;
      return {
        ...column,
        width: widths[index],
        ...(column.fields?.length || fields.length > 1
          ? {
              lines: (row) =>
                pdfSelectedColumnLines(column, fields, row, hidden),
            }
          : {}),
      };
    });
  }, [columns, columnFields, hiddenColumns, hiddenFields]);

  const toggleField = (columnKey, fieldKey, checked) =>
    setHiddenFields((previous) => {
      const next = new Map(previous);
      const hidden = new Set(next.get(columnKey) || []);
      if (checked) hidden.delete(fieldKey);
      else hidden.add(fieldKey);
      if (hidden.size) next.set(columnKey, hidden);
      else next.delete(columnKey);
      return next;
    });
  const selectAllFields = (key) =>
    setHiddenFields((previous) => {
      const next = new Map(previous);
      next.delete(key);
      return next;
    });
  const clearFields = (key, fields) =>
    setHiddenFields((previous) => {
      const next = new Map(previous);
      next.set(key, new Set(fields.map((field) => field.key)));
      return next;
    });
  const toggleColumn = (key) =>
    setHiddenColumns((previous) => {
      const next = new Set(previous);
      if (selectedColumns.some((column) => column.key === key)) next.add(key);
      else next.delete(key);
      return next;
    });
  useEffect(() => {
    let active = true;
    getMonochromeLogo(companyLogo)
      .then((source) => {
        if (active) setLogo(source);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "The request failed. Please try again."));
      });
    return () => {
      active = false;
    };
  }, []);
  const document = useMemo(
    () => (
      <TableDocument
        title={title}
        columns={selectedColumns}
        data={data}
        totalRows={totalRows}
        logo={logo}
        detailFields={includeDetails ? detailFields : EMPTY_FIELDS}
        getRowLabel={getRowLabel}
        orientation={orientation}
        maxDetailColumns={maxDetailColumns}
        detailLayout={detailLayout}
        compactHeader={compactHeader}
        summarySections={summarySections}
        recordSections={recordSections}
        recordTables={selectedRecordTables}
      />
    ),
    [
      title,
      selectedColumns,
      data,
      totalRows,
      logo,
      includeDetails,
      detailFields,
      getRowLabel,
      orientation,
      maxDetailColumns,
      detailLayout,
      compactHeader,
      summarySections,
      recordSections,
      selectedRecordTables,
    ],
  );
  if (error)
    return (
      <p role="alert" className="p-4 text-red-600">
        {error}
      </p>
    );
  if (!logo)
    return (
      <div className="flex justify-center p-4">
        <WaveLoader label="Preparing print preview" />
      </div>
    );
  return (
    <GlobalPdfViewer
      onPreparingChange={setPreparing}
      initialZoom={orientation === "portrait" ? 0.75 : 1}
      printOrientation={orientation}
      title={title}
      filename={filename}
      beforePrintActions={
        <label className="global-pdf-orientation">
          <span className="sr-only">Report layout</span>
          <select
            aria-label="Report layout"
            value={orientation}
            onChange={(event) => setOrientation(event.target.value)}
          >
            <option value="landscape">Landscape</option>
            <option value="portrait">Portrait</option>
          </select>
        </label>
      }
      toolbarActions={
        <>
          <Popover className="global-pdf-column-picker">
            <Popover.Button
              aria-label="Choose print columns"
              title="Choose print columns"
            >
              <Icon icon="heroicons:ellipsis-vertical" />
            </Popover.Button>
            <Popover.Panel className="global-pdf-column-panel">
              <fieldset>
                <legend>Print columns</legend>
                <p>Choose columns and fields for preview and print.</p>
                {columns.map((column) => {
                  const checked = selectedColumns.some(
                    (selected) => selected.key === column.key,
                  );
                  const fields = columnFields.get(column.key) || EMPTY_FIELDS;
                  const hidden = hiddenFields.get(column.key) || new Set();
                  const selectedFieldCount = fields.filter(
                    (field) => !hidden.has(field.key),
                  ).length;
                  const expanded = expandedFilterKey === column.key;
                  return (
                    <div className="global-pdf-column-item" key={column.key}>
                      <div className="global-pdf-column-row">
                        <label className="global-pdf-column-toggle">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={checked && selectedColumns.length === 1}
                            onChange={() => toggleColumn(column.key)}
                          />
                          <span>{column.label}</span>
                        </label>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            className={`global-pdf-value-expander${hidden.size ? "has-filter" : ""}`}
                            aria-label={`${expanded ? "Hide" : "Show"} fields for ${column.label}${hidden.size ? `; ${hidden.size} hidden` : ""}`}
                            aria-expanded={expanded}
                            onClick={() => {
                              setExpandedFilterKey(
                                expanded ? null : column.key,
                              );
                            }}
                          >
                            <Icon
                              icon={
                                expanded
                                  ? "heroicons:chevron-down"
                                  : "heroicons:chevron-right"
                              }
                            />
                          </button>
                        )}
                      </div>
                      {fields.length > 1 && expanded && (
                        <div className="global-pdf-value-panel">
                          <div className="global-pdf-value-toolbar">
                            <span>
                              {selectedFieldCount} of {fields.length} fields
                            </span>
                            <div>
                              <button
                                type="button"
                                onClick={() => selectAllFields(column.key)}
                              >
                                Select all
                              </button>
                              <button
                                type="button"
                                onClick={() => clearFields(column.key, fields)}
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                          <div className="global-pdf-value-list">
                            {fields.map((field) => (
                              <label
                                className="global-pdf-value-option"
                                key={field.key}
                              >
                                <input
                                  type="checkbox"
                                  checked={!hidden.has(field.key)}
                                  onChange={(event) =>
                                    toggleField(
                                      column.key,
                                      field.key,
                                      event.target.checked,
                                    )
                                  }
                                />
                                <span>{field.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </fieldset>
              {recordTables.map((table) => (
                <fieldset key={table.key} className="global-pdf-detail-option">
                  <div className="global-pdf-column-row">
                    <label className="global-pdf-column-toggle">
                      <input
                        type="checkbox"
                        checked={!hiddenTables.has(table.key)}
                        onChange={(event) =>
                          setHiddenTables((previous) => {
                            const next = new Set(previous);
                            if (event.target.checked) next.delete(table.key);
                            else next.add(table.key);
                            return next;
                          })
                        }
                      />
                      <span>{table.label}</span>
                    </label>
                    <button
                      type="button"
                      className="global-pdf-value-expander"
                      aria-label={`${expandedTables.has(table.key) ? "Hide" : "Show"} columns for ${table.label}`}
                      aria-expanded={expandedTables.has(table.key)}
                      onClick={() =>
                        setExpandedTables((previous) => {
                          const next = new Set(previous);
                          if (next.has(table.key)) next.delete(table.key);
                          else next.add(table.key);
                          return next;
                        })
                      }
                    >
                      <Icon
                        icon={
                          expandedTables.has(table.key)
                            ? "heroicons:chevron-down"
                            : "heroicons:chevron-right"
                        }
                      />
                    </button>
                  </div>
                  {expandedTables.has(table.key) && (
                    <div className="global-pdf-value-panel">
                      {table.showColumnBulkActions !== false && (
                        <div className="global-pdf-value-toolbar">
                          <button
                            type="button"
                            onClick={() =>
                              setHiddenTableColumns((previous) => {
                                const next = new Map(previous);
                                next.delete(table.key);
                                return next;
                              })
                            }
                          >
                            Select all {table.label} columns
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHiddenTableColumns((previous) => {
                                const next = new Map(previous);
                                next.set(
                                  table.key,
                                  new Set(
                                    table.columns.map((column) => column.key),
                                  ),
                                );
                                return next;
                              })
                            }
                          >
                            Clear {table.label} columns
                          </button>
                        </div>
                      )}
                      <div className="global-pdf-value-list">
                        {table.columns.map((column) => (
                          <label
                            key={column.key}
                            className="global-pdf-value-option"
                          >
                            <input
                              type="checkbox"
                              aria-label={`${table.label}: ${column.label}`}
                              checked={
                                !hiddenTableColumns
                                  .get(table.key)
                                  ?.has(column.key)
                              }
                              disabled={hiddenTables.has(table.key)}
                              onChange={(event) =>
                                setHiddenTableColumns((previous) => {
                                  const next = new Map(previous);
                                  const hidden = new Set(
                                    next.get(table.key) || [],
                                  );
                                  if (event.target.checked)
                                    hidden.delete(column.key);
                                  else hidden.add(column.key);
                                  next.set(table.key, hidden);
                                  return next;
                                })
                              }
                            />
                            <span>{column.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </fieldset>
              ))}
              {detailFields.length > 0 && (
                <fieldset className="global-pdf-detail-option">
                  <legend>Expanded details</legend>
                  <label aria-busy={preparing}>
                    <input
                      type="checkbox"
                      checked={includeDetails}
                      disabled={preparing}
                      onChange={(event) => {
                        setPreparing(true);
                        setIncludeDetails(event.target.checked);
                      }}
                    />
                    <span>Include expanded details</span>
                    {preparing && (
                      <span
                        role="status"
                        className="global-pdf-inline-loading"
                        aria-label="Updating expanded details"
                      >
                        <Icon icon="heroicons:arrow-path" />
                      </span>
                    )}
                  </label>
                  <p>Print details below each record.</p>
                </fieldset>
              )}
              <p>
                Your selected layout is used for printing. Changing print
                options resets pen marks.
              </p>
              <footer>
                <span>
                  {totalRows} records · {selectedColumns.length} of{" "}
                  {columns.length} columns
                </span>
                <button
                  type="button"
                  onClick={() => setHiddenColumns(new Set())}
                >
                  Show all columns
                </button>
              </footer>
            </Popover.Panel>
          </Popover>
        </>
      }
    >
      {document}
    </GlobalPdfViewer>
  );
};
export default function PrintableTable(props) {
  if (props.dataSource)
    return (
      <ServerPrintPreview
        {...props}
        renderPreview={(partProps) => <TablePdfViewer {...partProps} />}
      />
    );
  if (
    props.batchPrint === false ||
    (props.data?.length || 0) <= PDF_BATCH_THRESHOLD
  )
    return <TablePdfViewer {...props} />;
  return (
    <BatchPrintPreview
      {...props}
      renderPreview={(partProps) => <TablePdfViewer {...partProps} />}
    />
  );
}
