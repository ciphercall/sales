import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import BankListFormModal from "@/components/encaps/banklists/BankListFormModal";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";

import { toast } from "react-toastify";

// New data table
import BankListTable from "./BankListTable";
import { TableCard } from "@/components/table";
import { BankStatusCell, BankActionCell } from "./BankListControls";
// For custom dark theme
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import { FiRotateCw } from "react-icons/fi";

// Services
import BankListService from "@/services/BankListService";
import CompanyService from "@/services/CompanyService";

// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

import BankListPdf from "./BankListPdf";
import { getErrorMessage } from "@/lib/errorEnvelope";

const BankListIndex = () => {
  // banklist list
  const [banklists, setBankLists] = useState([]);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  async function openPdfPreview() {
    setPdfLoading(true);
    try {
      const rows = await new BankListService().getAll(
        filterBankName,
        filterBankBranch,
        filterAccountType,
        filterAccountNo,
        filterStatus,
      );
      if (!Array.isArray(rows)) throw new Error("Invalid bank list response");
      setPdfPreview({
        rows,
        generatedAt: new Date().toLocaleDateString("en-GB"),
        filters: {
          "Bank Name": filterBankName,
          Branch: filterBankBranch,
          "Account Type": filterAccountType,
          "Account Number": filterAccountNo,
          Status: filterStatus,
        },
      });
    } catch (err) {
      toast.error("Could not load the bank list PDF. Please try again.");
    } finally {
      setPdfLoading(false);
    }
  }

  const [getLoading, setGetLoading] = useState(false);

  const dispatch = useDispatch();

  //  Call init theme like this

  // Supplementary form states
  const [companies, setCompanies] = useState([]);

  async function getAll(
    filterBankName,
    filterBankBranch,
    filterAccountType,
    filterAccountNo,
    filterStatus,
  ) {
    setGetLoading(true);
    try {
      const data = await new BankListService().getAll(
        filterBankName,
        filterBankBranch,
        filterAccountType,
        filterAccountNo,
        filterStatus,
      );
      setBankLists(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      setCompanies(coms);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();

    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      banklists?.map((bank) => ({
        ...bank,
        company:
          bank?.company?.nameEn ||
          bank?.company?.name ||
          bank?.companyName ||
          (typeof bank?.company === "string" ? bank.company : undefined),
        action: bank?.id,
        status: {
          id: bank?.id,
          status: bank?.status,
        },
      })),
    [banklists],
  );

  // Form state
  const [bankName, setBankName] = useState("");
  const [bankBranch, setBankBranch] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [routingNo, setRoutingNo] = useState("");
  const [isMobileBanking, setIsMobileBanking] = useState(false);
  const [isCash, setIsCash] = useState(false);
  const [contactNo, setContactNo] = useState("");
  const [bankAddress, setBankAddress] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [bankaAccountType, setBankaAccountType] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [shortName, setShortName] = useState("");
  const [crBy, setCrBy] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterBankName, setFilterBankName] = useState("");
  const [filterBankBranch, setFilterBankBranch] = useState("");
  const [filterAccountType, setFilterAccountType] = useState("");
  const [filterAccountNo, setFilterAccountNo] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("bankName", bankName);
      payload.append("bankBranch", bankBranch);
      payload.append("accountHolder", accountHolder);
      payload.append("accountNo", accountNo);
      payload.append("routingNo", routingNo);
      payload.append("isMobileBanking", isMobileBanking ? "Yes" : "No");
      payload.append("isCash", isCash ? "Yes" : "No");
      payload.append("contactNo", contactNo);
      payload.append("bankAddress", bankAddress);
      payload.append("openingBalance", openingBalance);
      payload.append("bankaAccountType", bankaAccountType);
      payload.append("companyId", companyId);
      payload.append("shortName", shortName);
      payload.append("crBy", crBy);
      payload.append("note", note);
      payload.append("status", status);

      if (!isMobileBanking) {
        payload.append("bankBranch", bankBranch);
        payload.append("routingNo", routingNo);
        payload.append("bankAddress", bankAddress);
        payload.append("shortName", shortName);
      }

      await new BankListService().create(payload);

      const msg = "Bank List added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setBankName("");
      setBankBranch("");
      setAccountHolder("");
      setAccountNo("");
      setRoutingNo("");
      setIsMobileBanking(false);
      setContactNo("");
      setBankAddress("");
      setOpeningBalance("");
      setBankaAccountType("");
      setCompanyId("");
      setShortName("");
      setCrBy("");
      setNote("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterBankName("");
    setFilterBankBranch("");
    setFilterAccountType("");
    setFilterAccountNo("");
    setFilterStatus("");
  };

  return (
    <div>
      <SearchFilterCard
        title="Search Bank List"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <Textinput
          label="Bank Name"
          type="text"
          placeholder={"Bank Name"}
          value={filterBankName}
          onChange={(e) => setFilterBankName(e.target.value)}
        />
        <Textinput
          label="Bank Branch"
          type="text"
          placeholder={"Bank Branch"}
          value={filterBankBranch}
          onChange={(e) => setFilterBankBranch(e.target.value)}
        />
        <Select
          label="Account Type"
          value={filterAccountType}
          onChange={(e) => setFilterAccountType(e.target.value)}
          options={[
            {
              label: "Cash",
              value: "Cash",
            },
            { label: "Savings Account", value: "Savings Account" },
            {
              label: "Current Account",
              value: "Current Account",
            },
            { label: "Loan Account", value: "Loan Account" },
          ]}
        />
        <Textinput
          label="Account Number"
          type="text"
          placeholder={"Account Number"}
          value={filterAccountNo}
          onChange={(e) => setFilterAccountNo(e.target.value)}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]}
        />

        <div className={filterToolbarClass}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() =>
                getAll(
                  filterBankName,
                  filterBankBranch,
                  filterAccountType,
                  filterAccountNo,
                  filterStatus,
                )
              }
            >
              <Icon icon="heroicons:magnifying-glass" className="text-base" />
              Search
            </Button>
            <Button
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={handleResetFilters}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Renderer permissions={[permissions.bankList.print]}>
              <Button
                text={pdfPreview ? "Close Print" : "Print Bank List"}
                icon={pdfPreview ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${pdfPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
                isLoading={pdfLoading}
                disabled={pdfLoading}
                onClick={() =>
                  pdfPreview ? setPdfPreview(null) : openPdfPreview()
                }
              />
            </Renderer>
            <Renderer permissions={[permissions.bankList.create]}>
              <BankListFormModal
                title="Add Bank List"
                actionLabel="Create"
                open={showCreateModal}
                setOpen={setShowCreateModal}
                onSubmit={handleCreate}
                loading={loading}
                success={success}
                error={error}
                companies={companies}
                companyId={companyId}
                isMobileBanking={isMobileBanking}
                isCash={isCash}
                bankName={bankName}
                accountHolder={accountHolder}
                bankaAccountType={bankaAccountType}
                openingBalance={openingBalance}
                accountNo={accountNo}
                contactNo={contactNo}
                shortName={shortName}
                bankBranch={bankBranch}
                bankAddress={bankAddress}
                routingNo={routingNo}
                note={note}
                setCompanyId={setCompanyId}
                setIsMobileBanking={setIsMobileBanking}
                setIsCash={setIsCash}
                setBankName={setBankName}
                setAccountHolder={setAccountHolder}
                setBankaAccountType={setBankaAccountType}
                setOpeningBalance={setOpeningBalance}
                setAccountNo={setAccountNo}
                setContactNo={setContactNo}
                setShortName={setShortName}
                setBankBranch={setBankBranch}
                setBankAddress={setBankAddress}
                setRoutingNo={setRoutingNo}
                setNote={setNote}
              />
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {pdfPreview ? (
        <Renderer permissions={[permissions.bankList.print]}>
          <BankListPdf
            data={pdfPreview.rows}
            generatedAt={pdfPreview.generatedAt}
            filters={pdfPreview.filters}
          />
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Bank List"
          compactHeaderActions
          onReload={() =>
            getAll(
              filterBankName,
              filterBankBranch,
              filterAccountType,
              filterAccountNo,
              filterStatus,
            )
          }
          headerActions={<ExportCSV data={banklists} />}
        >
          <BankListTable
            data={data}
            onReload={() =>
              getAll(
                filterBankName,
                filterBankBranch,
                filterAccountType,
                filterAccountNo,
                filterStatus,
              )
            }
            statusCell={BankStatusCell}
            actionCell={BankActionCell}
          />
        </TableCard>
      )}
    </div>
  );
};
export default BankListIndex;
