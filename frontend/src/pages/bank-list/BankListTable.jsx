import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import {
  bankListColumns,
  bankSortFields,
  bankBalance,
  bankMoney,
  bankStatus,
} from "./bankListColumns";
export default function BankListTable(props) {
  return (
    <GroupedRecordsTable
      {...props}
      schema={bankListColumns}
      sortFields={bankSortFields}
      totalValue={bankBalance}
      formatMoney={bankMoney}
      readStatus={bankStatus}
      sortId="bank-list-sort"
      emptyMessage="No bank accounts found."
    />
  );
}
