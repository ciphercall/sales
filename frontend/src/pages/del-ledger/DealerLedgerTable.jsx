import BankLedgerTable from "../bank-ledger/BankLedgerTable";
import DealerLedgerView from "./DealerLedgerView";
import { ledgerColumns } from "./ledgerHelpers";
export default function DealerLedgerTable({ ledger }) {
  return (
    <BankLedgerTable
      ledger={ledger}
      schema={ledgerColumns}
      viewCell={DealerLedgerView}
      bfColumnKey="company"
    />
  );
}
