import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import useWidth from "@/hooks/useWidth";
import OrderDeliveryService from "@/services/OrderDeliveryService";
import dayjs from "dayjs";
// Import custom components like ExportCSV if needed
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// Redux
import { useDispatch, useSelector } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";

const OrderDeliveryIndex = () => {
  const { width } = useWidth();
  const dispatch = useDispatch();
  const { darkMode } = useSelector((state) => state.layout);

  // -------------------- Filter States --------------------
  const [saleId, setSaleId] = useState("");
  const [dealerCode, setDealerCode] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [status, setStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // -------------------- Data State --------------------
  const [deliveryRecords, setDeliveryRecords] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  // -------------------- Service Instance --------------------
  const orderDeliveryService = new OrderDeliveryService();

  // -------------------- Fetch Data Function --------------------
  async function getAll() {
    setGetLoading(true);
    try {
      // Format dates if available
      const formattedStart = start ? dayjs(start).format("YYYY-MM-DD") : "";
      const formattedEnd = end ? dayjs(end).format("YYYY-MM-DD") : "";
      const filters = {
        saleId,
        dealerCode,
        driverName,
        driverPhone,
        vehicleNo,
        vehicleType,
        status,
        start: formattedStart,
        end: formattedEnd,
      };
      const data = await orderDeliveryService.getData(filters);
      setDeliveryRecords(data);
    } catch (err) {
      console.error(err);
    }
    setGetLoading(false);
  }

  // -------------------- Initialize Sidebar --------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  // -------------------- DataTable Column Renderers --------------------
  const statusBodyTemplate = (rowData) => {
    return <span>{rowData.status}</span>;
  };

  // -------------------- Memoized Data for DataTable --------------------
  const data = useMemo(() => {
    return deliveryRecords.map((record) => ({
      ...record,
      saleId: record.saleId,
      productId: record.productId,
      qty: record.qty,
      dealerCode: record.dealerCode,
      driverName: record.driverName,
      driverPhone: record.driverPhone,
      vehicleNo: record.vehicleNo,
      vehicleType: record.vehicleType,
      status: record.status,
      createdAt: record.created_at,
    }));
  }, [deliveryRecords]);

  return (
    <div className="p-4">
      <h4 className="mb-4">Order Delivery Management</h4>

      {/* Filter Section */}
      <Card className="running-filter-border mb-6 rounded-xl border border-primary-500 p-4 shadow-md">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <Textinput
            label="Sale ID"
            type="text"
            placeholder="Enter Sale ID"
            value={saleId}
            onChange={(e) => setSaleId(e.target.value)}
          />
          <Textinput
            label="Dealer Code"
            type="text"
            placeholder="Enter Dealer Code"
            value={dealerCode}
            onChange={(e) => setDealerCode(e.target.value)}
          />
          <Textinput
            label="Driver Name"
            type="text"
            placeholder="Enter Driver Name"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
          <Textinput
            label="Driver Phone"
            type="text"
            placeholder="Enter Driver Phone"
            value={driverPhone}
            onChange={(e) => setDriverPhone(e.target.value)}
          />
          <Textinput
            label="Vehicle No"
            type="text"
            placeholder="Enter Vehicle No"
            value={vehicleNo}
            onChange={(e) => setVehicleNo(e.target.value)}
          />
          <Textinput
            label="Vehicle Type"
            type="text"
            placeholder="Enter Vehicle Type"
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { label: "Pending", value: "pending" },
              { label: "Approved", value: "approved" },
              { label: "Declined", value: "declined" },
              { label: "Delivered", value: "delivered" },
            ]}
          />
          <div>
            <label className="form-label">Start Date</label>
            <Flatpickr
              value={start}
              className="form-control py-2"
              onChange={(date) => setStart(date)}
              placeholder="Select Start Date"
            />
          </div>
          <div>
            <label className="form-label">End Date</label>
            <Flatpickr
              value={end}
              className="form-control py-2"
              onChange={(date) => setEnd(date)}
              placeholder="Select End Date"
            />
          </div>
          <div className="flex items-end">
            <Button
              className="btn btn-primary btn-sm"
              isLoading={getLoading}
              onClick={getAll}
            >
              Search
            </Button>
          </div>
        </div>
      </Card>

      {/* Export & Action Buttons */}
      <div className="my-2 flex justify-end gap-4">
        <ExportCSV data={deliveryRecords} fileName="OrderDeliveryRecords" />
        {/* Additional buttons (Add New, Print etc.) can be added here */}
      </div>

      {/* Data Table */}
      <Card className="mb-4 p-4">
        {getLoading ? (
          <div>Loading...</div>
        ) : (
          <DataTable
            value={data}
            showGridlines
            stripedRows
            tableStyle={{ minWidth: "50rem" }}
            paginator
            rows={25}
            rowsPerPageOptions={[25, 50, 75, 100]}
            dataKey="id"
          >
            <Column field="saleId" header="Sale ID" sortable />
            <Column field="productId" header="Product ID" sortable />
            <Column field="qty" header="Qty" sortable />
            <Column field="dealerCode" header="Dealer Code" sortable />
            <Column field="driverName" header="Driver Name" sortable />
            <Column field="driverPhone" header="Driver Phone" sortable />
            <Column field="vehicleNo" header="Vehicle No" sortable />
            <Column field="vehicleType" header="Vehicle Type" sortable />
            <Column header="Status" body={statusBodyTemplate} sortable />
            <Column
              field="createdAt"
              header="Created At"
              body={(rowData) => dayjs(rowData.createdAt).format("YYYY-MM-DD")}
              sortable
            />
            {/* Action column for update/delete can be added here */}
          </DataTable>
        )}
      </Card>
    </div>
  );
};

export default OrderDeliveryIndex;
