import { useMemo, useState } from "react";
import PrintOptions from "./PrintOptions";
import { printPartBounds, printPartData } from "./pdfBatchParts";
export default function BatchPrintPreview({ renderPreview, ...props }) {
  const { data, title, filename = "report.pdf" } = props;
  const [optionsOpen, setOptionsOpen] = useState(true),
    [selection, setSelection] = useState(null),
    [part, setPart] = useState(0),
    [closed, setClosed] = useState(false);
  // A new report must not inherit another report's record range.
  const validSelection = selection?.source === data ? selection : null;
  const bounds = validSelection
    ? printPartBounds(data.length, validSelection, part)
    : null;
  const rows = useMemo(
    () => (bounds ? printPartData(data, bounds) : []),
    [data, bounds?.from, bounds?.to],
  );
  const openOptions = optionsOpen || (!validSelection && !closed);
  const fields = bounds
    ? [
        { label: "PDF Part", value: `${bounds.part + 1} of ${bounds.count}` },
        { label: "Records in this part", value: `${bounds.from}–${bounds.to}` },
        { label: "Full report records", value: data.length },
      ]
    : [];
  return (
    <div>
      {openOptions && (
        <PrintOptions
          title={`Print ${title || "Report"}`}
          total={data.length}
          allowCurrentPage={false}
          onClose={() => {
            setOptionsOpen(false);
            setClosed(true);
          }}
          onGenerate={(options) => {
            setSelection({ ...options, source: data });
            setPart(0);
            setClosed(false);
            setOptionsOpen(false);
          }}
        />
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-950/30">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">
            {data.length.toLocaleString()} records
          </span>
          {bounds && !closed && (
            <>
              <label className="text-sm">
                PDF Part
                <select
                  aria-label="PDF Part"
                  value={bounds.part}
                  onChange={(event) => setPart(Number(event.target.value))}
                  className="ml-2 rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
                >
                  {Array.from({ length: bounds.count }, (_, index) => {
                    const range = printPartBounds(
                      data.length,
                      validSelection,
                      index,
                    );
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
                disabled={bounds.part === 0}
                onClick={() => setPart(bounds.part - 1)}
                className="btn btn-sm border border-slate-300 disabled:opacity-40 dark:border-slate-600"
              >
                Previous part
              </button>
              <button
                type="button"
                disabled={bounds.part + 1 === bounds.count}
                onClick={() => setPart(bounds.part + 1)}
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
            onClick={() => setOptionsOpen(true)}
            className="btn btn-sm bg-teal-700 text-white"
          >
            Print Options
          </button>
          {bounds && !closed && (
            <button
              type="button"
              onClick={() => setClosed(true)}
              className="btn btn-sm border border-slate-300 dark:border-slate-600"
            >
              Close Preview
            </button>
          )}
        </div>
      </div>
      {bounds && !closed ? (
        renderPreview({
          ...props,
          data: rows,
          title: `${title} · Part ${bounds.part + 1}`,
          filename:
            filename.replace(/\.pdf$/i, "") + `-part-${bounds.part + 1}.pdf`,
          totalRows: rows.length,
          summarySections: [
            { title: "Print Range", inline: true, fields },
            ...(props.summarySections || []).map((section) => ({
              ...section,
              title: section.title
                ? `${section.title} (full report)`
                : "Full report",
            })),
          ],
        })
      ) : (
        <p className="rounded-lg border border-slate-200 p-5 text-center text-sm dark:border-slate-700">
          Choose a record range and 500 or 1000 records per PDF to generate the
          preview.
        </p>
      )}
    </div>
  );
}
