import { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";

const columns = [
  "ID",
  "Code",
  "Company",
  "AccLedgerName",
  "Class",
  "Group",
  "SubGroup",
  "Nature",
  "Opening Balance",
  "Current Balance",
  "C Current Balance",
  "O Current Balance",
  "Is Active",
  "Is Posting Allowed",
  "Description",
];

const PrintAccountLedgerName = () => {
  // account ledger name list
  const [aledgernames, setAccountLedgerNames] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterCode,
        filterClassId,
        filterGroupId,
        filterSubGroupId,
        filterLedgerName;
      // if sp exists then take the values conditionally
      if (sp) {
        filterCode = sp.get("filterCode");
        filterClassId = sp.get("filterClassId");
        filterGroupId = sp.get("filterGroupId");
        filterSubGroupId = sp.get("filterSubGroupId");
        filterLedgerName = sp.get("filterLedgerName");
      }
      const data = await new AccountLedgerNameService().getAll(
        filterCode,
        filterClassId,
        filterGroupId,
        filterSubGroupId,
        filterLedgerName,
      );
      setAccountLedgerNames(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  const balanceTotals = useMemo(() => {
    const toNumber = (value) => {
      const number = Number(String(value ?? 0).replace(/,/g, ""));

      return Number.isFinite(number) ? number : 0;
    };

    return aledgernames.reduce(
      (total, row) => {
        total.openingBalance += toNumber(row?.opening_balance);
        total.currentBalance += toNumber(row?.current_balance);
        total.chicksCurrentBalance += toNumber(row?.chicksCurrentBalance);
        total.othersCurrentBalance += toNumber(row?.othersPCurrentBalance);

        return total;
      },
      {
        openingBalance: 0,
        currentBalance: 0,
        chicksCurrentBalance: 0,
        othersCurrentBalance: 0,
      },
    );
  }, [aledgernames]);

  const formatBalance = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/acc-ledger-names">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* Balance summary */}
      <div className="my-2 flex flex-wrap items-center justify-center gap-1 print:flex-nowrap print:gap-1">
        <div className="inline-flex w-fit break-inside-avoid items-center gap-2 rounded border border-amber-400 bg-amber-50 px-2 py-1 text-amber-900">
          <span className="whitespace-nowrap text-[7px] font-semibold uppercase leading-none">
            Total Opening Balance
          </span>

          <span className="whitespace-nowrap text-[9px] font-bold tabular-nums leading-none">
            {formatBalance(balanceTotals.openingBalance)}
          </span>
        </div>

        <div className="inline-flex w-fit break-inside-avoid items-center gap-2 rounded border border-sky-400 bg-sky-50 px-2 py-1 text-sky-900">
          <span className="whitespace-nowrap text-[7px] font-semibold uppercase leading-none">
            Total Current Balance
          </span>

          <span className="whitespace-nowrap text-[9px] font-bold tabular-nums leading-none">
            {formatBalance(balanceTotals.currentBalance)}
          </span>
        </div>

        <div className="inline-flex w-fit break-inside-avoid items-center gap-2 rounded border border-emerald-400 bg-emerald-50 px-2 py-1 text-emerald-900">
          <span className="whitespace-nowrap text-[7px] font-semibold uppercase leading-none">
            Total Chicks Balance
          </span>

          <span className="whitespace-nowrap text-[9px] font-bold tabular-nums leading-none">
            {formatBalance(balanceTotals.chicksCurrentBalance)}
          </span>
        </div>

        <div className="inline-flex w-fit break-inside-avoid items-center gap-2 rounded border border-violet-400 bg-violet-50 px-2 py-1 text-violet-900">
          <span className="whitespace-nowrap text-[7px] font-semibold uppercase leading-none">
            Total Others Balance
          </span>

          <span className="whitespace-nowrap text-[9px] font-bold tabular-nums leading-none">
            {formatBalance(balanceTotals.othersCurrentBalance)}
          </span>
        </div>
      </div>

      <h5 className="print-black text-center">ChartOfHead Ledger</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {aledgernames.map((aln, i) => (
            <tr key={i}>
              <Td>{aln.id}</Td>
              <Td>{aln.code}</Td>
              <Td>{aln.company?.nameEn}</Td>
              <Td>{aln.name}</Td>
              <Td>{aln.accountClass?.name}</Td>
              <Td>{aln.accountGroup?.name}</Td>
              <Td>{aln.accountSubGroup?.name}</Td>
              <Td>{aln.nature}</Td>
              <Td>{aln.opening_balance}</Td>
              <Td>{aln.current_balance}</Td>
              <Td>{aln.chicksCurrentBalance}</Td>
              <Td>{aln.othersPCurrentBalance}</Td>
              <Td>{aln?.is_active ? "Active" : "Not Active"}</Td>
              <Td>{aln?.is_posting_allowed ? "Allowed" : "Not Allowed"}</Td>
              <Td>{aln.description}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintAccountLedgerName;
