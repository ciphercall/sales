import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import ExpenedDesertService from "@/services/ExpenedDesertService.js";
import { paymentModeMapping } from "@/old/util/data.js";
import dayjs from "dayjs";
import Signature from "@/old/components/ui/Signature.jsx";

const PrintExpenedDesert = () => {
  const [expenedDeserts, setExpenedDesertInfos] = useState([]);
  const [rangeText, setRangeText] = useState(""); //date
  const [searchParams] = useSearchParams();

  // Fetch Expened Desert Data
  async function getAll(sp = null) {
    try {
      let filterExpenedDesertId,
        filterDealer,
        filterCompany,
        filterPaymentFor,
        filterBank,
        filterAmount,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 3000;
      if (sp) {
        filterExpenedDesertId = sp.get("filterExpenedDesertId");
        filterDealer = sp.get("filterDealer");
        filterCompany = sp.get("filterCompany");
        filterPaymentFor = sp.get("filterPaymentFor");
        filterBank = sp.get("filterBank");
        filterAmount = sp.get("filterAmount");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");

        // ---------- NEW: build date range text (dash format) ----------
        const s =
          start && dayjs(start).isValid()
            ? dayjs(start).format("MMMM D, YYYY")
            : "";
        const e =
          end && dayjs(end).isValid() ? dayjs(end).format("MMMM D, YYYY") : "";
        setRangeText(s && e ? `${s} - ${e}` : ""); // only show when both present
        // --------------------------------------------------------------
      }
      const data = await new ExpenedDesertService().getAll(
        filterExpenedDesertId,
        filterDealer,
        filterCompany,
        filterPaymentFor,
        filterBank,
        filterAmount,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );

      // const formattedData = data.mergedData
      const formattedData = (data.mergedData || [])
        .slice()
        .sort((a, b) =>
          (a?.dealer?.tradeName || "").localeCompare(
            b?.dealer?.tradeName || "",
            undefined,
            { sensitivity: "base" },
          ),
        )
        .map((pri) => ({
          ...pri,
          paymentMode: paymentModeMapping[pri.paymentMode] || "Unknown",
          company: pri?.company?.nameEn || "N/A",
          dealer: `${pri?.dealer?.tradeName || "N/A"} (${
            pri?.dealer?.dealerCode || "N/A"
          })`,
          bank: pri?.bank?.bankName || "N/A",
          shortName: pri?.bank?.shortName || "N/A",
        }));

      setExpenedDesertInfos(formattedData);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(searchParams);
  }, []);

  // Calculate Total Amount
  const totalAmount = useMemo(() => {
    return expenedDeserts.reduce(
      (acc, pri) => acc + parseFloat(pri.amount || 0),
      0,
    );
  }, [expenedDeserts]);

  function print() {
    window.print();
  }

  return (
    <div className="print-container">
      <LetterHead />

      {/* Print & Back Buttons (only visible on screen) */}
      <div className="button-group no-print">
        <Button
          onClick={print}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-accounts/expenditure-vouchers">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2
        className="mb-2 text-center text-xl font-bold"
        style={{ color: "#000000", fontWeight: "bold" }}
      >
        Expenditure
      </h2>
      {/* ---------- NEW: Filtered date range just under the title ---------- */}
      {rangeText ? (
        <div className="mb-2 text-center text-sm font-bold">{rangeText}</div>
      ) : null}
      {/* ------------------------------------------------------------------- */}
      {/* Table Container */}
      <div className="table-wrapper">
        <table className="styled-table">
          <thead>
            <tr>
              <th>SN</th>
              <th>Com. & Voucher</th>
              <th>Voucher Date</th>
              <th>PayFor</th>
              <th>Dealer</th>
              <th>Amount</th>
              <th>Bank INFO</th>

              <th>Type</th>
              {/* <th>Rec Type</th>
              <th>Invoice Type</th> */}

              {/* <th>Pay Mode</th> */}
              <th>Tran&Ref</th>
              <th>Check</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {expenedDeserts.map((pri, i) => (
              <tr key={i}>
                <td className="">{i + 1}</td>
                <td>
                  <div className="company-voucher">
                    <span className="company font-semibold">{pri.company}</span>
                    <br />
                    <span className="voucher">V: ({pri.voucherNo})</span>
                  </div>
                </td>
                <td>
                  {pri.recDate && dayjs(pri.recDate).isValid()
                    ? dayjs(pri.recDate).format("MMMM D, YYYY")
                    : "N/A"}
                </td>
                <td>{pri.pFor?.name || "N/A"}</td>
                <td>{pri.dealer}</td>
                <td className="font-bold">{pri.amount}</td>
                {/* <td className="font-semibold">{pri.shortName || "N/A"}</td> */}
                <td className="font-semibold">
                  <div>
                    <span>{pri.shortName || "N/A"}</span>
                    <br />
                    <span className="text-[11px]">
                      PM:
                      {pri.paymentMode || "N/A"}
                    </span>
                  </div>
                </td>
                <td className="">
                  <div>
                    <span>
                      <strong>Rec:</strong>
                      {pri.recType || "N/A"}
                    </span>
                    <br />
                    <span>
                      <strong>Inv:</strong>
                      {pri.invoiceType || "N/A"}
                    </span>
                  </div>
                </td>

                {/* <td>{pri.recType}</td>
                <td>{pri.invoiceType}</td> */}
                {/* <td>{pri.paymentMode}</td> */}
                {/* <td>{pri.trxId || "N/A"}</td>
                <td>{pri.ref || "N/A"}</td> */}

                <td>
                  <div>
                    <span>{pri.ref || "N/A"}</span>
                    <br />
                    <span>{pri.trxId || "N/A"}</span>
                  </div>
                </td>
                <td>
                  <div>
                    <span>{pri.checkNo || "N/A"}</span>
                    <br />
                    <span>
                      {pri.checkDate && dayjs(pri.checkDate).isValid()
                        ? dayjs(pri.checkDate).format("MMMM D, YYYY")
                        : "N/A"}
                    </span>
                  </div>
                </td>
                <td>{pri.note}</td>
              </tr>
            ))}
          </tbody>
          <tr className="total-row">
            <td colSpan="5" className="text-right font-bold">
              Total:
            </td>
            <td className="font-bold">{totalAmount.toFixed(2)}</td>
            {/* <td colSpan="10"></td>  */}
            <td colSpan="5"></td>
          </tr>
        </table>

        {/* Footer - ONLY SHOW ON LAST PAGE IN PRINT MODE */}
        {/* <div className="footer-section">
          <div className="total-amount">
            <strong>Total Amount:</strong> {totalAmount.toFixed(2)}
          </div>
          <div className="signature">Authorized Signature: _______________________</div>
        </div> */}
      </div>

      {/* Embedded CSS for Screen & Print Differences */}
      <style>
        {`
    body, .print-container {
      background-color: white !important;
      color: black !important;
      font-family: Arial, sans-serif;
    }

    @media print {
      .no-print {
        display: none !important;
      }
      .footer-section {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        text-align: left;
        background-color: white;
        padding: 10px;
        border-top: 2px solid black;
      }
      .styled-table {
        page-break-inside: auto;
      }
      .styled-table tr {
        page-break-inside: avoid;
        page-break-after: auto;
      }
    }

    .print-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 10px;
    }

    .table-wrapper {
      display: flex;
      flex-direction: column;
      justify-content: center;
      width: 100%;
    }

    .styled-table {
      border-collapse: collapse;
      border: 2px solid black;
      font-size: 12px;
      background-color: white;
      color: black;
      text-align: center;
      width: 100%;
    }

    .styled-table th,
    .styled-table td {
      border: 1px solid black;
      padding: 6px;
    }

    /* --- Custom Column Widths --- */
    .styled-table th:nth-child(7), /* Bank INFO */
    .styled-table td:nth-child(7) {
      width: 150px;
    }

    .styled-table th:nth-child(8), /* Type */
    .styled-table td:nth-child(8) {
      width: 110px;
    }

    .styled-table th:nth-child(9), /* Tran&Ref */
    .styled-table td:nth-child(9) {
      width: 80px;
    }

    .styled-table th:nth-child(10), /* Check */
    .styled-table td:nth-child(10) {
      width: 70px;
    }

    .styled-table th:nth-child(11), /* Note */
    .styled-table td:nth-child(11) {
      width: 90px;
    }

    .styled-table th {
      background-color: #f5f5f5;
      font-weight: bold;
    }

    .footer-section {
      margin-top: 10px;
      display: none;
    }

    .signature {
      font-weight: bold;
    }

    @media print {
      .footer-section {
        display: block;
        text-align: left;
        padding: 10px;
        border-top: 2px solid black;
      }
    }
  `}
      </style>

      {/* Signature Section */}
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintExpenedDesert;
