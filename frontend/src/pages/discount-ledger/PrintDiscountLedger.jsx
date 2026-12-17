import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import dayjs from "dayjs";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import DiscountLedgerService from "@/services/DiscountLedgerService";

const columns = [
  "ID",
  "Sales",
  "SaleCategory",
  "Dealer",
  "Sale Details",
  "Total Price",
  "Discount Price",
  "Date",
];

const PrintDiscountLedger = () => {
  // discount ledger list
  const [ledgers, setLedgers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSale,
        filterSaleCategory,
        filterDealer,
        filterTotalPrice,
        start,
        end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSale = sp.get("filterSale");
        filterSaleCategory = sp.get("filterSaleCategory");
        filterDealer = sp.get("filterDealer");
        filterTotalPrice = sp.get("filterTotalPrice");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new DiscountLedgerService().getAll(
        filterSale,
        filterSaleCategory,
        filterDealer,
        filterTotalPrice,
        start,
        end,
      );
      setLedgers(data);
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
        <Link to="/discount-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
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
          {ledgers.map((led, i) => (
            <tr key={i}>
              <Td>{led.id}</Td>
              <Td>{led.sale?.saleId}</Td>
              <Td>{led.saleCategory?.name}</Td>
              <Td>{led.dealer?.dealerCode}</Td>
              <Td>
                {led?.saleDetails?.saleId}, {led?.saleDetails?.productId},
                {led?.saleDetails?.qty}, {led?.saleDetails?.unitPrice},
                {led?.saleDetails?.totalPrice}, {led?.saleDetails?.discount}
              </Td>
              <Td>{led.totalPrice}</Td>
              <Td>{led.discountPrice}</Td>
              <Td>{dayjs(led.date).format("MMM D, YYYY")}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintDiscountLedger;
