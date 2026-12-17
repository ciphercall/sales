import React, { useEffect, useState } from "react";
import ReactSelect from "react-select";
import Textinput from "@/components/ui/Textinput";
import LabourInfoService from "@/services/LabourInfoService";
import { toast } from "react-toastify";
import DataTable from "react-data-table-component";
import Card from "@/components/ui/Card";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Loading from "@/components/Loading";
import customStyles from "@/components/ui/data-table-component/CustomStyles";
import NameValue from "@/components/ui/NameValue";
import { useSelector } from "react-redux";
import initTheme from "@/components/ui/data-table-component/CustomTheme";
import { Link, useNavigate } from "react-router-dom";
import LabourPaymentService from "@/services/LabourPaymentService";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
export default function LabourPaymentForm() {
  const [paymentInfoOptions, setPaymentInfoOptions] = useState([]);
  const [selectedPaymentInfo, setSelectedPaymentInfo] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [generateData, setGenerateData] = useState(null);
  const [paymentDate, setPaymentDate] = useState("");
  const [note, setNote] = useState("");

  console.log("generate data", generateData);
  console.log("paymentInfoOptions", paymentInfoOptions);
  console.log("selectedPaymentInfo", selectedPaymentInfo);

  const { darkMode } = useSelector((state) => state.layout);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const navigate = useNavigate();
  initTheme();

  useEffect(() => {
    const getInitialData = async () => {
      const laborInfo = await new LabourInfoService().getAll();

      const laborOptions = laborInfo?.map((item) => ({
        label: item?.labourName,
        value: item?.id,
      }));
      setPaymentInfoOptions(laborOptions);
    };
    getInitialData();
  }, []);

  const handleGenerate = async () => {
    if (!fromDate || !toDate) {
      return toast.error("Dates Required!");
    }
    if (!selectedPaymentInfo) {
      return toast.error("Select Selector!");
    }
    const payload = {
      dateFrom: fromDate,
      dateTo: toDate,
      labourIds: selectedPaymentInfo.value,
    };
    const generateData = await new LabourInfoService().generatePaymentInfo(
      payload,
    );
    setGenerateData(generateData);
  };

  const handleFromDateChange = (e) => {
    const selectedFromDate = e.target.value;
    setFromDate(selectedFromDate);

    // Calculate toDate as 7 days later
    const fromDateObj = new Date(selectedFromDate);
    const toDateObj = new Date(fromDateObj);
    toDateObj.setDate(fromDateObj.getDate() + 6);

    // Format toDate as YYYY-MM-DD
    const toDateFormatted = toDateObj.toISOString().split("T")[0];
    setToDate(toDateFormatted);
  };

  const getLabourNameById = (id) => {
    const labour = paymentInfoOptions.find((option) => option.value === id);
    return labour ? labour.label : id; // Return the name if found, otherwise return the ID
  };

  const columns = [
    {
      name: "Date",
      selector: (row) => row?.date,
      sortable: true,
    },
    {
      name: "Labour",
      selector: (row) => getLabourNameById(row?.details[0].labourId),
      sortable: true,
    },
    {
      name: "Daily Total Qty",
      // selector: (row) => row?.dailyTotalQty,
      selector: (row) => {
        if (row.isSummaryRow) {
          return row.dailyTotalQty;
        }

        // Group quantities by unit for regular rows
        const units = {};
        row?.details[0]?.records?.forEach((record) => {
          if (!units[record.unitName]) {
            units[record.unitName] = 0;
          }
          units[record.unitName] += parseFloat(record.qty) || 0;
        });

        return Object.entries(units)
          .map(([unit, qty]) => `${qty} ${unit}`)
          .join(" + ");
      },
      sortable: true,
    },
    {
      name: "Daily Total Amount",
      selector: (row) => row?.dailyTotalAmount,
      sortable: true,
    },
  ]?.map((item) => ({ ...item, center: true }));

  const labourExpandableData = ({ data }) => {
    // Don't show expandable content for the summary row
    if (data.isSummaryRow) return null;

    return (
      <div>
        <h1 className="my-3 px-4 text-lg">Worker Payment Details</h1>
        {data.details[0].records.map((detail, index) => (
          <div
            className="grid grid-cols-9 border border-gray-300 px-2"
            style={{ fontSize: "smaller" }}
          >
            <NameValue name="id" value={detail.id} />
            <NameValue name="depotId" value={detail.depotId} />
            <NameValue name="depotName" value={detail.depotName} />
            <NameValue name="bAmount" value={`${detail.bAmount}`} />
            <NameValue name="qty" value={detail.qty} />
            <NameValue name="status" value={detail.status} />
            <NameValue name="transactionId" value={detail.transactionId} />
            <NameValue name="transactionType" value={detail.transactionType} />
            <NameValue name="unitName" value={detail.unitName} />
          </div>
        ))}
      </div>
    );
  };

  // labour_payments: generateData.data.map((item) => ({
  //   labourId: item.labourId,
  //   billStartDate: item.date,
  //   billEndDate: item.date,
  //   paymentDate: new Date().toISOString().split("T")[0],
  //   totalQty: item.dailyTotalQty,
  //   totalAmount: item.dailyTotalAmount,
  //   billStatus: generateData.paymentStatus,
  //   details: item.details.map((detail) => ({
  //     labourId: detail.labourId,
  //     qty: detail.qty,
  //     amount: detail.amount,
  //     records: detail.records.map((record) => ({
  //       id: record.id,
  //       labourId: record.labourId,
  //       depotId: record.depotId,
  //       depotName: record.depotName,
  //       unitId: record.unitId,
  //       unitName: record.unitName,
  //       qty: record.qty,
  //       bAmount: record.bAmount,
  //       tDate: record.tDate,
  //       transactionId: record.transactionId,
  //       transactionType: record.transactionType,
  //       workType: record.workType,
  //       status: record.status,
  //       crBy: record.crBy,
  //       appBy: record.appBy,
  //       created_at: record.created_at,
  //       updated_at: record.updated_at,
  //     })),
  //   })),
  // })),

  const handleCreatePayment = async () => {
    try {
      if (!generateData) {
        toast.error("No data to create payment");
        return;
      }
      const payload = {
        labourId: selectedPaymentInfo.value,
        billStartDate: fromDate,
        billEndDate: toDate,
        paymentDate: paymentDate,
        totalQty: generateData.totals.totalQty,
        totalAmount: generateData.totals.totalAmount,
        billStatus: "Due",
      };
      console.log("payload", payload);
      const response = await new LabourPaymentService().create(payload);
      console.log("response", response);
      const msg = "Labour payment created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lab-payments");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      console.log(err);
    }
    setLoading(false);
  };

  // Add summary row to the data
  const getDataWithSummary = () => {
    if (!generateData) return [];

    // Calculate totals by unit for the summary row
    const unitTotals = {};
    generateData.data.forEach((item) => {
      item.details[0].records.forEach((record) => {
        const unit = record.unitName;
        const qty = parseFloat(record.qty) || 0;
        unitTotals[unit] = (unitTotals[unit] || 0) + qty;
      });
    });

    const summaryRow = {
      id: "summary-row",
      isSummaryRow: true,
      date: "TOTAL",
      details: [
        {
          labourId: "",
        },
      ],
      dailyTotalQty: Object.entries(unitTotals)
        .map(([unit, qty]) => `${qty} ${unit}`)
        .join(" + "),
      dailyTotalAmount: generateData.totals.totalAmount,
    };

    return [...generateData.data, summaryRow];
  };

  // Custom row styles to make summary row stand out
  const customRowStyles = [
    {
      when: (row) => row.isSummaryRow,
      style: {
        backgroundColor: darkMode ? "#2d3748" : "#f7fafc",
        fontWeight: "bold",
        // borderTop: "2px solid #718096",
      },
    },
  ];

  return (
    <div>
      <div className="my-4 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <div className="z-10">
            <label className="form-label">Select Selector</label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={paymentInfoOptions}
              value={selectedPaymentInfo}
              onChange={setSelectedPaymentInfo}
            />
          </div>
          <Textinput
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => handleFromDateChange(e)}
          />
          <Textinput
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <Textinput
            label="Payment Date"
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
          />
          <Textarea
            label="Note"
            placeholder="Note here"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="">
            <label className="form-label">Select Work Type</label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={[
                // { label: 'Construction', value: 'construction' },
                // { label: 'Labour', value: 'labour' },
                // { label: 'Worker', value: 'worker' },
                {
                  label: "Feed Transfer",
                  value: "Feed Transfer",
                },
                { label: "Feed Receive", value: "Feed Receive" },
                {
                  label: "Feed Order",
                  value: "Feed Order",
                },
                {
                  label: "Feed Return",
                  value: "Feed Return",
                },
                {
                  label: "Fertilizer Order",
                  value: "Fertilizer Order",
                },
                {
                  label: "Production",
                  value: "Production",
                },
                {
                  label: "GRN",
                  value: "GRN",
                },
                {
                  label: "Transfer",
                  value: "Transfer",
                },
                {
                  label: "Receive",
                  value: "Receive",
                },
              ]}
            />
          </div>
        </div>
        <div className="flex items-end justify-end">
          <button
            onClick={() => handleGenerate()}
            className="w-max rounded-lg bg-purple-600 px-6 py-1 text-white"
          >
            Generate
          </button>
        </div>
        <Link
          to="/_print/lab-pay-gen-print"
          state={{
            generateData,
            fromDate,
            toDate,
            paymentDate,
            labourName: selectedPaymentInfo?.label,
            note,
          }}
        >
          <Button
            text="Print"
            icon="heroicons:printer"
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
      </div>
      {generateData ? (
        <Card>
          <ExportCSV data={generateData.data} />

          <DataTable
            theme={darkMode ? "solarized" : "default"}
            title="Generate Worker Payment"
            columns={columns}
            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={getDataWithSummary()}
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
            customStyles={customStyles}
            expandableRows
            expandableRowDisabled={(row) => row.isSummaryRow} // Disable expansion for summary row
            expandableRowsComponent={labourExpandableData}
            conditionalRowStyles={customRowStyles}
            pagination
          />
          <div className="flex items-end justify-end pt-3">
            <button
              onClick={() => handleCreatePayment()}
              className="w-max rounded-lg bg-blue-600 px-6 py-2 text-white"
            >
              Create Payment
            </button>
          </div>
        </Card>
      ) : (
        <p className="pt-6">Generate Worker to show relevant data</p>
      )}
    </div>
  );
}
