import { useState, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Th from "@/old/components/ui/print-table/Th.jsx";
import Td from "@/old/components/ui/print-table/Td.jsx";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import Select from "@/old/components/ui/Select.jsx";

import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import DealerService from "@/services/DealerService.js";

const columns = [
  "ID",
  "D Code",
  "Tr Name",
  "Deal Group",
  "Zone",
  "S Person",
  // 'Trade N',
  // 'Trade N Bn',
  // 'C Person',
  "Contact",
  "Balance",
  "Address",
  // 'Add Bn',
  // 'Shipp Add',
  // 'Zone',
  // 'Division',
  // 'District',
  // 'Upazila',

  "Email",
  "Trade No",
  "Due",
  // 'Is DueAble',
  // 'Due Limit',
  "Guarantor",
  // 'Guarantor Per',
  // 'Guarantor By Check',

  "Ref By",
  "Status",
];

const PrintDealers = () => {
  // Employees list
  const [dealers, setDealers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  // Filtering states
  const [status, setStatus] = useState("");

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterDealerCode,
        filterTradeName,
        filterPhone,
        filterZone,
        filterDistrict,
        filterSalesPerson,
        filterDealerType,
        filterDealerGroup,
        filterStatus,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;

      // if sp exists then take the values conditionally
      if (sp) {
        filterDealerCode = sp.get("filterDealerCode");
        filterTradeName = sp.get("filterTradeName");
        filterPhone = sp.get("filterPhone");
        filterZone = sp.get("filterZone");
        filterDistrict = sp.get("filterDistrict");
        filterSalesPerson = sp.get("filterSalesPerson");
        filterDealerType = sp.get("filterDealerType");
        filterDealerGroup = sp.get("filterDealerGroup");
        filterStatus = sp.get("filterStatus");
      }

      //const data = await new DealerService().getAll(
      const response = await new DealerService().getAll(
        filterDealerCode,
        filterTradeName,
        filterPhone,
        filterZone,
        filterDistrict,
        filterSalesPerson,
        filterDealerType,
        filterDealerGroup,
        filterStatus,
        page, // Pass 1-based page to API
        limit,
      );
      //setDealers(data);
      setDealers(response.mergedData);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // For filtering
  function filterConditions(item) {
    return item?.status?.toLowerCase()?.includes(status?.toLowerCase());
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      {/* <div className='bg-center bg-no-repeat bg-watermark'> */}
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-dealer-info/dealers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h6 className="my-4 print:hidden">Filter</h6>
      <div className="grid gap-4 rounded-lg border border-primary-500 px-4 py-2 sm:grid-cols-1 md:grid-cols-4 lg:grid-cols-6 print:hidden">
        <Select
          placeholder="Status"
          label={"Status"}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
            // { label: 'Pending', value: 'pending' },
          ]}
          className="my-4"
        />
      </div>
      <h5 className="text-center">Dealer Details</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white print:bg-white print:bg-opacity-80">
          {dealers
            ?.filter((del) => filterConditions(del))
            .map((del, i) => (
              <tr key={i}>
                <Td>{del.id}</Td>
                <Td>{del.dealerCode}</Td>
                <Td>
                  <strong>TN:</strong>
                  {del.tradeName || "N/A"} <br /> <strong>TN(B):</strong>
                  {del.tradeNameBn || "N/A"}
                </Td>
                <Td>{del.dealerGroup || "N/A"}</Td>
                <Td>{del?.zone?.zoneName || "N/A"}</Td>
                <Td>{del.employeeName || "N/A"}</Td>

                <Td>
                  <strong>CP:</strong>
                  {del.contactPerson || "N/A"} <br /> <strong>Ph:</strong>
                  {del.phone || "N/A"}
                  <br /> <strong>A Ph:</strong>
                  {del.alterPhone || "-"}
                </Td>
                {/* <Td>{del.employeeName || 'N/A'}</Td> */}
                <Td>
                  <strong>OB:</strong>
                  {del.openingBalance || "N/A"} <br /> <strong>COB:</strong>
                  {del.chicksOpeningBalance || "N/A"}
                </Td>
                <Td>
                  <strong>A:</strong>
                  {del.address || "N/A"} <br /> <strong>A(B):</strong>
                  {del.addressBn || "N/A"} <br /> <strong>SA:</strong>
                  {del.shippingAddress || "N/A"} <br />
                  <strong>Dv:</strong>
                  {del?.division?.name || "N/A"} <br /> <strong>Ds:</strong>
                  {del?.district?.name || "N/A"} <br /> <strong>Up:</strong>
                  {del?.upazila?.name || "N/A"}
                </Td>
                <Td>{del.email || "N/A"}</Td>
                <Td>{del.tradeLicenseNo || "N/A"}</Td>
                <Td>
                  <strong>D:</strong>
                  {del?.isDueable
                    ? "DueAble"
                    : "Not DueAble" || "N/A"} <br /> <strong>DL:</strong>
                  {del.dueLimit || "N/A"}
                </Td>
                <Td>
                  <strong>G:</strong>
                  {del.guarantor || "N/A"} <br /> <strong>GP:</strong>
                  {del.guarantorPerson || "N/A"} <br /> <strong>Ch-No:</strong>
                  {del?.guarantorByCheck?.checkNumber || "N/A"}
                  <br />
                  <strong>BN:</strong>
                  {del?.guarantorByCheck?.bankName || "N/A"}
                </Td>
                <Td>{del.referenceBy || "N/A"}</Td>
                <Td>{del.status || "N/A"}</Td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintDealers;
