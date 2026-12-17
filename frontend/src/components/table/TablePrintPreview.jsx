import { PDFViewer } from "@react-pdf/renderer";

export default function TablePrintPreview({
  children,
  title = "Table Print",
  height = "650px",
}) {
  return (
    <PDFViewer width="100%" height={height} title={title}>
      {children}
    </PDFViewer>
  );
}
