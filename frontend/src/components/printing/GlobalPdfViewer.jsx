import React from "react";
import { PDFViewer } from "@react-pdf/renderer";

// Pass any react-pdf Document as children. Controls belong to the native viewer.
export default function GlobalPdfViewer({
  children,
  title = "Print preview",
  height = 800,
}) {
  return (
    <PDFViewer
      title={title}
      width="100%"
      height={height}
      showToolbar
      style={{ width: "100%", height, border: 0, backgroundColor: "#2e2e2e" }}
    >
      {children}
    </PDFViewer>
  );
}
