import Barcode from "@/pages/distributions/newPrintForSimple/Barcode.jsx";
import clsx from "clsx";

export default function PrintHeader({
  reference,
  number,
  barcode,
  printLevel,
}) {
  return (
    <div>
      <header
        className={clsx(
          "mb-2 border-b border-gray-300 pb-2 text-center",
          reference ? "flex items-center justify-between" : "mx-auto w-full",
        )}
      >
        {reference && (
          <div className="rounded bg-gray-900 px-2 py-1 text-sm font-bold text-white">
            {reference} কপি
          </div>
        )}
        <div>
          <p
            className={clsx(
              "mt-1 pb-2 font-bold text-gray-950",
              printLevel ? "text-3xl" : "text-xl",
            )}
          >
            Demo Trading Ltd.
          </p>
          <p
            className={clsx(
              printLevel ? "text-sm" : "text-[10px] leading-tight",
            )}
          >
            OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
          </p>
          <p
            className={clsx(
              printLevel ? "text-sm" : "text-[10px] leading-tight",
            )}
          >
            Mobile: +880 1700-000001, +880 1700-000005, +880 1700-000006 (Office) +880 2-000-0000
          </p>
          <p
            className={clsx(
              printLevel ? "text-sm" : "text-[10px] leading-tight",
            )}
          >
            FARM: 45 Industrial Estate, Gazipur, Mobile: +880 1700-000007
          </p>

          {printLevel && (
            <p className="text-bold mt-6 text-lg text-gray-950">{printLevel}</p>
          )}
        </div>
        {/* bar code*/}
        <div className="mt-1 text-sm font-medium">
          {barcode && <Barcode value={number} />}
        </div>
      </header>
    </div>
  );
}
