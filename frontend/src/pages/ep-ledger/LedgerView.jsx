import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import WaveLoader from "@/components/ui/WaveLoader";
import permissions from "@/constant/permissions";
import EpLedgerService from "@/services/EpLedgerService";
import LedgerViewContent from "./LedgerViewContent";
export default function LedgerView({ row }) {
  const [open, setOpen] = useState(false),
    [details, setDetails] = useState(null),
    [error, setError] = useState(""),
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
            permission: permissions.epLedger.read,
          },
        ]}
        onAction={async () => {
          setOpen(true);
          setDetails(null);
          setError("");
          try {
            const result = await new EpLedgerService().getOne(row.id);
            if (!result) throw new Error();
            setDetails({ ...row, ...result });
          } catch {
            setError("Could not load ledger details.");
          }
        }}
      />
      {open && (
        <Modal
          activeModal
          centered
          onClose={() => setOpen(false)}
          title="Egg Production Ledger Details"
          headerActions={<div ref={setTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <LedgerViewContent details={details} printTarget={target} />
          ) : (
            <WaveLoader label="Loading ledger details" />
          )}
        </Modal>
      )}
    </>
  );
}
