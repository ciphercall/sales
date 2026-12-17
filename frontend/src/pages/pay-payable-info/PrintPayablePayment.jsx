import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";
import { paymentModeMapping } from "@/util/data";
import dayjs from "dayjs";

const columns = [
  "ID",
  "Voucher No",
  "Company",
  "Vendor",
  "Amount",
  "Paid Date",
  "Paid Type",
  "Payment Type",
  "Payment Mode",
  "Payment For",
  "Invoice Type",
  "Transaction No",
  "Ref",
  "Check No",
  "Check Date",
  "Note",
  "Status",
];

const getStatusLabel = (status) => {
  const value = Number(status);

  if (value === 0) return "Pending";
  if (value === 3) return "Authorized";
  if (value === 1) return "Approved";
  if (value === 2) return "Rejected";

  return "Unknown";
};

const getReceiverName = (ppi) => {
  if (ppi?.paidType === "Vendor" || Number(ppi?.paidType) === 3) {
    const name =
      ppi?.scmVendorName ||
      ppi?.vendor?.legalName ||
      ppi?.vendor?.vendorName ||
      ppi?.vendor?.name ||
      "N/A";

    const code =
      ppi?.scmVendorCode || ppi?.vendor?.vendorCode || ppi?.vendor?.code || "";

    return code ? `${name} (${code})` : name;
  }

  if (ppi?.paidType === "Dealer") {
    const name = ppi?.dealer?.tradeName || "N/A";
    const code = ppi?.dealer?.dealerCode || "";

    return code ? `${name} (${code})` : name;
  }

  if (ppi?.paidType === "Employee") {
    const name = ppi?.employee?.name || "N/A";
    const code = ppi?.employee?.code || "";

    return code ? `${name} (${code})` : name;
  }

  return "N/A";
};

const PrintPayablePayment = () => {
  const [ppinfos, setPaymentPayableInfos] = useState([]);
  const [rangeText, setRangeText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const filterPpInfoId = searchParams.get("filterPpInfoId") || "";
        const filterDealer = searchParams.get("filterDealer") || "";
        const filterCompany = searchParams.get("filterCompany") || "";
        const filterBank = searchParams.get("filterBank") || "";
        const filterStatus = searchParams.get("filterStatus") || "";
        const start = searchParams.get("start") || "";
        const end = searchParams.get("end") || "";

        const s =
          start && dayjs(start).isValid()
            ? dayjs(start).format("MMMM D, YYYY")
            : "";

        const e =
          end && dayjs(end).isValid() ? dayjs(end).format("MMMM D, YYYY") : "";

        if (!cancelled) {
          setRangeText(s && e ? `${s} - ${e}` : "");
        }

        const service = new PaymentPayableInfoService();

        const pageSize = 200;
        let page = 1;
        let allRows = [];
        let total = 0;

        do {
          const result = await service.getAll(
            filterPpInfoId,
            filterDealer,
            filterCompany,
            filterBank,
            filterStatus,
            start,
            end,
            page,
            pageSize,
          );

          if (cancelled) return;

          const rows = Array.isArray(result?.mergedData)
            ? result.mergedData
            : [];

          total = Number(result?.total ?? 0);
          allRows.push(...rows);

          if (
            rows.length === 0 ||
            rows.length < pageSize ||
            allRows.length >= total
          ) {
            break;
          }

          page++;
        } while (!cancelled);

        if (!cancelled) {
          const transformedData = allRows.map((pri) => ({
            ...pri,
            paymentMode: paymentModeMapping[pri.paymentMode] || "Unknown",
          }));

          setPaymentPayableInfos(transformedData);
        }
      } catch (err) {
        console.error("Print Payment Payable error:", err);

        if (!cancelled) {
          setError("Failed to load Payment Payable data. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const print = () => {
    if (!loading && !error) {
      window.print();
    }
  };

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text={loading ? "Loading..." : "Print"}
          icon="heroicons:printer"
          disabled={loading || !!error}
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/pp-infos">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-2 text-center text-xl font-bold">Payment Payable</h2>

      {rangeText && (
        <div className="mb-2 text-center text-sm font-bold">{rangeText}</div>
      )}

      {loading && (
        <div className="py-5 text-center print:hidden">
          Loading Payment Payable data...
        </div>
      )}

      {error && <div className="py-5 text-center text-red-600">{error}</div>}

      {!loading && !error && (
        <>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 text-xs dark:border-slate-700">
              <thead>
                <tr>
                  {columns.map((column, i) => (
                    <Th key={i}>{column}</Th>
                  ))}
                </tr>
              </thead>

              <tbody className="bg-white">
                {ppinfos.map((ppi, i) => (
                  <tr key={ppi.id ?? i}>
                    <Td>{ppi.id}</Td>
                    <Td>{ppi.voucherNo}</Td>
                    <Td>{ppi.company?.nameEn || "N/A"}</Td>
                    <Td>{getReceiverName(ppi)}</Td>
                    <Td>{ppi.amount}</Td>
                    <Td>{ppi.paidDate}</Td>
                    <Td>{ppi.paidType}</Td>
                    <Td>{ppi.bank?.bankName || "N/A"}</Td>
                    <Td>{ppi.paymentMode}</Td>
                    <Td>{ppi.pFor?.name || "N/A"}</Td>
                    <Td>{ppi.invoiceType || "N/A"}</Td>
                    <Td>{ppi.trxId || "N/A"}</Td>
                    <Td>{ppi.ref || "N/A"}</Td>
                    <Td>{ppi.checkNo || "N/A"}</Td>
                    <Td>{ppi.checkDate || "N/A"}</Td>
                    <Td>{ppi.note || "N/A"}</Td>
                    <Td>{getStatusLabel(ppi.status)}</Td>
                  </tr>
                ))}

                {ppinfos.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="py-4 text-center">
                      No Payment Payable data found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-6 hidden w-full justify-between text-sm print:flex">
            <div className="text-center">
              <Signature name="Prepared By" />
            </div>

            <div className="text-center">
              <Signature name="Approved By" />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PrintPayablePayment;
