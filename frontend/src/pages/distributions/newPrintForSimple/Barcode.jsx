// Barcode.jsx
import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

const Barcode = ({ value, h = 30 }) => {
  const svgRef = useRef(null);

  useEffect(() => {
    if (svgRef.current) {
      JsBarcode(svgRef.current, value, {
        format: "CODE128", // works with letters + numbers
        width: 1,
        height: h,
        displayValue: true,
        fontSize: 12,
      });
    }
  }, [value, h]);

  return <svg ref={svgRef} style={{ width: 70 }} />;
};

export default Barcode;
