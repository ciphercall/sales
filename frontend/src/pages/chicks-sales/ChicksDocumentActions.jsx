import React from "react";
import { FaRegFilePdf, FaWhatsapp } from "react-icons/fa";
import { MdOutlineMail } from "react-icons/md";
import Button from "@/components/ui/Button";

export default function ChicksDocumentActions({ onPrint }) {
  const cls =
    "rounded-lg bg-amber-500 px-4 py-3 text-slate-900 hover:bg-amber-400";
  return (
    <div className="no-print mt-6 flex items-center justify-center gap-2">
      <Button
        onClick={onPrint}
        text="Print"
        icon="heroicons:printer"
        className={cls}
      />
      <button
        type="button"
        title="Download PDF"
        aria-label="Download PDF"
        className={cls}
      >
        <FaRegFilePdf size={18} />
      </button>
      <button type="button" title="Email" aria-label="Email" className={cls}>
        <MdOutlineMail size={18} />
      </button>
      <button
        type="button"
        title="WhatsApp"
        aria-label="WhatsApp"
        className={cls}
      >
        <FaWhatsapp size={18} />
      </button>
    </div>
  );
}
