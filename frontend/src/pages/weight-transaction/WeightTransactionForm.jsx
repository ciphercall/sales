import React from "react";

export const emptyWeightTransaction = {
  transaction_id: "",

  weight_type: "",
  transfer_type: "",
  select_mode: "",

  vehicle_type: "",
  vehicle_no: "",

  material: "",
  productType: "",

  gross_weight: "",
  gross_time: "",
  gross_operator: "",

  tare_weight: "",
  tare_time: "",
  tare_operator: "",

  volume: "",
  price: "",
  amount: "",
  discount: "",
  real_net: "",

  customer_id: "",
  customer_name: "",

  vendor_id: "",
  vendor_name: "",

  sale_id: "",
  purchase_id: "",

  sector_id: "",
  sector_name: "",

  note: "",
  others: "",

  username: "",
  // status: "",
  status: "pending",
  detractionQty: "",
  deduction: "",
  detection: "",

  isOutSidePosting: false,
};

// =========================================================
// Common Style
// =========================================================

const inputClass =
  "h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800 outline-none transition " +
  "placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
  "dark:border-slate-600 dark:bg-transparent dark:text-slate-100 dark:placeholder:text-slate-500";

// Light = white
// Dark = slate dark
const selectClass =
  "h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800 outline-none transition " +
  "focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
  "dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 " +
  "[color-scheme:light] dark:[color-scheme:dark]";

const optionClass =
  "bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100";

const placeholderOptionClass =
  "bg-white text-slate-400 dark:bg-slate-900 dark:text-slate-400";

const textareaClass =
  "w-full resize-none rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none transition " +
  "placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
  "dark:border-slate-600 dark:bg-transparent dark:text-slate-100 dark:placeholder:text-slate-500";

const panelClass =
  "rounded border border-blue-400/60 bg-transparent p-2.5 dark:border-blue-500/50";

const panelTitleClass =
  "mb-2 border-b border-slate-200 pb-1.5 text-xs font-semibold text-slate-700 " +
  "dark:border-slate-700/70 dark:text-slate-200";

const labelClass =
  "mb-0.5 block text-[10px] font-medium text-slate-600 dark:text-slate-300";

// =========================================================
// Manual Dropdown Data
// =========================================================

const weightTypeOptions = [
  {
    value: "Gross",
    label: "Gross",
  },
  {
    value: "Tare",
    label: "Tare",
  },
  {
    value: "Gross And Tare",
    label: "Gross And Tare",
  },
];

const transferTypeOptions = [
  {
    value: "Purchase",
    label: "Purchase",
  },
  {
    value: "Sale",
    label: "Sale",
  },
  {
    value: "Transfer",
    label: "Transfer",
  },
  {
    value: "Return",
    label: "Return",
  },
];

const selectModeOptions = [
  {
    value: "Manual",
    label: "Manual",
  },
  {
    value: "Auto",
    label: "Auto",
  },
];

const vehicleTypeOptions = [
  {
    value: "Truck",
    label: "Truck",
  },
  {
    value: "Covered Van",
    label: "Covered Van",
  },
  {
    value: "Pickup",
    label: "Pickup",
  },
  {
    value: "Tractor",
    label: "Tractor",
  },
  {
    value: "Others",
    label: "Others",
  },
];

const materialOptions = [
  {
    value: "Feed Raw Material",
    label: "Feed Raw Material",
  },
  {
    value: "Finished Feed",
    label: "Finished Feed",
  },
  {
    value: "Medicine",
    label: "Medicine",
  },
  {
    value: "Egg",
    label: "Egg",
  },
  {
    value: "Live Bird",
    label: "Live Bird",
  },
  {
    value: "Others",
    label: "Others",
  },
];

const productTypeOptions = [
  {
    value: "Maize",
    label: "Maize",
  },
  {
    value: "Soybean Meal",
    label: "Soybean Meal",
  },
  {
    value: "Rice Polish",
    label: "Rice Polish",
  },
  {
    value: "Wheat",
    label: "Wheat",
  },
  {
    value: "Limestone",
    label: "Limestone",
  },
  {
    value: "DCP",
    label: "DCP",
  },
  {
    value: "Salt",
    label: "Salt",
  },
  {
    value: "Feed",
    label: "Feed",
  },
  {
    value: "Others",
    label: "Others",
  },
];

// const statusOptions = [
//   {
//     value: "pending",
//     label: "Pending",
//   },
//   {
//     value: "active",
//     label: "Active",
//   },
//   {
//     value: "completed",
//     label: "Completed",
//   },
//   {
//     value: "cancelled",
//     label: "Cancelled",
//   },
// ];

const detectionOptions = [
  {
    value: "Moisture",
    label: "Moisture",
  },
  {
    value: "Dust",
    label: "Dust",
  },
  {
    value: "Foreign Material",
    label: "Foreign Material",
  },
  {
    value: "Damage",
    label: "Damage",
  },
  {
    value: "Others",
    label: "Others",
  },
];

// =========================================================
// Input Field
// =========================================================

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  readOnly = false,
  placeholder = "",
}) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>{label}</label>

      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={placeholder}
        className={`${inputClass} ${
          readOnly
            ? "cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800/30 dark:text-slate-400"
            : ""
        }`}
      />
    </div>
  );
}

// =========================================================
// Select Field
// =========================================================

function SelectInput({
  label,
  name,
  value,
  options = [],
  onChange,
  placeholder = "Select",
}) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>{label}</label>

      <select
        name={name}
        value={value ?? ""}
        onChange={onChange}
        className={selectClass}
      >
        <option value="" className={placeholderOptionClass}>
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={`${name}-${option.value}`}
            value={option.value}
            className={optionClass}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// =========================================================
// Main Form
// =========================================================

export default function WeightTransactionForm({
  formData,
  setFormData,

  dropdownData = {
    sectors: [],
    dealers: [],
    users: [],
  },

  onSubmit,
  loading = false,
  submitText = "Save",
}) {
  // =======================================================
  // Normal Change
  // =======================================================

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,

      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // =======================================================
  // Customer / Dealer
  // =======================================================

  const handleCustomerChange = (e) => {
    const customerId = e.target.value;

    const selectedDealer = dropdownData.dealers.find(
      (dealer) => Number(dealer.id) === Number(customerId),
    );

    setFormData((prev) => ({
      ...prev,

      customer_id: selectedDealer?.id || "",

      customer_name: selectedDealer?.tradeName || "",
    }));
  };

  // =======================================================
  // Sector
  // =======================================================

  const handleSectorChange = (e) => {
    const sectorId = e.target.value;

    const selectedSector = dropdownData.sectors.find(
      (sector) => Number(sector.id) === Number(sectorId),
    );

    setFormData((prev) => ({
      ...prev,

      sector_id: selectedSector?.id || "",

      sector_name: selectedSector?.name || "",
    }));
  };

  // =======================================================
  // User
  // =======================================================

  const handleUserChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      username: e.target.value,
    }));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      {/* =====================================================
          TOP ROW
      ====================================================== */}

      <div className={panelClass}>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
          <Field
            label="Transaction ID"
            name="transaction_id"
            value={formData.transaction_id}
            onChange={handleChange}
            placeholder="Transaction ID"
          />

          <SelectInput
            label="Weight Type"
            name="weight_type"
            value={formData.weight_type}
            options={weightTypeOptions}
            onChange={handleChange}
            placeholder="Weight Type"
          />

          <SelectInput
            label="Transfer Type"
            name="transfer_type"
            value={formData.transfer_type}
            options={transferTypeOptions}
            onChange={handleChange}
            placeholder="Transfer Type"
          />

          <SelectInput
            label="Select Mode"
            name="select_mode"
            value={formData.select_mode}
            options={selectModeOptions}
            onChange={handleChange}
            placeholder="Select Mode"
          />
        </div>
      </div>

      {/* =====================================================
          MAIN 12 COLUMN GRID
      ====================================================== */}

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-12">
        {/* ===================================================
            LEFT SIDE
        ==================================================== */}

        <div className="space-y-2 xl:col-span-8">
          {/* Vehicle + Material */}

          <div className={panelClass}>
            <div className={panelTitleClass}>Vehicle & Material</div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
              <SelectInput
                label="Vehicle Type"
                name="vehicle_type"
                value={formData.vehicle_type}
                options={vehicleTypeOptions}
                onChange={handleChange}
                placeholder="Vehicle Type"
              />

              <Field
                label="Vehicle No"
                name="vehicle_no"
                value={formData.vehicle_no}
                onChange={handleChange}
                placeholder="Vehicle No"
              />

              <SelectInput
                label="Material"
                name="material"
                value={formData.material}
                options={materialOptions}
                onChange={handleChange}
                placeholder="Material"
              />

              <SelectInput
                label="Product Type"
                name="productType"
                value={formData.productType}
                options={productTypeOptions}
                onChange={handleChange}
                placeholder="Product Type"
              />
            </div>
          </div>

          {/* Weight Information */}

          <div className={panelClass}>
            <div className={panelTitleClass}>Weight Information</div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
              <Field
                label="Gross Weight"
                name="gross_weight"
                type="number"
                value={formData.gross_weight}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Gross Time"
                name="gross_time"
                type="datetime-local"
                value={formData.gross_time}
                onChange={handleChange}
              />

              <Field
                label="Gross Operator"
                name="gross_operator"
                value={formData.gross_operator}
                onChange={handleChange}
                placeholder="Operator"
              />

              <Field
                label="Tare Weight"
                name="tare_weight"
                type="number"
                value={formData.tare_weight}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Tare Time"
                name="tare_time"
                type="datetime-local"
                value={formData.tare_time}
                onChange={handleChange}
              />

              <Field
                label="Tare Operator"
                name="tare_operator"
                value={formData.tare_operator}
                onChange={handleChange}
                placeholder="Operator"
              />
            </div>
          </div>

          {/* Amount */}

          <div className={panelClass}>
            <div className={panelTitleClass}>Amount & Adjustment</div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <Field
                label="Volume"
                name="volume"
                type="number"
                value={formData.volume}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Price"
                name="price"
                type="number"
                value={formData.price}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Amount"
                name="amount"
                type="number"
                value={formData.amount}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Discount"
                name="discount"
                type="number"
                value={formData.discount}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Real Net"
                name="real_net"
                type="number"
                value={formData.real_net}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Detraction Qty"
                name="detractionQty"
                type="number"
                value={formData.detractionQty}
                onChange={handleChange}
                placeholder="0"
              />

              <Field
                label="Deduction"
                name="deduction"
                type="number"
                value={formData.deduction}
                onChange={handleChange}
                placeholder="0"
              />

              <SelectInput
                label="Detection"
                name="detection"
                value={formData.detection}
                options={detectionOptions}
                onChange={handleChange}
                placeholder="Detection"
              />
            </div>
          </div>
        </div>

        {/* ===================================================
            RIGHT SIDE
        ==================================================== */}

        <div className="space-y-2 xl:col-span-4">
          {/* Customer / Vendor */}

          <div className={panelClass}>
            <div className={panelTitleClass}>Customer / Vendor</div>

            <div className="space-y-2">
              {/* Customer */}

              <div>
                <label className={labelClass}>Customer</label>

                <select
                  value={formData.customer_id || ""}
                  onChange={handleCustomerChange}
                  className={selectClass}
                >
                  <option value="" className={placeholderOptionClass}>
                    Select Customer
                  </option>

                  {dropdownData.dealers.map((dealer) => (
                    <option
                      key={dealer.id}
                      value={dealer.id}
                      className={optionClass}
                    >
                      {dealer.tradeName}

                      {dealer.dealerCode ? ` (${dealer.dealerCode})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Field
                  label="Customer ID"
                  name="customer_id"
                  value={formData.customer_id}
                  onChange={handleChange}
                  readOnly
                />

                <Field
                  label="Vendor ID"
                  name="vendor_id"
                  value={formData.vendor_id}
                  onChange={handleChange}
                  placeholder="Vendor ID"
                />
              </div>

              <Field
                label="Vendor Name"
                name="vendor_name"
                value={formData.vendor_name}
                onChange={handleChange}
                placeholder="Vendor Name"
              />
            </div>
          </div>

          {/* Reference */}

          <div className={panelClass}>
            <div className={panelTitleClass}>Reference</div>

            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Sale ID"
                name="sale_id"
                value={formData.sale_id}
                onChange={handleChange}
                placeholder="Sale ID"
              />

              <Field
                label="Purchase ID"
                name="purchase_id"
                value={formData.purchase_id}
                onChange={handleChange}
                placeholder="Purchase ID"
              />
            </div>

            {/* Sector */}

            <div className="mt-2">
              <label className={labelClass}>Sector</label>

              <select
                value={formData.sector_id || ""}
                onChange={handleSectorChange}
                className={selectClass}
              >
                <option value="" className={placeholderOptionClass}>
                  Select Sector
                </option>

                {dropdownData.sectors.map((sector) => (
                  <option
                    key={sector.id}
                    value={sector.id}
                    className={optionClass}
                  >
                    {sector.name}
                  </option>
                ))}
              </select>
            </div>

            {/* <div className="mt-2 grid grid-cols-2 gap-2">
              <Field
                label="Sector ID"
                name="sector_id"
                value={formData.sector_id}
                onChange={handleChange}
                readOnly
              />

              <SelectInput
                label="Status"
                name="status"
                value={formData.status}
                options={statusOptions}
                onChange={handleChange}
                placeholder="Status"
              />
            </div> */}

            {/* Username */}

            <div className="mt-2">
              <label className={labelClass}>Username</label>

              <select
                name="username"
                value={formData.username || ""}
                onChange={handleUserChange}
                className={selectClass}
              >
                <option value="" className={placeholderOptionClass}>
                  Select User
                </option>

                {dropdownData.users.map((user) => (
                  <option
                    key={user.id}
                    value={user.name}
                    className={optionClass}
                  >
                    {user.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          NOTE + OTHERS
      ====================================================== */}

      <div className={panelClass}>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <div>
            <label className={labelClass}>Note</label>

            <textarea
              name="note"
              value={formData.note || ""}
              onChange={handleChange}
              placeholder="Note"
              rows={2}
              className={textareaClass}
            />
          </div>

          <div>
            <label className={labelClass}>Others</label>

            <textarea
              name="others"
              value={formData.others || ""}
              onChange={handleChange}
              placeholder="Others"
              rows={2}
              className={textareaClass}
            />
          </div>
        </div>

        {/* Footer */}

        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-700/70">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              name="isOutSidePosting"
              checked={Boolean(formData.isOutSidePosting)}
              onChange={handleChange}
              className="h-3.5 w-3.5 accent-blue-600"
            />
            Outside Posting
          </label>

          <button
            type="submit"
            disabled={loading}
            className="min-w-[100px] rounded bg-blue-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Saving..." : submitText}
          </button>
        </div>
      </div>
    </form>
  );
}
