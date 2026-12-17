import { useEffect, useState } from "react";
import IssueField from "./IssueField";
import useIssuePayment from "../useIssuePayment";
import { amount, paymentMethods, errorMessage } from "../issueHelpers";

const purposeOptions = [
  "Breakdown",
  "Driver Absent",
  "Fuel Shortage",
  "Route Blocked",
  "Accident",
  "Missing Documents",
  "Cargo Damage",
  "Other",
].map((value) => ({ value, label: value }));

const includeCurrent = (options, value, label) =>
  !value || options.some((option) => String(option.value) === String(value))
    ? options
    : [{ value, label: label || String(value) }, ...options];

export default function IssueFormFields({
  service,
  form,
  setForm,
  lookups,
  record,
  statusMode = false,
  disabled = false,
}) {
  const payment = useIssuePayment(service, form, setForm);
  const [heads, setHeads] = useState({
    options: [],
    loading: false,
    error: "",
  });
  useEffect(() => {
    let active = true;
    if (!form.employee_id || !form.payment_method) {
      setHeads({ options: [], loading: false, error: "" });
      return;
    }
    setHeads({ options: [], loading: true, error: "" });
    service
      .getPaymentHeadOptions(form.payment_method, form.employee_id)
      .then((items) => {
        if (active)
          setHeads({
            options: items.map((item) => ({
              value: item.value ?? item.id,
              label: item.label || item.shortName || item.name || item.bankName,
            })),
            loading: false,
            error: "",
          });
      })
      .catch((error) => {
        if (active)
          setHeads({
            options: [],
            loading: false,
            error: errorMessage(error, "Payment heads could not be loaded."),
          });
      });
    return () => {
      active = false;
    };
  }, [service, form.employee_id, form.payment_method]);
  const change = (name, value) =>
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "company_id"
        ? { employee_id: "", account_head: "", paymentHead_id: "" }
        : {}),
      ...(name === "employee_id" ? { account_head: "" } : {}),
      ...(["employee_id", "payment_method"].includes(name)
        ? { paymentHead_id: "" }
        : {}),
    }));
  const headOptions = heads.options;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <IssueField
        label="Company"
        name="company_id"
        value={form.company_id}
        onChange={change}
        disabled={statusMode || disabled}
        options={includeCurrent(
          lookups.companyOptions,
          form.company_id,
          record?.company?.nameEn || record?.company?.name,
        )}
      />
      {!statusMode && (
        <IssueField
          label="Sector"
          name="sector_id"
          value={form.sector_id}
          onChange={change}
          disabled={disabled}
          options={includeCurrent(
            lookups.sectorOptions,
            form.sector_id,
            record?.sector?.name,
          )}
        />
      )}
      <div>
        <IssueField
          label={`Employee${payment.ledger ? ` (Balance: ${amount(payment.ledger.amount)})` : ""}`}
          name="employee_id"
          value={form.employee_id}
          onChange={change}
          disabled={
            statusMode ||
            disabled ||
            !form.company_id ||
            lookups.employeesLoading
          }
          options={includeCurrent(
            lookups.employeeOptions,
            form.employee_id,
            record?.employee?.employeeName,
          )}
        />
        {lookups.employeeError && (
          <p role="alert" className="mt-1 text-xs text-danger-500">
            {lookups.employeeError}
          </p>
        )}
        {form.employee_id && payment.ledger?.has_ledger === false && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-xs text-danger-500">
              Add the employee ledger first.
            </span>
            <button
              type="button"
              disabled={payment.creating || disabled}
              onClick={payment.createLedger}
              className="btn btn-sm bg-primary-500 text-white"
            >
              {payment.creating ? "Creating..." : "+ Add Ledger"}
            </button>
          </div>
        )}
      </div>
      {!statusMode && (
        <IssueField
          label="Issue Date"
          name="issue_date"
          type="date"
          value={form.issue_date}
          onChange={change}
          disabled={disabled}
        />
      )}
      <IssueField
        label="Payment Method"
        name="payment_method"
        value={form.payment_method}
        onChange={change}
        disabled={disabled}
        options={includeCurrent(paymentMethods, form.payment_method)}
      />
      <IssueField
        label="Payment Head"
        name="paymentHead_id"
        value={form.paymentHead_id}
        onChange={change}
        disabled={
          disabled || heads.loading || !form.employee_id || !form.payment_method
        }
        isLoading={heads.loading}
        options={includeCurrent(
          headOptions,
          form.paymentHead_id,
          record?.bank?.name || record?.bank?.bankName,
        )}
      >
        {heads.error && (
          <p role="alert" className="mt-1 text-xs text-danger-500">
            {heads.error}
          </p>
        )}
      </IssueField>
      <IssueField
        label="Requested Amount"
        name="advance_amount"
        type="number"
        min="0.01"
        step="0.01"
        value={form.advance_amount}
        onChange={change}
        disabled={disabled}
      />
      {!statusMode && (
        <>
          <IssueField
            label="Payment Reference"
            name="payment_reference"
            value={form.payment_reference}
            onChange={change}
            disabled={disabled}
          />
          <div className="xl:col-span-2">
            <IssueField
              label="Purpose"
              name="purpose"
              options={includeCurrent(purposeOptions, form.purpose)}
              value={form.purpose}
              onChange={change}
              disabled={disabled}
            />
          </div>
          <div className="xl:col-span-2">
            <IssueField
              label="Note"
              name="note"
              type="textarea"
              rows={3}
              value={form.note}
              onChange={change}
              disabled={disabled}
            />
          </div>
        </>
      )}
    </div>
  );
}
