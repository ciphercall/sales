import React from "react";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/LayeredSelect";
import "./JournalForm.css";

export default function JournalVoucherFields({
  inputData,
  handleInputChange,
  companyOptions,
  sectorOptions,
  isEdit = false,
}) {
  const sector = inputData.sectorId
    ? sectorOptions.find((option) =>
        isEdit
          ? Number(option.value) === Number(inputData.sectorId)
          : option.value === inputData.sectorId,
      ) || null
    : null;
  return (
    <div className="journal-voucher-fields grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Textinput
        id="journal-number"
        label="Journal No"
        value={inputData.voucherNo}
        disabled
        placeholder="Voucher No"
        type="text"
      />
      <Textinput
        id="journal-date"
        label="Date"
        type="date"
        value={inputData.voucherDate}
        onChange={(e) => handleInputChange("voucherDate", e.target.value)}
      />
      <div>
        <label htmlFor="journal-company" className="form-label">
          Company
        </label>
        <select
          id="journal-company"
          value={inputData.companyId}
          onChange={(e) =>
            handleInputChange("companyId", parseInt(e.target.value))
          }
          className="w-full rounded-lg border bg-transparent p-2 dark:text-slate-100"
        >
          <option value="" disabled className="dark:bg-slate-800">
            Select company
          </option>
          {companyOptions.map((company) => (
            <option
              key={company.value}
              value={company.value}
              className="dark:bg-slate-800"
            >
              {company.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="journal-sector" className="form-label">
          Sector
        </label>
        <Select
          inputId="journal-sector"
          classNamePrefix="journal-entry-select"
          options={sectorOptions}
          value={sector}
          onChange={(option) =>
            handleInputChange("sectorId", option ? option.value : "")
          }
          placeholder="Select sector"
          isSearchable
          isClearable
        />
      </div>
      <div className="sm:col-span-2 lg:col-span-4">
        <Textarea
          id="journal-note"
          label="Note"
          row={1}
          value={inputData.note}
          onChange={(e) => handleInputChange("note", e.target.value)}
        />
      </div>
    </div>
  );
}
