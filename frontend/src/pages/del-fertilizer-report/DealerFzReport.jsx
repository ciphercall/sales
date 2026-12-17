import React, { useState, useEffect } from "react";
import FeedReportService from "@/services/FeedReportService";
import DataTable from "react-data-table-component";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
import DealerService from "@/services/DealerService";
import ReactSelect from "react-select";
import Select from "@/components/ui/Select";

const DealerFzReport = () => {
  // Dealers list
  const [dealers, setDealers] = useState([]);

  const [dealerId, setDealerId] = useState(null);
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  async function getSupplements() {
    try {
      const delList = await new DealerService().getFertilizerDealList();
      const dels = delList?.map((del) => ({
        label: del?.tradeName,
        value: del?.id,
      }));
      setDealers(dels);
    } catch (err) {
      toast.error("Failed to load ChartOfHeads!");
      console.error(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  const handleSearch = async () => {
    if (!dealerId?.value && (!year || !month)) {
      toast.error("Please select dealer, year, and month");
      return;
    }

    if (!year || !month) {
      toast.error("Please select both year and month");
      return;
    }

    setLoading(true);
    try {
      const data = await FeedReportService.allDealersTargetVsAchievement({
        dealerId: dealerId?.value || null,
        year,
        month,
      });
      setReportData(data);
    } catch (err) {
      toast.error("Failed to fetch report");
      console.error("Search failed", err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { name: "Product", selector: (row) => row.productName, sortable: true },
    { name: "Target Qty", selector: (row) => row.targetQty, sortable: true },
    {
      name: "Achieved Qty",
      selector: (row) => row.achievedQty,
      sortable: true,
    },
    { name: "Return Qty", selector: (row) => row.returnQty, sortable: true },
    {
      name: "Achievement (%)",
      selector: (row) => `${row.percentage}%`,
      sortable: true,
    },
  ];

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-bold">
        Dealer Fertilizer Target vs Achievement Report
      </h2>

      <div className="grid grid-cols-3 gap-2 rounded-md border border-primary-500 p-4">
        <div className="">
          <label className="form-label">Select Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={dealerId}
            onChange={setDealerId}
          />
        </div>

        <Select
          label={"Select month"}
          placeholder="Select month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          options={[
            { label: "January", value: 1 },
            { label: "February", value: 2 },
            { label: "March", value: 3 },
            { label: "April", value: 4 },
            { label: "May", value: 5 },
            { label: "June", value: 6 },
            { label: "July", value: 7 },
            { label: "August", value: 8 },
            { label: "September", value: 9 },
            { label: "October", value: 10 },
            { label: "November", value: 11 },
            { label: "December", value: 12 },
          ]}
        />

        <Select
          label={"Select year"}
          placeholder="Select year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          options={[
            { label: "2025", value: 2025 },
            { label: "2026", value: 2026 },
            { label: "2027", value: 2027 },
            { label: "2028", value: 2027 },
          ]}
        />

        <div className="col-span-3 flex justify-start">
          <Button
            text="Search"
            className="btn-primary btn-sm bg-primary-500"
            onClick={handleSearch}
          />
        </div>
      </div>
      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/del-fz-report-print?${
            dealerId?.value ? `dealerId=${dealerId.value}&` : ""
          }month=${month}&year=${year}`}
        >
          <Button
            text="Print Dealer Report"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
      </div>

      {loading && <p>Loading...</p>}

      {reportData &&
        reportData.dealerSummaries?.length > 0 &&
        reportData.dealerSummaries.map((dealer) => (
          <div key={dealer.dealerId} className="mb-6 rounded border p-4 shadow">
            <h3 className="mb-2 text-lg font-semibold">
              {dealer.dealerName} ({dealer.dealerCode})
            </h3>

            <div className="mb-3 text-sm font-bold">
              <p>
                🎯 Target Qty: <strong>{dealer.targetQty}</strong>
              </p>
              <p>
                ✅ Achieved Qty: <strong>{dealer.achievedQty}</strong>
              </p>
              <p>
                ↩️ Return Qty: <strong>{dealer.returnQty}</strong>
              </p>
              <p>
                📊 Achievement: <strong>{dealer.percentage}%</strong>
              </p>
            </div>

            <DataTable
              columns={columns}
              data={dealer.data}
              pagination
              dense
              highlightOnHover
              striped
            />
          </div>
        ))}

      {reportData?.grandTotal && (
        <div className="mt-4 border-t p-4">
          <h6 className="text-md font-bold">Grand Total</h6>
          <p>
            🎯 Target: {reportData.grandTotal.targetQty} | ✅ Achieved:{" "}
            {reportData.grandTotal.achievedQty} | ↩️ Return:{" "}
            {reportData.grandTotal.returnQty} | 📊Achievement%:{" "}
            {reportData.grandTotal.percentage}%
          </p>
        </div>
      )}
    </div>
  );
};

export default DealerFzReport;
