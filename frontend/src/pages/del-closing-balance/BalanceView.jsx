import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import permissions from "@/constant/permissions";
import BalanceViewContent from "./BalanceViewContent";
export default function BalanceView({ row }) {
  const [open, setOpen] = useState(false),
    [target, setTarget] = useState(null);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.delClosingBalance.read,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          onClose={() => setOpen(false)}
          title="Dealer Closing Balance Details"
          headerActions={<div ref={setTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <BalanceViewContent details={row} printTarget={target} />
        </Modal>
      )}
    </>
  );
}
