import React from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import { transferFormActionClass } from "./bankTransferFormStyles";

export default function BankTransferFields({
  btrId,
  transactionDate,
  setTransactionDate,
  banklists,
  bankIdFrom,
  setBankIdFrom,
  fromBankBalance,
  bankToOptions,
  bankIdTo,
  setBankIdTo,
  toBankBalance,
  trPurpose,
  setTrPurpose,
  modeOfTransfer,
  setModeOfTransfer,
  transferType,
  setTransferType,
  note,
  setNote,
  chequeNo,
  setChequeNo,
  chequeDate,
  setChequeDate,
  transactionId,
  setTransactionId,
  amount,
  setAmount,
  onAdd,
  isEdit = false,
}) {
  return (
    <div className="bank-transfer-fields flex flex-col rounded-xl border border-slate-200 p-5 dark:border-slate-700">
      <div className="flex w-full items-start gap-6">
        <div>
          <label className="form-label mb-0">Bank Transfer ID</label>
          <input
            type="text"
            value={btrId}
            disabled={true}
            placeholder="Bank Transfer ID"
            className="w-32 rounded-md border border-gray-300 bg-gray-800 p-2 text-white disabled:cursor-not-allowed disabled:bg-gray-700 disabled:opacity-50"
          />
        </div>
        <div>
          <label className="form-label mb-0">Transfer Date</label>
          <Textinput
            placeholder="Transfer Date"
            required={isEdit}
            type="date"
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
          />
        </div>
        <div className="flex-1">
          <label className="form-label mb-0">From Bank</label>
          <Select
            placeholder="Select From Bank"
            options={banklists}
            value={bankIdFrom || ""}
            onChange={(e) => {
              console.log("Selected Bank:", e.target.value);
              setBankIdFrom(e.target.value);
            }}
          />
        </div>

        <div className="max-w-20">
          <label className="form-label mb-0">Balance</label>
          <Textinput
            disabled={true}
            placeholder="Bank Balance"
            type="text"
            value={fromBankBalance}
          />
        </div>
      </div>
      <div className="flex items-start gap-6">
        <div className="flex-1">
          <label className="form-label mb-0">To Bank</label>

          <Select
            placeholder="Select To Bank"
            options={bankToOptions} // Ensure this is an array of { label, value }
            value={bankIdTo || ""} // Use bankIdTo directly or default to an empty string
            onChange={(e) => {
              console.log("Selected Bank:", e.target.value);
              setBankIdTo(e.target.value); // Update the state with the selected value
            }}
          />
        </div>
        <div className="max-w-20">
          <label className="form-label mb-0">Balance</label>
          <Textinput
            disabled={true}
            placeholder="Bank Balance"
            type="text"
            value={toBankBalance}
          />
        </div>
        <div className="flex-1">
          <label className="form-label mb-0">Transfer Purpose</label>
          <Select
            placeholder="Transfer Purpose"
            options={[
              { label: "Salary", value: "Salary" },
              { label: "Personal", value: "Personal" },
            ]}
            value={trPurpose}
            onChange={(e) => setTrPurpose(e.target.value)}
          />
        </div>
      </div>
      <div className="flex w-full items-start gap-2">
        <div className="flex-1">
          <label className="form-label mb-0">Transfer Mode</label>
          <Select
            placeholder="Select Transfer Mode"
            options={[
              { label: "Cash", value: "Cash" },
              { label: "Online Banking", value: "Online Banking" },
              { label: "Online Transfer", value: "Online Transfer" },
              { label: "Mobile Banking", value: "Mobile Banking" },
              { label: "Pay Order", value: "Pay Order" },
              { label: "Check", value: "Check" },
              { label: "DD", value: "DD" },
              { label: "TT", value: "TT" },
            ]}
            value={modeOfTransfer}
            onChange={(e) => {
              setModeOfTransfer(e.target.value);
            }}
          />
        </div>

        <div className="flex-1">
          <label className="form-label mb-0">Transfer Type</label>
          <Select
            placeholder="Select Transfer Type"
            options={[
              {
                label: "Salary Transfer",
                value: "Salary Transfer",
              },
              { label: "Fee Payment", value: "Fee Payment" },
              {
                label: "Interbank Transfer",
                value: "Interbank Transfer",
              },
            ]}
            value={transferType}
            onChange={(e) => setTransferType(e.target.value)}
          />
        </div>
        <div className="flex-1">
          <label className="form-label mb-0">Note</label>
          <Textarea
            placeholder="Enter any note"
            row={2}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className=""
          />
        </div>
      </div>

      <div className="flex w-full items-center gap-4">
        <div className="grid flex-1 grid-cols-2 items-start justify-center gap-6 rounded-lg border border-slate-200 p-3 dark:border-slate-700 lg:grid-cols-4">
          {(isEdit || modeOfTransfer !== "Cash") && (
            <>
              {isEdit ? (
                <>
                  <Textinput
                    label="Transaction ID"
                    placeholder="Enter transaction ID"
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                  />
                  <Textinput
                    label="Check No"
                    placeholder="Enter check number"
                    type="text"
                    value={chequeNo}
                    onChange={(e) => setChequeNo(e.target.value)}
                  />
                  <Textinput
                    label="Check Date"
                    type="date"
                    value={chequeDate}
                    onChange={(e) => setChequeDate(e.target.value)}
                  />
                </>
              ) : modeOfTransfer === "Check" ? (
                <>
                  <Textinput
                    label="Check No"
                    placeholder="Enter check number"
                    type="text"
                    value={chequeNo}
                    onChange={(e) => setChequeNo(e.target.value)}
                  />
                  <Textinput
                    label="Check Date"
                    placeholder="Select check date"
                    type="date"
                    value={chequeDate}
                    onChange={(e) => setChequeDate(e.target.value)}
                  />
                </>
              ) : (
                /* Transaction-specific input */
                <Textinput
                  label="Transaction ID"
                  placeholder="Enter transaction ID"
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                />
              )}
            </>
          )}
          <Textinput
            label="Amount"
            placeholder="Enter amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        {!isEdit && (
          <button
            type="button"
            onClick={onAdd}
            className={`rounded-lg px-6 py-2 text-sm ${transferFormActionClass}`}
          >
            ADD
          </button>
        )}
      </div>
    </div>
  );
}
