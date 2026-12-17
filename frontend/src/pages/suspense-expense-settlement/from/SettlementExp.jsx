import { useState, useEffect } from "react";
import ModalTable from "@/pages/suspense-expense-settlement/from/ModalTable.jsx";
import {
  PencilSquareIcon,
  TrashIcon,
  PlusIcon,
  ArrowPathIcon,
} from "@heroicons/react/16/solid";
import { TableRow as BTR, TableCell as TD } from "@/components/table";
import ExpenseAllocationFields, {
  allocationItem,
  allocationAmount,
} from "./ExpenseAllocationFields";
import {
  emptyItem,
  useExpenditureLookups,
} from "@/pages/expened-desert/ExpenedDesertForm";
import { useGlobalData } from "@/pages/suspense-expense-settlement/SettlementDataContext.jsx";
import SettlementService from "@/services/SettlementService.js";
import Card from "@/components/ui/Card.jsx";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import AuthorizationService from "@/services/AuthorizationService";
const settlementService = new SettlementService();
const Detail = ({ label, value }) => (
  <div>
    <span className="text-xs text-slate-500 dark:text-slate-400">
      {label}:{" "}
    </span>
    {value ?? "—"}
  </div>
);
export const mapItemToRow = (item, payableAccountLedgerName = "") => ({
  ...item,
  id: item?.id,
  paymentMethod: item?.paymentType ?? item?.payment_method ?? "",
  voucherNumber: item?.voucherNo ?? item?.voucher_number ?? "",
  expenseHead:
    item?.accountLedgerName?.id ||
    item?.expense_head_id ||
    item?.items?.[0]?.ledgerId ||
    "",
  paymentHead_id:
    item?.bank?.id ||
    item?.payableAccountLedgerName?.id ||
    item?.paymentHeadId ||
    item?.payment_head_id ||
    item?.paymentHead_id ||
    item?.items?.[0]?.payment_head_id ||
    "",
  payableAccountLedgerName:
    payableAccountLedgerName || item?.payableAccountLedgerName?.name || "",
  date: (item?.voucherDate || item?.date || "").slice(0, 10),
  amount: Number(item?.netAmount ?? item?.amount ?? 0),
  note: item?.remarks ?? item?.note ?? "",
  subExpenses: item?.subExpenses || [],
  isNew: false,
  isEdited: false,
});
export default function SettlementExp({
  filters = {},
  data = [],
  setExpenses,
  loading,
  settlementId,
}) {
  const { t } = useTranslation("translation", {
    keyPrefix: "settlements",
  });
  const columns = [
    "Expense Ledger / Description",
    "Quantity / Rate",
    "Amounts",
    "Cost Allocation",
    "Employee / Payment",
    "Reference IDs",
    "Net Amount",
    "Actions",
  ];
  const allocationLookups = useExpenditureLookups();
  const labelFor = (list, value) =>
    allocationLookups.options[list]?.find(
      (option) => String(option.value) === String(value),
    )?.label || (value ? `#${value}` : "—");
  const money = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const [subExpenses, setSubExpenses] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [deleteExpenseIds, setDeleteExpenseIds] = useState([]);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const { expensesAllData, bankListsData, fetchData } = useGlobalData();
  const employeeId =
    filters.employee_id ||
    data?.[0]?.employee_id ||
    data?.[0]?.employee?.employeeId;
  useEffect(() => {
    if (expensesAllData.length === 0) fetchData("expenseNames");
    if (bankListsData.length === 0) fetchData("bankLists");
  }, [bankListsData.length, expensesAllData.length, fetchData]);
  useEffect(() => {
    if (!data?.length) {
      setRows([]);
      return;
    }
    let cancelled = false;
    const initRows = async () => {
      if (!settlementId) {
        const mapped = data.map((item) => mapItemToRow(item));
        if (!cancelled) setRows(mapped);
        return;
      }
      const mapped = await Promise.all(
        data.map(async (item) => {
          let payableAccountLedgerName =
            item?.payableAccountLedgerName?.name || "";
          try {
            const res = await settlementService.getPaymentHeadOptions();
            const matched = res.data.find(
              (opt) =>
                String(opt.id) ===
                String(
                  item?.bank?.id ||
                    item?.payableAccountLedgerName?.id ||
                    item?.paymentHead_id,
                ),
            );
            if (matched) {
              payableAccountLedgerName = matched.name || matched.shortName;
            }
          } catch (e) {
            console.warn("Payment head label fetch failed:", e);
          }
          return mapItemToRow(item, payableAccountLedgerName);
        }),
      );
      if (!cancelled) setRows(mapped);
    };
    initRows();
    return () => {
      cancelled = true;
    };
  }, [data, employeeId, settlementId, filters.company_id]);
  const [formData, setFormData] = useState({
    ...emptyItem(),
    employeeId: employeeId || "",
    paymentMethod: "employee suspense",
    voucherNumber: 0,
    date: new Date().toISOString().split("T")[0],
    expenseHead: "",
    paymentHead_id: "",
    payableAccountLedgerName: "",
    subHead: "",
    amount: "",
    note: "",
  });
  useEffect(() => {
    if (formData.expenseHead === "servicing") {
      const total = subExpenses.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0,
      );
      setFormData((prev) => ({
        ...prev,
        amount: total,
      }));
    }
  }, [subExpenses, formData.expenseHead]);
  useEffect(() => {
    if (!formData.expenseHead) return;
    const exists = rows?.some(
      (row) =>
        String(row.expenseHead) === String(formData.expenseHead) &&
        row.id !== editingId,
    );
    setError(exists ? t("expense_head_exists") : "");
  }, [formData.expenseHead, rows, editingId, t]);
  useEffect(() => {
    setExpenses(rows);
  }, [rows, setExpenses]);
  const handleAction = (id) => {
    const row = rows.find((r) => r.id === id);
    setRows((prev) => prev.filter((r) => r.id !== id));
    if (row && !row.isNew) {
      setDeleteExpenseIds((prev) => [...prev, id]);
    }
  };
  const handleChange = (e) => {
    const { name, value, label } = e.target;
    if (name === "paymentMethod") {
      setFormData((prev) => ({
        ...prev,
        paymentMethod: value,
        paymentHead_id: "",
        payableAccountLedgerName: "",
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const handleEdit = (row) => {
    if (!new AuthorizationService().canShow(permissions.exSettle.addExpense))
      return;
    setEditingId(row.id);
    setFormData({
      ...emptyItem(),
      ...row.items?.[0],
      employeeId: row.items?.[0]?.employeeId ?? employeeId ?? "",
      qty: row.items?.[0]?.qty ?? 1,
      rate: row.items?.[0]?.rate ?? row.amount ?? 0,
      paymentMethod:
        row.items?.[0]?.paymentMethod ||
        row.items?.[0]?.payment_method ||
        row.paymentMethod ||
        "",
      voucherNumber: row.voucherNumber || "",
      date: row.date || "",
      expenseHead: row.expenseHead || "",
      paymentHead_id:
        row.items?.[0]?.paymentHeadId ||
        row.items?.[0]?.payment_head_id ||
        row.paymentHead_id ||
        "",
      payableAccountLedgerName: row.payableAccountLedgerName || "",
      subHead: row.subHead || "",
      amount: row.amount || "",
      note: row.note || "",
    });
    setSubExpenses(row.subExpenses || []);
  };
  const handleAdd = () => {
    if (!new AuthorizationService().canShow(permissions.exSettle.addExpense))
      return;
    if (formData.expenseHead === "servicing" && subExpenses.length === 0) {
      alert(t("sub_expense_required"));
      return;
    }
    const item = allocationItem(formData, employeeId);
    const net = allocationAmount(item);
    if (
      !item.ledgerId ||
      !Number.isFinite(net) ||
      net <= 0 ||
      Number(item.qty) <= 0
    )
      return;
    const previousRow = rows.find((row) => row.id === editingId);
    const discount = Number(previousRow?.discountAmount || 0);
    const previousItem = previousRow?.items?.[0];
    const editedItem = {
      ...previousItem,
      ...item,
      amount: Number(item.qty) * Number(item.rate),
      netAmount: net,
    };
    for (const [key, name, list] of [
      ["ledgerId", "ledgerName", "ledgers"],
      ["employeeId", "employeeName", "employees"],
      ["departmentId", "departmentName", "departments"],
      ["vehicleId", "vehicleName", "vehicles"],
      ["flockId", "flockName", "flocks"],
    ]) {
      if (String(previousItem?.[key] ?? "") !== String(item[key] ?? "")) {
        editedItem[name] =
          allocationLookups.options[list]?.find(
            (option) => String(option.value) === String(item[key]),
          )?.label || null;
      }
    }
    const items = [editedItem, ...(previousRow?.items?.slice(1) || [])];
    const voucherNet =
      Math.round(
        (items.reduce(
          (sum, entry) =>
            sum + Number(entry.netAmount ?? allocationAmount(entry)),
          0,
        ) -
          discount) *
          100,
      ) / 100;
    if (voucherNet < 0) return;
    const expenseData = {
      ...formData,
      amount: voucherNet,
      netAmount: voucherNet,
      discountAmount: discount,
      items,
    };
    if (editingId) {
      setRows((prev) =>
        prev.map((row) =>
          row.id === editingId
            ? {
                ...row,
                ...expenseData,
                subExpenses,
                isEdited: !row.isNew,
              }
            : row,
        ),
      );
    } else {
      setRows((prev) => [
        ...prev,
        {
          id: Date.now(),
          ...expenseData,
          subExpenses,
          isNew: true,
          isEdited: false,
        },
      ]);
    }
    setEditingId(null);
    setFormData({
      ...emptyItem(),
      employeeId: employeeId || "",
      paymentMethod: "employee suspense",
      voucherNumber: 0,
      date: new Date().toISOString().split("T")[0],
      expenseHead: "",
      paymentHead_id: "",
      payableAccountLedgerName: "",
      subHead: "",
      amount: "",
      note: "",
    });
    setSubExpenses([]);
  };
  const handleReset = () => {
    setFormData({
      ...emptyItem(),
      employeeId: employeeId || "",
      paymentMethod: "employee suspense",
      voucherNumber: 0,
      date: new Date().toISOString().split("T")[0],
      expenseHead: "",
      paymentHead_id: "",
      payableAccountLedgerName: "",
      subHead: "",
      amount: "",
      note: "",
    });
    setEditingId(null);
    setSubExpenses([]);
  };
  const totalAmount = rows?.reduce(
    (acc, row) => acc + Number(row.amount || 0),
    0,
  );
  return (
    <Card
      title={t("expense_list")}
      className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
      headerslot={
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
          {rows.length} {rows.length === 1 ? "expense" : "expenses"}
        </span>
      }
    >
      <div>
        <div className="[&_table]:min-w-[1500px] [&_td]:align-top [&_th]:whitespace-nowrap">
          <ModalTable columns={columns} total={totalAmount} type="settlement">
            {rows.flatMap((row) =>
              (row.items?.length
                ? row.items
                : [
                    allocationItem(
                      {
                        ...row,
                        qty: row.qty ?? 1,
                        rate: row.rate ?? row.amount,
                      },
                      employeeId,
                    ),
                  ]
              ).map((item, index) => {
                return (
                  <BTR key={`${row.id}-${index}`}>
                    <TD className="py-3">
                      <div className="min-w-[180px] space-y-1">
                        <div className="font-semibold">
                          {item.ledgerName ||
                            labelFor("ledgers", item.ledgerId)}
                        </div>
                        <Detail
                          label="Description"
                          value={item.description || "—"}
                        />
                      </div>
                    </TD>
                    <TD>
                      <div className="min-w-[110px] space-y-1">
                        <Detail label="Quantity" value={item.qty ?? 1} />
                        <Detail label="Rate" value={money(item.rate)} />
                      </div>
                    </TD>
                    <TD>
                      <div className="min-w-[150px] space-y-1">
                        <Detail
                          label="Gross Amount"
                          value={money(
                            Number(item.qty || 0) * Number(item.rate || 0),
                          )}
                        />
                        <Detail label="VAT (+)" value={money(item.vatAmount)} />
                        <Detail label="Tax (-)" value={money(item.taxAmount)} />
                      </div>
                    </TD>
                    <TD>
                      <div className="min-w-[160px] space-y-1">
                        <Detail
                          label="Department"
                          value={
                            item.departmentName ||
                            labelFor("departments", item.departmentId)
                          }
                        />
                        <Detail
                          label="Vehicle"
                          value={
                            item.vehicleName ||
                            labelFor("vehicles", item.vehicleId)
                          }
                        />
                        <Detail
                          label="Flock"
                          value={
                            item.flockName || labelFor("flocks", item.flockId)
                          }
                        />
                      </div>
                    </TD>
                    <TD>
                      <div className="min-w-[210px] space-y-1">
                        <Detail
                          label="Employee"
                          value={
                            item.employeeName ||
                            labelFor("employees", item.employeeId)
                          }
                        />
                        <Detail
                          label="Payment Method"
                          value={
                            item.paymentMethod ||
                            item.payment_method ||
                            row.paymentMethod ||
                            "—"
                          }
                        />
                        <Detail
                          label="Payment Head"
                          value={
                            item.payableAccountLedgerName?.name ||
                            row.payableAccountLedgerName ||
                            (item.paymentHeadId ||
                            item.payment_head_id ||
                            row.paymentHead_id
                              ? `#${item.paymentHeadId || item.payment_head_id || row.paymentHead_id}`
                              : "—")
                          }
                        />
                      </div>
                    </TD>
                    <TD>
                      <div className="min-w-[120px] space-y-1">
                        <Detail
                          label="Cost Center ID"
                          value={item.costCenterId || "—"}
                        />
                        <Detail label="Farm ID" value={item.farmId || "—"} />
                        <Detail
                          label="Project ID"
                          value={item.projectId || "—"}
                        />
                      </div>
                    </TD>
                    <TD className="text-right font-semibold">
                      <div className="min-w-[150px] space-y-1">
                        <Detail
                          label="Item Net"
                          value={money(
                            item.netAmount ??
                              (item.rate != null
                                ? allocationAmount(item)
                                : row.amount),
                          )}
                        />
                        {index === 0 && Number(row.discountAmount || 0) > 0 && (
                          <>
                            <Detail
                              label="Voucher Discount"
                              value={money(row.discountAmount)}
                            />
                            <Detail
                              label="Voucher Net"
                              value={money(row.amount)}
                            />
                          </>
                        )}
                      </div>
                    </TD>
                    <TD className="py-2">
                      <Renderer permissions={[permissions.exSettle.addExpense]}>
                        <button
                          type="button"
                          aria-label={`Edit expense ${row.voucherNumber || row.id}`}
                          className="mr-2 rounded-lg bg-emerald-500/10 p-2 transition-colors hover:bg-emerald-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                          onClick={() => handleEdit(row)}
                        >
                          <PencilSquareIcon className="h-5 w-5 text-green-500 hover:text-green-600" />
                        </button>
                      </Renderer>
                      <button
                        type="button"
                        aria-label={`Delete expense ${row.voucherNumber || row.id}`}
                        className="rounded-lg bg-rose-500/10 p-2 transition-colors hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500"
                        onClick={() => handleAction(row.id)}
                      >
                        <TrashIcon className="h-5 w-5 text-rose-500 hover:text-rose-600" />
                      </button>
                    </TD>
                  </BTR>
                );
              }),
            )}
          </ModalTable>
        </div>

        <Renderer permissions={[permissions.exSettle.addExpense]}>
          <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/30 sm:p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {editingId ? (
                <PencilSquareIcon className="h-4 w-4 text-primary-500" />
              ) : (
                <PlusIcon className="h-4 w-4 text-primary-500" />
              )}
              {editingId ? "Edit Expense" : "Add Expense"}
            </h3>
            <div className="space-y-5">
              <ExpenseAllocationFields
                form={formData}
                setForm={setFormData}
                employeeId={employeeId}
                lookups={allocationLookups}
              />

              <div className="col-span-full mt-1 flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ArrowPathIcon className="h-4 w-4" />
                  {t("reset")}
                </button>
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={
                    formData.expenseHead === "servicing" &&
                    subExpenses.length === 0
                  }
                  className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors ${formData.expenseHead === "servicing" && subExpenses.length === 0 ? "cursor-not-allowed bg-gray-400" : "bg-primary-500 hover:bg-primary-600"}`}
                >
                  {editingId ? (
                    <PencilSquareIcon className="h-4 w-4" />
                  ) : (
                    <PlusIcon className="h-4 w-4" />
                  )}
                  {editingId ? t("update") : t("add")}
                </button>
              </div>
            </div>
          </section>
        </Renderer>
      </div>
    </Card>
  );
}
