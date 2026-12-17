import { suspenseAvailableAmount } from "./from/SuspenseTable";
import { normalizeSettlementRelations } from "./helpers/normalizeRelations";
import { useEffect, useState, useMemo, useRef } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useNavigate, useParams } from "react-router-dom";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import FilterSection from "@/pages/suspense-expense-settlement/from/FilterSection.jsx";
import SuspenseTable from "@/pages/suspense-expense-settlement/from/SuspenseTable.jsx";
import SettlementSummary from "@/pages/suspense-expense-settlement/from/SettlementSummary.jsx";
import SettlementService from "@/services/SettlementService.js";
import SettlementExp from "@/pages/suspense-expense-settlement/from/SettlementExp.jsx";
import BackButton from "@/components/ui/BackButton.jsx";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
const settlementService = new SettlementService();
export default function SettlementForm() {
  const { t } = useTranslation("translation", {
    keyPrefix: "settlements",
  });
  const { id: settlementId } = useParams();
  const [filters, setFilters] = useState({
    company_id: "",
    employee_id: "",
    sector_id: "",
  });
  const navigate = useNavigate();
  const loadedCriteria = useRef(null);
  const searchRequest = useRef(0);
  const criteriaKey = (values) =>
    JSON.stringify([
      String(values.company_id || ""),
      String(values.sector_id || ""),
      String(values.employee_id || ""),
    ]);
  const [companies, setCompanies] = useState([]);
  const [expensesData, setExpensesData] = useState([]);
  const [suspenses, setSuspenses] = useState([]);
  const [companyDataLoad, setCompanyDataLoad] = useState(false);
  const dispatch = useDispatch();
  const [expenses, setExpenses] = useState([]);
  const advanceTotal = useMemo(
    () => suspenses.reduce((sum, s) => sum + suspenseAvailableAmount(s), 0),
    [suspenses],
  );
  const expenseTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0),
    [expenses],
  );
  const returnAmount = useMemo(
    () => advanceTotal - expenseTotal,
    [advanceTotal, expenseTotal],
  );
  const [settlement, setSettlement] = useState({
    date: dayjs().format("YYYY-MM-DD"),
    paymentMethod: "",
    paymentHead: "",
    note: "",
  });
  const [isSettlement, setIsSettlement] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const fetchSettlement = async () => {
      try {
        setLoading(true);
        const res = await settlementService.getOne(settlementId);
        if (!res) throw new Error("Settlement not found");
        if (res.company?.id) {
          setCompanies((previous) =>
            previous.some(
              (company) => String(company.value) === String(res.company.id),
            )
              ? previous
              : [
                  {
                    value: res.company.id,
                    label: res.company.nameEn || res.company.name,
                  },
                  ...previous,
                ],
          );
        }
        const values = {
          company_id: res.company_id ?? res.company?.id ?? "",
          employee_id:
            res.sales_employee_id ??
            res.employee?.employeeId ??
            res.employee_id ??
            "",
          sector_id: res.sector_id ?? res.sector?.id ?? "",
        };
        setFilters(values);
        loadedCriteria.current = criteriaKey(values);
        const normalized = normalizeSettlementRelations(res);
        const suspenseRows = normalized.suspense.map((item) => ({
          ...item,
          company: item.company ?? res.company,
          sector: item.sector ?? res.sector,
          employee: item.employee ?? res.employee,
          company_id: item.company_id ?? values.company_id,
          sector_id: item.sector_id ?? values.sector_id,
          employee_id: item.sales_employee_id ?? values.employee_id,
        }));
        setSuspenses(suspenseRows);
        setExpensesData(normalized.expense);
        setExpenses(
          normalized.expense.map((item) => ({
            ...item,
            isNew: false,
            expenseHead: item.expense_head_id,
            paymentMethod: item.payment_method,
            voucherNumber: item.voucher_number,
          })),
        );
        const receiving = Number(res.return_amount ?? 0) > 0;
        const cash =
          Number(
            receiving ? res.cash_return_received : res.cash_paid_to_employee,
          ) || 0;
        const selectedHead = res.payment_head_id ?? res.bank?.id;
        setSettlement({
          date:
            res.settlement_date?.slice(0, 10) || dayjs().format("YYYY-MM-DD"),
          paymentMethod: res.payment_method ?? "",
          paymentHead: selectedHead ?? "",
          headLabel: res.bank?.shortName || res.bank?.name,
          cashAmount: String(cash),
          paymentReference: res.payment_reference ?? "",
          receiveAccountHeadId: res.receive_account_head_id ?? null,
          bankHeadId: res.payment_head_id ?? null,
          expenseHeadId: res.expense_head_id ?? null,
          payableId: res.payable_id ?? null,
          receivableId: res.receivable_id ?? null,
          note: res.note ?? "",
        });
        setIsSettlement(cash > 0);
      } catch (err) {
        console.error("❌ Failed to load settlement:", err);
        toast.error(t("load_settlement_failed"));
      } finally {
        setLoading(false);
      }
    };
    if (settlementId) fetchSettlement();
  }, [settlementId, t]);
  useEffect(() => {
    (async () => {
      try {
        const companyRes = await settlementService.getCompanies();
        const options = companyRes.map((company) => ({
          value: company.id,
          label: company.nameEn || company.name,
        }));
        setCompanies((previous) => [
          ...new Map(
            [...previous, ...options].map((company) => [
              String(company.value),
              company,
            ]),
          ).values(),
        ]);
      } catch (err) {
        console.error("❌ Failed to load dropdowns:", err);
      }
    })();
  }, [settlementId, companyDataLoad]);
  const handleSearch = async () => {
    if (!filters.company_id || !filters.sector_id || !filters.employee_id) {
      toast.warn("Select Company, Sector and Employee.");
      return;
    }
    const request = ++searchRequest.current;
    const requestedFilters = {
      company_id: filters.company_id,
      sector_id: filters.sector_id,
      employee_id: filters.employee_id,
    };
    try {
      setLoading(true);
      const res = await settlementService.searchSuspenses(requestedFilters);
      if (request !== searchRequest.current) return;
      if (res?.code === "NO_AVAILABLE_RECORDS") {
        loadedCriteria.current = null;
        setSuspenses([]);
        setExpensesData([]);
        toast.error(res.message || t("load_suspense_failed"));
        return;
      }
      loadedCriteria.current = criteriaKey(requestedFilters);
      setSuspenses(Array.isArray(res?.suspense) ? res.suspense : []);
      setExpensesData(Array.isArray(res?.expense) ? res.expense : []);
    } catch (err) {
      if (request !== searchRequest.current) return;
      if (err?.response?.data?.code === "NO_AVAILABLE_RECORDS") {
        loadedCriteria.current = null;
        setSuspenses([]);
        setExpensesData([]);
      }
      toast.error(err?.response?.data?.message || t("load_suspense_failed"));
      console.error(err);
    } finally {
      if (request === searchRequest.current) setLoading(false);
    }
  };
  const handleReset = () => {
    searchRequest.current += 1;
    loadedCriteria.current = null;
    setFilters({
      company_id: "",
      employee_id: "",
      sector_id: "",
    });
    setSuspenses([]);
    setExpenses([]);
    setExpensesData([]);
    setIsSettlement(false);
    setErrors({});
    setSettlement({
      date: dayjs().format("YYYY-MM-DD"),
      paymentMethod: "",
      paymentHead: "",
      note: "",
    });
  };
  const formattedExpenses = expenses.map((e) => ({
    id: e.isNew ? "" : e.id || null,
    date: e.date,
    expense_head_id: e.expenseHead,
    payment_method: e.paymentMethod,
    payment_head_id: e.paymentHead_id || e.payment_head_id || "",
    amount: Number(e.amount || 0),
    note: e.note || "",
    voucherNumber: e.voucherNumber || "",
    ...(e.items ? { items: e.items } : {}),
  }));
  const handleSubmit = async () => {
    if (saving) return;
    if (loadedCriteria.current !== criteriaKey(filters)) {
      toast.warn("Search again after changing Company, Sector or Employee.");
      return;
    }
    setSaving(true);
    try {
      setCompanyDataLoad(true);
      if (suspenses.length === 0) {
        toast.warn(t("no_suspense_found"));
        setCompanyDataLoad(false);
        return;
      }
      if (isSettlement) {
        let newErrors = {};
        if (!settlement.paymentMethod) {
          toast.warn(t("payment_type_required"));
          newErrors.paymentMethod = t("payment_type_required");
        }
        if (!settlement.paymentHead) {
          toast.warn(t("payment_head_required"));
          newErrors.paymentHead = t("payment_head_required");
        }
        if (Object.keys(newErrors).length > 0) {
          setErrors(newErrors);
          setCompanyDataLoad(false);
          return;
        }
      }
      const first = suspenses[0];
      const receivableAmount = returnAmount > 0 ? Number(returnAmount) : 0;
      const payableAmountFinal =
        returnAmount < 0 ? Math.abs(Number(returnAmount)) : 0;
      const cashAmount = isSettlement
        ? Number(settlement.cashAmount ?? Math.abs(returnAmount))
        : 0;
      if (
        !Number.isFinite(cashAmount) ||
        cashAmount < 0 ||
        cashAmount > Math.abs(returnAmount)
      ) {
        toast.warn(
          "Cash amount must be between zero and the return/payable amount.",
        );
        return;
      }
      const receivable_id = settlement.receivableId ?? null;
      const payable_id = settlement.payableId ?? null;
      // const payload = {
      //   company_id: filters.company_id || first.company_id || null,
      //   sales_employee_id: filters.employee_id || first.sales_employee_id || first.employee_id || null,
      //   sector_id: filters.sector_id || first.sector_id || null,
      //   suspenses: suspenses.map((s) => ({
      //     id: s.id,
      //   })),
      //   cash_return_received: returnAmount > 0 ? cashAmount : 0,
      //   cash_paid_to_employee: returnAmount < 0 ? cashAmount : 0,
      //   employee_due_carried: Math.max(0, receivableAmount - (returnAmount > 0 ? cashAmount : 0)),
      //   employee_payable_carried: Math.max(0, payableAmountFinal - (returnAmount < 0 ? cashAmount : 0)),
      //   receivable_id: receivable_id,
      //   payable_id: payable_id,
      //   payment_method: settlement.paymentMethod || null,
      //   payment_reference: settlement.paymentReference || null,
      //   receive_account_head_id: settlement.receiveAccountHeadId ?? first.receive_account_head_id ?? first.accountLedgerName?.id ?? null,
      //   payment_head_id: isSettlement ? Number(settlement.paymentHead) || null : settlement.bankHeadId ?? null,
      //   expense_head_id: settlement.expenseHeadId ?? null,
      //   used_total: expenseTotal,
      //   advance_amount: advanceTotal,
      //   expense_total: expenseTotal,
      //   return_amount: receivableAmount,
      //   payable_amount: payableAmountFinal,
      //   note: settlement.note,
      //   settlement_date: settlement.date,
      //   expenses: formattedExpenses,
      // };

      const payload = {
        company_id: filters.company_id || first.company_id || null,
        sales_employee_id:
          filters.employee_id ||
          first.sales_employee_id ||
          first.employee_id ||
          null,
        sector_id: filters.sector_id || first.sector_id || null,

        suspense_ids: suspenses.map((s) => Number(s.id)),

        cash_return_received: returnAmount > 0 ? cashAmount : 0,
        cash_paid_to_employee: returnAmount < 0 ? cashAmount : 0,

        employee_due_carried: Math.max(
          0,
          receivableAmount - (returnAmount > 0 ? cashAmount : 0),
        ),

        employee_payable_carried: Math.max(
          0,
          payableAmountFinal - (returnAmount < 0 ? cashAmount : 0),
        ),

        payment_method: settlement.paymentMethod || null,
        payment_reference: settlement.paymentReference || null,

        receive_account_head_id:
          settlement.receiveAccountHeadId ??
          first.receive_account_head_id ??
          first.accountLedgerName?.id ??
          null,

        payment_head_id: isSettlement
          ? Number(settlement.paymentHead) || null
          : (settlement.bankHeadId ?? null),

        receivable_id:
          returnAmount > 0 && isSettlement
            ? Number(settlement.paymentHead) || null
            : null,

        payable_id: settlement.payableId ?? null,

        expense_head_id:
          settlement.expenseHeadId || expenses[0]?.expenseHead || null,

        used_total: expenseTotal,
        advance_amount: advanceTotal,
        expense_total: expenseTotal,
        return_amount: receivableAmount,
        payable_amount: payableAmountFinal,

        note: settlement.note,
        settlement_date: settlement.date,

        expenses: formattedExpenses.map((e) => ({
          ...e,
          source_id: e.id || null,
        })),
      };

      if (settlementId) {
        await settlementService.update(settlementId, payload);
      } else {
        await settlementService.create(payload);
      }
      toast.success(
        settlementId ? t("settlement_updated") : t("settlement_created"),
      );
      navigate("/expense-settles-index");
      setCompanyDataLoad(false);
      setSuspenses([]);
      setExpenses([]);
      handleReset();
    } catch (err) {
      console.error("❌ Settlement failed:", err);
      const validation = err?.response?.data?.errors;
      const details = validation
        ? Object.values(validation).flat().join(" ")
        : "";
      toast.error(
        details || err?.response?.data?.message || t("settlement_save_failed"),
      );
      setCompanyDataLoad(false);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  return (
    <div className="w-full min-w-0 space-y-4 pb-4">
      <div className="flex justify-end">
        <BackButton to="/expense-settles-index" />
      </div>
      <FilterSection
        filters={filters}
        setFilters={setFilters}
        companies={companies}
        onSearch={handleSearch}
        onReset={handleReset}
        loading={loading}
      />

      {suspenses.length > 0 && (
        <>
          <SuspenseTable
            suspenses={suspenses}
            advanceTotal={advanceTotal}
            filters={filters}
          />
          <SettlementExp
            key={settlementId || "create"}
            data={expensesData}
            onClose={() => setExpenses([])}
            handleReload={handleSearch}
            expenses={expenses}
            setExpenses={setExpenses}
            settlementId={settlementId}
            filters={filters}
            loading={loading}
          />
          <SettlementSummary
            saving={saving}
            filters={filters}
            settlement={settlement}
            setSettlement={setSettlement}
            advanceTotal={advanceTotal}
            expenseTotal={expenseTotal}
            returnAmount={returnAmount}
            isSettlement={isSettlement}
            settlementId={settlementId}
            setIsSettlement={setIsSettlement}
            errors={errors}
            setErrors={setErrors}
            onSubmit={handleSubmit}
          />
        </>
      )}
    </div>
  );
}
