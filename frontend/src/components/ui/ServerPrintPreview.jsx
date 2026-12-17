import { useEffect, useRef, useState } from "react";
import PrintOptions from "./PrintOptions";
import WaveLoader from "./WaveLoader";
import { printPartBounds } from "./pdfBatchParts";
export default function ServerPrintPreview({
  dataSource,
  renderPreview,
  ...props
}) {
  const [source] = useState(dataSource);
  const total = Number(source.total || 0);
  const [optionsOpen, setOptionsOpen] = useState(total > 500),
    [plan, setPlan] = useState(null),
    [part, setPart] = useState(0),
    [rows, setRows] = useState(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [progress, setProgress] = useState(0);
  const requestSequence = useRef(0);
  async function load(options, index) {
    const request = ++requestSequence.current;
    setPlan(options);
    setPart(index);
    setRows(null);
    setLoading(true);
    setError("");
    setProgress(0);
    const bounds = printPartBounds(total, options, index);
    try {
      const records = [];
      const size = source.pageSize;
      for (
        let page = Math.floor((bounds.from - 1) / size) + 1;
        page <= Math.floor((bounds.to - 1) / size) + 1;
        page++
      ) {
        let timer;
        let response;
        try {
          response = await Promise.race([
            source.fetchPage(page, size),
            new Promise((_, reject) => {
              timer = setTimeout(
                () =>
                  reject(
                    new Error(
                      "Print data request timed out. Please retry this part.",
                    ),
                  ),
                25000,
              );
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
        if (request !== requestSequence.current) return;
        const batch = Array.isArray(response)
          ? response
          : response.mergedData || response.data || [];
        const offset = (page - 1) * size;
        records.push(
          ...batch.slice(
            Math.max(0, bounds.from - 1 - offset),
            Math.min(batch.length, bounds.to - offset),
          ),
        );
        setProgress(records.length);
      }
      if (records.length !== bounds.to - bounds.from + 1)
        throw new Error(
          `Received ${records.length} of ${bounds.to - bounds.from + 1} records for this part.`,
        );
      setRows(records);
    } catch (err) {
      if (request === requestSequence.current)
        setError(err.message || "Could not load print records.");
    } finally {
      if (request === requestSequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    if (total <= 500) {
      if (total === 0) setRows([]);
      else load({ mode: "all", size: 500 }, 0);
    }
    return () => {
      requestSequence.current++;
    };
  }, []);
  const generate = (options) => {
    setOptionsOpen(false);
    if (options.mode === "current") {
      requestSequence.current++;
      setPlan(null);
      setPart(0);
      setLoading(false);
      setError("");
      setRows(source.currentData || []);
    } else load(options, 0);
  };
  const bounds = plan ? printPartBounds(total, plan, part) : null;
  const close = () => {
    requestSequence.current++;
    setPlan(null);
    setRows(null);
    setLoading(false);
    setError("");
  };
  const cancelOptions = () => {
    setOptionsOpen(false);
    close();
    props.onCancel?.();
  };
  const summary = rows
    ? props.summaryForData
      ? props.summaryForData(rows)
      : props.summarySections || []
    : [];
  return (
    <div>
      {optionsOpen && (
        <PrintOptions
          title={`Print ${props.title || "Report"}`}
          total={total}
          onClose={cancelOptions}
          onGenerate={generate}
        />
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-950/30">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">
            {total.toLocaleString()} total records
          </span>
          {bounds && (
            <>
              <label className="text-sm">
                PDF Part
                <select
                  aria-label="PDF Part"
                  value={bounds.part}
                  disabled={loading}
                  onChange={(event) => load(plan, Number(event.target.value))}
                  className="ml-2 rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
                >
                  {Array.from({ length: bounds.count }, (_, index) => {
                    const range = printPartBounds(total, plan, index);
                    return (
                      <option key={index} value={index}>
                        Part {index + 1} · records {range.from}–{range.to}
                      </option>
                    );
                  })}
                </select>
              </label>
              <button
                type="button"
                disabled={loading || part === 0}
                onClick={() => load(plan, part - 1)}
                className="btn btn-sm border border-slate-300 disabled:opacity-40 dark:border-slate-600"
              >
                Previous part
              </button>
              <button
                type="button"
                disabled={loading || part + 1 === bounds.count}
                onClick={() => load(plan, part + 1)}
                className="btn btn-sm border border-slate-300 disabled:opacity-40 dark:border-slate-600"
              >
                Next part
              </button>
            </>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => setOptionsOpen(true)}
            className="btn btn-sm bg-teal-700 text-white"
          >
            Print Options
          </button>
          {(plan || rows) && (
            <button
              type="button"
              onClick={close}
              className="btn btn-sm border border-slate-300 dark:border-slate-600"
            >
              Close Preview
            </button>
          )}
        </div>
      </div>
      {loading ? (
        <section className="p-5">
          <WaveLoader label="Loading print records" />
          <p role="status" className="mt-2 text-sm">
            {progress} of {bounds ? bounds.to - bounds.from + 1 : 0} records
            loaded…
          </p>
        </section>
      ) : error ? (
        <div role="alert" className="p-4 text-danger-500">
          {error}
          <button
            type="button"
            className="btn btn-sm ml-3 border"
            onClick={() => load(plan, part)}
          >
            Retry part
          </button>
        </div>
      ) : rows ? (
        renderPreview({
          ...props,
          data: rows,
          totalRows: props.showPartSummary === false ? total : rows.length,
          title: bounds ? `${props.title} · Part ${part + 1}` : props.title,
          filename: bounds
            ? (props.filename || "report.pdf").replace(/\.pdf$/i, "") +
              `-part-${part + 1}.pdf`
            : props.filename,
          summarySections:
            props.showPartSummary === false
              ? summary
              : [
                  {
                    title: bounds ? "Selected Part" : "Current Page",
                    inline: true,
                    fields: [
                      { label: "Records", value: rows.length },
                      { label: "Full report", value: total },
                      ...(bounds
                        ? [
                            {
                              label: "Record range",
                              value: `${bounds.from}–${bounds.to}`,
                            },
                          ]
                        : []),
                    ],
                  },
                  ...summary,
                ],
        })
      ) : (
        <p className="p-5 text-center text-sm">
          Choose Print Options to prepare a preview.
        </p>
      )}
    </div>
  );
}
