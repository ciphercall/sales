import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import ChicksPriceService from "@/services/ChicksPriceService";

const columns = [
  "ID",
  "Dealer",
  "out Dealer",
  "Date",
  "Validity Date",
  "Price Details",
  "Sales Person",
  "Note",
  "Status",
];

const PrintChicksPrice = () => {
  //  Chicks Price list
  const [chicksprices, setChicksPrices] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterDealerId,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterDealerId = sp.get("filterDealerId");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ChicksPriceService().getAll(
        filterDealerId,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setChicksPrices(data);
      setChicksPrices(data.mergedData);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />
      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-price">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <br></br>
      {/* <h5 className="print-black text-center">Chicks Price</h5> */}
      <div className="mb-2 flex items-start justify-between">
        <div className="space-y-0.5 text-sm font-medium">
          {searchParams.get("filterDealerName") && (
            <div>
              Dealer: <b>{searchParams.get("filterDealerName")}</b>
            </div>
          )}
          {searchParams.get("filterChildCategoryName") && (
            <div>
              Category: <b>{searchParams.get("filterChildCategoryName")}</b>
            </div>
          )}
          {searchParams.get("filterProductName") && (
            <div>
              Product: <b>{searchParams.get("filterProductName")}</b>
            </div>
          )}
          {searchParams.get("filterStatus") && (
            <div>
              Status: <b>{searchParams.get("filterStatus")}</b>
            </div>
          )}
          {(searchParams.get("start") || searchParams.get("end")) && (
            <div>
              Date:
              <b>
                {" "}
                {searchParams.get("start") || "—"} to{" "}
                {searchParams.get("end") || "—"}
              </b>
            </div>
          )}
        </div>
        <h6 className="print-black text-center">Chicks Price</h6>
        <div className="w-24" />
      </div>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {chicksprices.map((chp, i) => (
            <tr key={i}>
              <Td>{chp.id}</Td>
              <Td>{`${chp?.dealer?.tradeName}(${chp?.dealer?.dealerCode})-${chp?.dealer?.phone}`}</Td>
              <Td>
                {chp.outDealerName || "-"} <br></br>
                {chp.phone || "-"}
              </Td>
              <Td>{dayjs(chp.date).format("DD-MM-YYYY")}</Td>
              <Td>{dayjs(chp.validityDate).format("DD-MM-YYYY")} </Td>

              <Td className="w-[260px] whitespace-pre-wrap break-words align-top text-sm">
                {chp.price_details?.map((detail, index) => (
                  <div key={`price-${index}`}>
                    {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                    <p>
                      DP:<strong>{detail.dPrice || "N/A"}</strong>
                    </p>
                    <strong>
                      {detail.qty || "N/A"} × {detail.cPrice || "N/A"} /-
                    </strong>
                  </div>
                ))}
              </Td>
              <Td>{chp.empId}</Td>
              <Td>{chp.note}</Td>
              <Td>{chp.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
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

export default PrintChicksPrice;
