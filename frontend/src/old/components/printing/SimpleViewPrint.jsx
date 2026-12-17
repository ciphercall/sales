import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { PrinterIcon } from "@heroicons/react/24/solid";
import HeaderCom from "@/old/components/printing/HeaderCom.jsx";
import clsx from "clsx";

export default function SimpleViewPrint({
  poweredBy = "Sales & Accounts",
  children,
  documentTitle,
  landscape = false,
  view,
  iconClassName,
  sharedView = false,
  printHeader,
  printFooter,
  hidePrintButton = false,
}) {
  const componentRef = useRef(null);
  const orientation = landscape ? "landscape" : "portrait";
  const pageStyle = `
    @page {
      size: A4 ${orientation};
      margin: 8mm;
    }

    @media print {
      html, body {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
    }
  `;

  const printFn = useReactToPrint({
    contentRef: componentRef,
    documentTitle: documentTitle,
    pageStyle,
  });

  return (
    <>
      {/* Print Button */}
      <div
        className={hidePrintButton ? "hidden" : "flex justify-end print:hidden"}
      >
        <PrinterIcon
          onClick={printFn}
          className={clsx(
            iconClassName
              ? iconClassName
              : "h-7 w-7 cursor-pointer text-blue-600 hover:text-green-600",
          )}
        />
      </div>

      {sharedView ? (
        <div ref={componentRef} className="text-sm">
          <style>{`
            @page {
              size: A4 ${orientation};
              margin: 8mm;
            }

            @media print {
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #000; padding: 2px; }
              th { background: #eee; font-weight: bold; }
              h2, h3 { margin-top: 10px; margin-bottom: 5px; }
            }
          `}</style>

          <div className="hidden print:block">
            <HeaderCom />
            {printHeader}
          </div>

          {typeof view === "function" ? view(printFn) : view}

          <div className="hidden print:block">{printFooter}</div>

          <p className="mt-6 hidden text-right text-xs print:block">
            Powered by {poweredBy}
          </p>
        </div>
      ) : typeof view === "function" ? (
        view(printFn)
      ) : (
        view
      )}

      {/* ------------------------------------- */}
      {/* 2️⃣ PRINT UI ONLY                       */}
      {/* ------------------------------------- */}
      {!sharedView && (
        <div className="hidden print:block">
          <div ref={componentRef} className="p-4 text-sm">
            <style>{`
  @page {
    size: A4 ${orientation};
    margin: 8mm;
  }

  @media print {
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #000; padding: 2px; }
    th { background: #eee; font-weight: bold; }
    h2, h3 { margin-top: 10px; margin-bottom: 5px; }
  }
`}</style>

            <HeaderCom />

            {children}

            <p className="mt-6 text-right text-xs">Powered by {poweredBy}</p>
          </div>
        </div>
      )}
    </>
  );
}
