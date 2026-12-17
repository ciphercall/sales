import { useRef } from "react";
import { createPortal } from "react-dom";
import { useReactToPrint } from "react-to-print";
import Icon from "@/components/ui/Icon";
import companyLogo from "@/assets/images/logo/logo.svg";

export function ViewPrintHeader() {
  return (
    <header
      style={{
        position: "relative",
        minHeight: 76,
        borderBottom: "1px solid #111",
        padding: "4px 70px 12px",
        textAlign: "center",
        marginBottom: 18,
        color: "#111",
      }}
    >
      <img
        src={companyLogo}
        alt="Demo Trading Ltd."
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 60,
          height: 65,
          objectFit: "contain",
          filter: "grayscale(1)",
        }}
      />
      <h1
        style={{
          fontSize: 21,
          lineHeight: "28px",
          fontWeight: 700,
          margin: "0 0 2px",
        }}
      >
        Demo Trading Ltd.
      </h1>
      <p style={{ fontSize: 10, lineHeight: "15px", margin: 0 }}>
        <strong>OFFICE:</strong> 123 Business Avenue, Suite 500, Dhaka-1217. +880 1700-000001 (Office) · +880 1700-000013 (IP)
      </p>
      <p style={{ fontSize: 10, lineHeight: "15px", margin: 0 }}>
        <strong>FACTORY:</strong> 45 Industrial Estate, Gazipur,
        Mobile: +880 1700-000002
      </p>
    </header>
  );
}

/** Reusable detail view with a company header and an isolated A4 print area. */
export default function GlobalViewPrint({
  children,
  title,
  documentTitle = title,
  landscape = false,
  header = <ViewPrintHeader />,
  printStyles = "",
  printTarget,
  signatureLabels = ["Prepared By", "Checked By", "Authorized By"],
  canPrint = true,
}) {
  const contentRef = useRef(null);
  const print = useReactToPrint({
    contentRef,
    documentTitle,
    pageStyle: `@page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 0 !important; }
      @media print {
        html, body { margin: 0 !important; padding: 0 !important; height: auto !important; background: #fff !important; color: #111 !important; }
        .global-view-print { box-sizing: border-box; width: 100% !important; margin: 0 !important; padding: 10mm !important; font-family: Arial, sans-serif; }
        .global-view-print, .global-view-print * { color: #111 !important; background-color: transparent !important; box-shadow: none !important; border-color: #cbd5e1 !important; }
        .global-view-print header { border-color: #111 !important; }
        .global-view-print section { break-inside: avoid; }
        .global-view-print * { box-sizing: border-box; }
        .global-view-print p, .global-view-print dd { overflow-wrap: anywhere; }
        ${printStyles}
      }`,
  });
  const printButton = (
    <button
      type="button"
      onClick={() => print()}
      aria-label="Print details"
      title="Print"
      className="btn btn-sm inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-white hover:bg-teal-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
    >
      <Icon icon="heroicons-outline:printer" className="text-lg" />
      Print
    </button>
  );
  return (
    <>
      {canPrint &&
        (printTarget ? (
          createPortal(printButton, printTarget)
        ) : (
          <div className="mb-4 flex justify-end">{printButton}</div>
        ))}
      <div ref={contentRef} className="global-view-print">
        <div className="hidden print:block">
          {header}
          {title && (
            <h2
              style={{
                fontSize: 16,
                fontWeight: 700,
                textAlign: "center",
                margin: "0 0 16px",
              }}
            >
              {title}
            </h2>
          )}
        </div>
        {children}
        {
          <div
            className="global-view-print-signatures hidden print:block"
            style={{ marginTop: "25mm", breakInside: "avoid" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12mm",
              }}
            >
              {signatureLabels.map((label) => (
                <div
                  key={label}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    borderTop: "1px solid #111",
                    paddingTop: 8,
                    fontSize: 11,
                  }}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
        }
      </div>
    </>
  );
}
