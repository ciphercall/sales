import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import {
  LabelField,
  SelectField,
  UiSwitch,
} from "@/pages/suspense-expense-settlement/components/FormFields.jsx";
import { useEffect, useState } from "react";
import { paymentTypes } from "@/pages/suspense-expense-settlement/paymentOptions.js";
import SuspenseIssueService from "@/services/SuspenseIssueService";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
const paymentHeadService = new SuspenseIssueService();
export default function SettlementSummary({
  filters = {},
  saving,
  settlement,
  setSettlement,
  advanceTotal,
  expenseTotal,
  returnAmount,
  onSubmit,
  isSettlement,
  setIsSettlement,
  errors,
  settlementId,
  setErrors,
}) {
  const { t } = useTranslation("translation", {
    keyPrefix: "settlements",
  });
  const [employeeExpOption, setEmployeeExpOption] = useState([]);
  const filteredPaymentTypes = paymentTypes
    .filter((p) => p.value !== "employee suspense")
    .map((p) => ({
      ...p,
      label: t(`payment_type_${p.value.replaceAll(" ", "_")}`),
    }));
  useEffect(() => {
    let cancelled = false;
    const fetchPaymentHead = async () => {
      if (!settlement.paymentMethod || !filters.employee_id) {
        setEmployeeExpOption([]);
        return;
      }
      try {
        const options = await paymentHeadService.getPaymentHeadOptions(
          settlement.paymentMethod,
          filters.employee_id,
        );
        if (!cancelled) {
          setEmployeeExpOption(
            options.map((item) => ({
              value: item.value ?? item.id,
              label: item.label || item.shortName || item.name || item.bankName,
            })),
          );
        }
      } catch (error) {
        console.error("Failed to load payment heads:", error);
      }
    };
    fetchPaymentHead();
    return () => {
      cancelled = true;
    };
  }, [settlement.paymentMethod, filters.company_id, filters.employee_id]);
  const cashAmount = isSettlement
    ? Number(settlement.cashAmount ?? Math.abs(returnAmount))
    : 0;
  const carried = Math.max(
    0,
    Math.abs(returnAmount) - (Number.isFinite(cashAmount) ? cashAmount : 0),
  );
  const headOptions =
    settlement.paymentHead &&
    !employeeExpOption.some(
      (option) => String(option.value) === String(settlement.paymentHead),
    )
      ? [
          {
            value: settlement.paymentHead,
            label: settlement.headLabel || String(settlement.paymentHead),
          },
          ...employeeExpOption,
        ]
      : employeeExpOption;
  return (
    <Card
      title={t("settlement_summary")}
      className="overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-700"
    >
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row">
        <div className="w-full space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/30 md:w-1/2 lg:p-5">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 md:text-base">
              {returnAmount > 0 ? (
                <>
                  {t("receive_amount")}:{" "}
                  <span className="font-bold text-green-600">
                    {returnAmount.toFixed(2)}
                  </span>
                </>
              ) : (
                <>
                  {t("pay_amount")}:{" "}
                  <span className="font-bold text-red-600">
                    {Math.abs(returnAmount).toFixed(2)}
                  </span>
                </>
              )}
            </p>

            <UiSwitch enabled={isSettlement} setEnabled={setIsSettlement} />
          </div>

          {isSettlement && (
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <LabelField>
                  {returnAmount > 0 ? t("receive") : t("payment")} {t("type")}
                </LabelField>
                <SelectField
                  value={settlement.paymentMethod || ""}
                  options={filteredPaymentTypes}
                  onChange={(e) =>
                    setSettlement((s) => ({
                      ...s,
                      paymentMethod: e.target.value,
                      paymentHead: "",
                      headLabel: "",
                    }))
                  }
                />
                {errors.paymentMethod && (
                  <p className="text-xs text-red-500">{errors.paymentMethod}</p>
                )}
              </div>
              <div className="col-span-2">
                <LabelField htmlFor="settlementPaymentHead">
                  Payment Head
                </LabelField>
                <SelectField
                  value={settlement.paymentHead || ""}
                  onChange={(e) =>
                    setSettlement((s) => ({
                      ...s,
                      paymentHead: e.target.value,
                    }))
                  }
                  id="settlementPaymentHead"
                  options={headOptions}
                />
                {errors.paymentHead && (
                  <p className="text-xs text-red-500">{errors.paymentHead}</p>
                )}
              </div>
            </div>
          )}

          {isSettlement && (
            <div>
              <LabelField htmlFor="cashAmount">
                {returnAmount >= 0
                  ? "Cash Return Received"
                  : "Cash Paid to Employee"}
              </LabelField>
              <input
                id="cashAmount"
                type="number"
                min="0"
                max={Math.abs(returnAmount)}
                step="0.01"
                className="form-control py-2"
                value={settlement.cashAmount ?? Math.abs(returnAmount)}
                onChange={(event) =>
                  setSettlement((previous) => ({
                    ...previous,
                    cashAmount: event.target.value,
                  }))
                }
              />
            </div>
          )}
          <div>
            <LabelField htmlFor="paymentReference">
              Payment Reference
            </LabelField>
            <input
              id="paymentReference"
              className="form-control py-2"
              value={settlement.paymentReference ?? ""}
              onChange={(event) =>
                setSettlement((previous) => ({
                  ...previous,
                  paymentReference: event.target.value,
                }))
              }
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              {t("date")}
            </label>
            <input
              type="date"
              className="form-control py-2"
              value={settlement.date}
              onChange={(e) =>
                setSettlement((s) => ({
                  ...s,
                  date: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              {t("note")}
            </label>
            <textarea
              className="form-control py-2"
              rows={1}
              value={settlement.note}
              onChange={(e) =>
                setSettlement((s) => ({
                  ...s,
                  note: e.target.value,
                }))
              }
            ></textarea>
          </div>
        </div>

        <div className="hidden"></div>

        <div className="flex w-full flex-col rounded-xl border border-primary-200 bg-primary-50/30 p-5 dark:border-primary-500/20 dark:bg-primary-500/5 md:w-1/2">
          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-slate-200 pb-1 dark:border-slate-700">
              <span>{t("advance_amount")}:</span>
              <strong>{advanceTotal.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-1 dark:border-slate-700">
              <span>{t("expense_total")}:</span>
              <strong>{expenseTotal.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-1 dark:border-slate-700">
              <span>
                {returnAmount >= 0
                  ? "Employee Due Carried"
                  : "Employee Payable Carried"}
                :
              </span>
              <strong>{carried.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between pb-1 pt-1 text-lg font-bold dark:border-slate-700">
              <span>
                {returnAmount > 0 ? t("receivable") : t("payable")}{" "}
                {t("amount")}:{" "}
                <span className="text-amber-500">
                  {!isSettlement && ` [ ${t("to_employee_ledger")} ]`}
                </span>
              </span>
              <strong>{returnAmount.toFixed(2)}</strong>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
            <Button
              disabled={saving}
              isLoading={saving}
              className="w-full rounded-xl bg-primary-500 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-600"
              icon="heroicons:check"
              onClick={onSubmit}
            >
              {settlementId ? t("update_settlement") : t("create_settlement")}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
