import { useEffect, useRef, useState } from "react";
import { Dialog } from "@headlessui/react";
import Select from "react-select";
import { Chart } from "chart.js";
import GlobalPdfViewer from "@/components/printing/GlobalPdfViewer";
import ChicksDashboardPdf from "./ChicksDashboardPdf.jsx";
import { PrintPreviewContext } from "./ui.jsx";
import "./print.css";

export default function ChicksPrintPreview({
  sections,
  startDate,
  endDate,
  loading,
  hasData,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [preview, setPreview] = useState(null);
  const [pdfSections, setPdfSections] = useState(null);
  const [printError, setPrintError] = useState("");
  const contentRef = useRef(null);
  const options = sections.map(({ id, label }) => ({ value: id, label }));
  const selected = sections.filter(({ id }) => selectedIds.includes(id));

  useEffect(() => {
    if (!preview) return;
    const frame = requestAnimationFrame(() => {
      try {
        const captured = preview.sections.map(({ id, label }, index) => {
          const element = contentRef.current.children[index];
          const charts = Array.from(element.querySelectorAll("canvas")).map(
            (canvas) => {
              Chart.getChart(canvas)?.stop();
              Chart.getChart(canvas)?.update("none");
              return {
                src: canvas.toDataURL("image/png"),
                width: canvas.width,
                height: canvas.height,
              };
            },
          );
          const readRows = (rows) =>
            Array.from(rows).map((row) =>
              Array.from(row.cells).map((cell) => ({
                text: cell.innerText.trim(),
                span: cell.colSpan,
                align:
                  getComputedStyle(cell).textAlign === "right"
                    ? "right"
                    : "left",
              })),
            );
          const tables = Array.from(element.querySelectorAll("table")).map(
            (table) => ({
              headers: readRows(table.tHead?.rows || []),
              rows: readRows(
                Array.from(table.tBodies).flatMap((body) =>
                  Array.from(body.rows),
                ),
              ),
              footer: readRows(table.tFoot?.rows || []),
            }),
          );
          const walker = document.createTreeWalker(
            element,
            NodeFilter.SHOW_TEXT,
          );
          const notes = [];
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (
              !node.parentElement.closest('table, [data-print-tab="inactive"]')
            ) {
              const value = node.textContent.trim();
              if (value) notes.push(value);
            }
          }
          return { id, label, charts, tables, notes: notes.join("  ") };
        });
        setPdfSections(captured);
      } catch (error) {
        console.error("Unable to prepare dashboard PDF", error);
        setPrintError(
          "Unable to prepare PDF. Close the preview and try again.",
        );
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [preview]);

  if (!sections.length) return null;

  return (
    <>
      <div className="relative z-30 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
        <label
          htmlFor="chicks-print-sections"
          className="text-sm font-medium text-gray-700 dark:text-gray-200"
        >
          Select charts / tables to print
        </label>
        <div className="min-w-[240px] flex-1 text-sm text-gray-800">
          <Select
            classNamePrefix="chicks-print-select"
            styles={{ menu: (base) => ({ ...base, zIndex: 50 }) }}
            inputId="chicks-print-sections"
            isMulti
            options={options}
            value={options.filter(({ value }) => selectedIds.includes(value))}
            onChange={(items) =>
              setSelectedIds((items || []).map(({ value }) => value))
            }
            placeholder="Choose charts and tables…"
            closeMenuOnSelect={false}
          />
        </div>
        <button
          type="button"
          className="btn btn-sm border border-gray-300 dark:text-gray-200"
          onClick={() => setSelectedIds(sections.map(({ id }) => id))}
        >
          Select all
        </button>
        <button
          type="button"
          className="btn btn-sm border border-gray-300 dark:text-gray-200"
          onClick={() => setSelectedIds([])}
        >
          Clear
        </button>
        <button
          type="button"
          className="btn btn-sm bg-primary-600 text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!selected.length || loading || !hasData}
          onClick={() => {
            setPrintError("");
            setPdfSections(null);
            setPreview({
              sections: selected,
              startDate,
              endDate,
              generatedAt: new Date().toLocaleString(),
            });
          }}
        >
          PDF Preview (New) ({selected.length})
        </button>
      </div>

      <Dialog
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        className="relative z-[1000]"
      >
        <div className="bg-black/60 fixed inset-0" aria-hidden="true" />
        <div className="fixed inset-0 overflow-y-auto p-3 sm:p-6">
          <Dialog.Panel className="mx-auto flex max-h-[94vh] max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b p-4">
              <div>
                <Dialog.Title className="text-lg font-semibold text-gray-900">
                  Chicks Sales Dashboard — Print Preview
                </Dialog.Title>
                <p className="text-sm text-gray-500">
                  {preview?.sections.length} selected sections · Print or save
                  as PDF
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="btn btn-sm border border-gray-300 text-gray-700"
                >
                  Close
                </button>
              </div>
            </div>
            {printError && (
              <p role="alert" className="px-4 py-2 text-red-600">
                {printError}
              </p>
            )}
            <div className="min-h-0 overflow-auto bg-gray-100">
              {pdfSections ? (
                <GlobalPdfViewer
                  title="Chicks Sales Dashboard PDF Preview"
                  height="78vh"
                >
                  <ChicksDashboardPdf
                    preview={preview}
                    sections={pdfSections}
                  />
                </GlobalPdfViewer>
              ) : (
                !printError && (
                  <p role="status" className="p-8 text-center text-gray-600">
                    Preparing PDF…
                  </p>
                )
              )}
            </div>
            {preview && !pdfSections && !printError && (
              <div
                aria-hidden="true"
                style={{
                  position: "fixed",
                  left: "-20000px",
                  top: 0,
                  width: 1100,
                  pointerEvents: "none",
                }}
              >
                <div
                  ref={contentRef}
                  className="chicks-print-document space-y-5 bg-white p-6 text-gray-800"
                >
                  <PrintPreviewContext.Provider value={true}>
                    {preview.sections.map(({ id, content }) => (
                      <section key={id}>{content}</section>
                    ))}
                  </PrintPreviewContext.Provider>
                </div>
              </div>
            )}
          </Dialog.Panel>
        </div>
      </Dialog>
    </>
  );
}
