import BankLedgerTable from "../bank-ledger/BankLedgerTable";
import CompanyLedgerView from "./CompanyLedgerView";
import { ledgerColumns } from "./ledgerHelpers";
export default function CompanyLedgerTable({ ledger }) {
  return (
    <BankLedgerTable
      ledger={ledger}
      schema={ledgerColumns}
      viewCell={CompanyLedgerView}
      bfColumnKey="company"
    />
  );
}
