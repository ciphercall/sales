import {
  emptyItem,
  Field,
  SearchSelect,
  ItemPaymentFields,
  useExpenditureLookups,
} from "@/pages/expened-desert/ExpenedDesertForm";

export const allocationItem = (form, fallbackEmployee = "") => ({
  ...emptyItem(),
  ...Object.fromEntries(
    Object.keys(emptyItem()).map((key) => [key, form[key] ?? emptyItem()[key]]),
  ),
  ledgerId: form.expenseHead || "",
  employeeId: form.employeeId ?? fallbackEmployee,
  payment_method: form.paymentMethod || "",
  payment_head_id: form.paymentHead_id || "",
});
export const allocationAmount = (item) =>
  Math.round(
    (Number(item.qty || 0) * Number(item.rate || 0) +
      Number(item.vatAmount || 0) -
      Number(item.taxAmount || 0)) *
      100,
  ) / 100;

export default function ExpenseAllocationFields({
  form,
  setForm,
  employeeId,
  lookups,
}) {
  const { options, loading, errors } = lookups;
  const item = allocationItem(form, employeeId);
  const change = (key, value, label) =>
    setForm((previous) => {
      const field =
        {
          ledgerId: "expenseHead",
          payment_method: "paymentMethod",
          payment_head_id: "paymentHead_id",
        }[key] || key;
      const next = { ...previous, [field]: value };
      if (key === "payment_head_id")
        next.payableAccountLedgerName = label || "";
      if (["employeeId", "payment_method"].includes(key))
        next.paymentHead_id = "";
      if (["qty", "rate", "vatAmount", "taxAmount"].includes(key))
        next.amount = allocationAmount(allocationItem(next, employeeId));
      return next;
    });
  const gross = Number(item.qty || 0) * Number(item.rate || 0);
  const money = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  return (
    <div className="space-y-4">
      {errors.length > 0 && (
        <p role="alert" className="text-sm text-rose-500">
          Some expense dropdowns could not be loaded: {errors.join(", ")}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <SearchSelect
          label="Expense Ledger"
          value={item.ledgerId}
          options={options.ledgers}
          required
          disabled={loading}
          onChange={(value) => change("ledgerId", value)}
        />
        <div className="md:col-span-2">
          <Field
            label="Expense Description"
            value={item.description}
            placeholder="Detailed expense particulars…"
            onChange={(value) => change("description", value)}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <Field
          label="Quantity"
          type="number"
          min="0.01"
          step="0.01"
          required
          value={item.qty}
          onChange={(value) => change("qty", value)}
        />
        <Field
          label="Rate"
          type="number"
          min="0"
          step="0.01"
          required
          value={item.rate}
          onChange={(value) => change("rate", value)}
        />
        <div>
          <p className="mb-1 text-xs font-semibold">Gross Amount</p>
          <output className="flex h-10 items-center rounded-lg bg-indigo-500/10 px-3 text-sm font-semibold text-indigo-500">
            ৳ {money(gross)}
          </output>
        </div>
        <Field
          label="VAT (+)"
          type="number"
          min="0"
          step="0.01"
          value={item.vatAmount}
          onChange={(value) => change("vatAmount", value)}
        />
        <Field
          label="Tax (-)"
          type="number"
          min="0"
          step="0.01"
          value={item.taxAmount}
          onChange={(value) => change("taxAmount", value)}
        />
        <div>
          <p className="mb-1 text-xs font-semibold">Item Net</p>
          <output className="flex h-10 items-center rounded-lg bg-emerald-500/10 px-3 text-sm font-semibold text-emerald-500">
            ৳ {money(allocationAmount(item))}
          </output>
        </div>
      </div>
      <div className="border-t border-dashed border-slate-300 pt-3 dark:border-slate-700">
        <h4 className="mb-3 text-xs font-bold uppercase">
          Cost Allocation & Operational References
        </h4>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          {[
            ["departmentId", "Department", options.departments],
            ["vehicleId", "Vehicle", options.vehicles],
            ["flockId", "Flock", options.flocks],
            ["employeeId", "Employee", options.employees],
          ].map(([key, label, list]) => (
            <SearchSelect
              key={key}
              label={label}
              value={item[key]}
              options={list}
              disabled={loading}
              onChange={(value) => change(key, value)}
            />
          ))}
          <ItemPaymentFields item={item} disabled={loading} onChange={change} />
          {[
            ["costCenterId", "Cost Center ID"],
            ["farmId", "Farm ID"],
            ["projectId", "Project ID"],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={item[key]}
              type="number"
              min="1"
              onChange={(value) => change(key, value)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
