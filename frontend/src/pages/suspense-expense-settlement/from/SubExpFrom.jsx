import {
  InputField,
  SelectField,
  TextareaField,
} from "@/pages/suspense-expense-settlement/components/FormFields.jsx";
import { subExpenseTypes } from "@/pages/suspense-expense-settlement/paymentOptions.js";
import { useState } from "react";
import { PlusIcon } from "@heroicons/react/16/solid";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
export default function SubExpFrom({ onSubExpensesChange }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    subExpenseType: "",
    amount: "",
    note: "",
  });
  const [subExpenses, setSubExpenses] = useState([]);
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const handleAddSubExpense = () => {
    if (!formData.subExpenseType || !formData.amount) return;
    const newSub = {
      id: Date.now(),
      subExpenseType: formData.subExpenseType,
      amount: Number(formData.amount),
      note: formData.note || "",
    };
    const updated = [...subExpenses, newSub];
    setSubExpenses(updated);
    onSubExpensesChange && onSubExpensesChange(updated);
    setFormData({
      subExpenseType: "",
      amount: "",
      note: "",
    });
  };
  const handleDelete = (id) => {
    const updated = subExpenses.filter((item) => item.id !== id);
    setSubExpenses(updated);
    onSubExpensesChange && onSubExpensesChange(updated);
  };
  return (
    <div className="col-span-3 rounded border border-gray-400 p-4">
      {subExpenses.length > 0 && (
        <div className="mb-2">
          {subExpenses.map((item) => (
            <div
              key={item.id}
              className="mt-1 flex items-center justify-between rounded bg-gray-100 p-2 text-sm dark:bg-gray-700"
            >
              <span>{item.subExpenseType}</span>
              <span>{item.amount}</span>
              <span>{item.note}</span>
              <button
                onClick={() => handleDelete(item.id)}
                className="rounded bg-rose-500 px-2 text-white hover:bg-rose-600"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-11 gap-2">
        <div className="col-span-4">
          <SelectField
            placeholder={t("companyInformationPage.select_sub_expense")}
            name="subExpenseType"
            options={subExpenseTypes}
            value={formData.subExpenseType}
            onChange={handleChange}
          />
        </div>
        <div className="col-span-3">
          <InputField
            placeholder={t("companyInformationPage.amount")}
            name="amount"
            type="number"
            value={formData.amount}
            onChange={handleChange}
          />
        </div>
        <div className="col-span-3">
          <TextareaField
            placeholder={t("companyInformationPage.note")}
            name="note"
            value={formData.note}
            onChange={handleChange}
          />
        </div>

        <div className="col-span-1 flex justify-end">
          <button
            type="button"
            onClick={handleAddSubExpense}
            className="rounded bg-primary-500 px-4 py-1 text-white hover:bg-primary-600"
          >
            <PlusIcon className="h-5 w-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
