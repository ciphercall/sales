import React from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import { AccountsLink } from "@/components/accounts/AccountsNavigation";
import "./PaymentReceiveForm.css";
import "./PaymentReceiveGlow.css";

export default function PaymentReceiveFormLayout({
  title,
  children,
  backTo = "/pr-infos",
}) {
  return (
    <div className="payment-receive-form-workspace payment-receive-glow">
      <div className="my-2 flex justify-end gap-4">
        <AccountsLink to={backTo}>
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="payment-receive-back"
          />
        </AccountsLink>
      </div>
      <Card title={title} titleClass="payment-receive-form-title">
        {children}
      </Card>
    </div>
  );
}

export function PaymentReceiveVoucherFields({
  voucherNo,
  recDate,
  setRecDate,
  companies,
  companyId,
  setCompanyId,
  isEdit = false,
}) {
  return (
    <>
      <Textinput
        id="payment-receive-voucher"
        label="Voucher No"
        placeholder="Voucher No"
        type="text"
        value={voucherNo}
        disabled
      />
      <Textinput
        id="payment-receive-date"
        label="Voucher Date"
        placeholder="Enter Date"
        type="date"
        value={recDate}
        onChange={(e) => setRecDate(e.target.value)}
        required={isEdit}
      />
      <Select
        id="payment-receive-company"
        label="Company"
        placeholder="Select Company Name"
        options={companies}
        value={companyId}
        onChange={(e) => setCompanyId(e.target.value)}
      />
    </>
  );
}
