export default function PrintFooter({ poweredBy }) {
  return (
    <>
      <footer className="mt-10">
        <div className="grid grid-cols-4 gap-2 text-[11px]">
          <p className="border-t border-gray-400 pt-2 text-center">
            Prepared By
          </p>
          <p className="border-t border-gray-400 pt-2 text-center">
            Approved By
          </p>
          <p className="border-t border-gray-400 pt-2 text-center">
            Delivered By
          </p>
          <p className="border-t border-gray-400 pt-2 text-center">
            Received By
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between text-center text-[10px] text-gray-900">
          <p>Generated on: {new Date().toLocaleString()}</p>
          <p>Powered by ERP • {poweredBy}</p>
        </div>
      </footer>
    </>
  );
}
