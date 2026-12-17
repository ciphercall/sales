import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import { toast } from "react-toastify";
import ReactSelect from "react-select";
import EffectModal from "@/components/ui/EffectModal";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";

// Services
import AccountGroupService from "@/services/AccountGroupService";
import AccountSubGroupService from "@/services/AccountSubGroupService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";

// specific components
import UpdateAccountLedgerNameModal from "@/components/encaps/acc-ledger/UpdateAccountLedgerNameModal";
import DeleteAccountLedgerNameDialog from "@/components/encaps/acc-ledger/DeleteAccountLedgerNameDialog";
import AccountLedgerNameDetails from "@/components/encaps/acc-ledger/AccountLedgerNameDetails";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import AccountClassService from "@/services/AccountClassService";
import CompanyService from "@/services/CompanyService";
import { Link } from "react-router-dom";
import QSURL from "@/services/QSURL";
import Select2 from "react-select";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { FiRotateCw } from "react-icons/fi";

import SpinnerSquare from "@/components/common/SpinnerSquare.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";

const AccountLedgerNameIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Code",
      selector: (row) => row?.code,
      sortable: true,
      wrap: true,
    },
    {
      name: "Company",
      selector: (row) => row?.company,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "AccLedgerName",
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
    },
    {
      name: "Class",
      selector: (row) => row?.accountClass,
      sortable: true,
      wrap: true,
      width: "12rem",
    },
    {
      name: "Group",
      selector: (row) => row?.accountGroup,
      sortable: true,
      wrap: true,
      width: "12rem",
    },
    {
      name: "SubGroup",
      selector: (row) => row?.accountSubGroup,
      sortable: true,
      wrap: true,
      width: "12rem",
    },
    {
      name: "Nature",
      selector: (row) => row?.nature,
      sortable: true,
      wrap: true,
      width: "12rem",
    },
    {
      name: "Opening Balance",
      selector: (row) => row?.opening_balance,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Current Balance",
      selector: (row) => row?.current_balance,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "C Current Balance",
      selector: (row) => row?.chicksCurrentBalance,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "O Current Balance",
      selector: (row) => row?.othersPCurrentBalance,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Is Active",
      selector: (row) => row?.is_active,
      sortable: true,
      wrap: true,
      width: "9.5rem",
      cell: (row) => <span>{row?.is_active ? "Active" : "Not Active"}</span>,
    },
    {
      name: "Is Posting Allowed",
      selector: (row) => row?.is_posting_allowed,
      sortable: true,
      wrap: true,
      width: "9.5rem",
      cell: (row) => (
        <span>{row?.is_posting_allowed ? "Allowed" : "Not Allowed"}</span>
      ),
    },
    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
    },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new AccountLedgerNameService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.accLedgerName.read]}>
              <EffectModal
                title="Account Ledger Name Details"
                label="Details"
                className="max-w-4xl"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <AccountLedgerNameDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.accLedgerName.update]}>
              <UpdateAccountLedgerNameModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.accLedgerName.delete]}>
              <DeleteAccountLedgerNameDialog
                id={id}
                onSuccess={getAll}
                name={""}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // account ledger name list
  const [aledgernames, setAccountLedgerNames] = useState([]);
  const [ledgerOptions, setLedgerOptions] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [reloading, setReloading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [agroups, setAccountGroups] = useState([]);
  const [asubgroups, setAccountSubGroups] = useState([]);
  const [aclass, setAccountClass] = useState([]);
  const [aclas, setAccClass] = useState([]);

  const [filteredGroups, setFilteredGroups] = useState([]);
  const [filteredSubGroups, setFilteredSubGroups] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");

  async function getAll(
    filterCode,
    filterClassId,
    filterGroupId,
    filterSubGroupId,
    filterLedgerName,
  ) {
    setGetLoading(true);
    setReloading(true);
    try {
      const data = await new AccountLedgerNameService().getAll(
        filterCode,
        filterClassId,
        filterGroupId,
        filterSubGroupId,
        filterLedgerName,
      );
      console.log("acc leadger name", data);

      setAccountLedgerNames(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
    setReloading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const classData =
        await new AccountClassService().getGroupsAndSubGroupsBy();
      const comData = await new CompanyService().getAll();
      const clsData = await new AccountClassService().getAll();
      const groupData = await new AccountGroupService().getAll();
      const subGroupData = await new AccountSubGroupService().getAll();
      const alnData = await new AccountLedgerNameService().getAll();

      console.log("class Data", classData);
      const cls = classData?.map((acl) => ({
        label: acl?.name,
        value: acl?.id,
      }));
      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));
      console.log("Account Class Options:", cls);

      const clss = clsData?.map((acl) => ({
        label: acl?.name,
        value: acl?.id,
      }));

      const grus = groupData?.map((ssg) => ({
        label: ssg?.name,
        value: ssg?.id,
      }));

      const subgrus = subGroupData?.map((asg) => ({
        label: asg?.name,
        value: asg?.id,
      }));

      const alns = alnData?.map((aln) => ({
        label: aln?.name,
        value: aln?.id,
      }));

      setAccountClass(cls);
      setCompanies(coms);
      setAccClass(clss);
      setAccountGroups(grus);
      setAccountSubGroups(subgrus);
      setLedgerOptions(alns);
    } catch (err) {
      console.log(err);
    }
  }

  const handleClassChange = async (classId) => {
    console.log("Selected Class ID (Before State Update):", classId);
    setSelectedClassId(classId);
    setClassId(classId);
    console.log("Selected Class ID (State):", selectedClassId);
    setGroupId("");
    setSubGroupId("");

    try {
      const classData = await new AccountClassService().getGroupsAndSubGroupsBy(
        classId,
      );
      console.log("Class Data:", classData);

      const groups = classData?.[0]?.groups?.map((group) => ({
        label: group?.groupName,
        value: group?.groupId,
        subGroups: group?.subGroups || [],
      }));
      setFilteredGroups(groups || []);

      // Fetch the auto-generated code
      const { code } = await new AccountLedgerNameService().getAutoCode(
        classId,
      );

      setCode(code); // Update the code field
      console.log("Fetched Code for Class ID:", classId, "Code:", code);
    } catch (err) {
      console.error("Error fetching class data:", err);
    }
  };

  const handleGroupChange = (groupId) => {
    console.log("Group ID:", groupId);
    filteredGroups.forEach((group, idx) => {
      console.log(`Group ${idx}:`, group);
    });

    setGroupId(groupId);

    const selectedGroup = filteredGroups.find(
      (grp) => String(grp.value) === String(groupId),
    );

    if (selectedGroup) {
      console.log("Selected Group:", selectedGroup);

      if (selectedGroup.subGroups && selectedGroup.subGroups.length > 0) {
        const subGroups = selectedGroup.subGroups.map((subGroup) => ({
          label: subGroup?.subGroupName,
          value: subGroup?.subGroupId,
        }));
        setFilteredSubGroups(subGroups);
        console.log("Filtered SubGroups:", subGroups);
      } else {
        console.log("No subGroups found.");
        setFilteredSubGroups([]);
      }
    } else {
      console.log("Group not found");
      setFilteredSubGroups([]);
    }
  };

  console.log("Filtered Groups: ", filteredGroups);
  console.log("Filtered SubGroups: ", filteredSubGroups);

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      aledgernames?.map((ledgn) => ({
        ...ledgn,
        company: ledgn?.company?.nameEn,
        accountClass: ledgn?.accountClass?.name,
        accountGroup: ledgn?.accountGroup?.name,
        accountSubGroup: ledgn?.accountSubGroup?.name,
        action: ledgn?.id,
      })),
    [aledgernames],
  );

  //
  const balanceTotals = useMemo(() => {
    const toNumber = (value) => {
      const number = Number(String(value ?? 0).replace(/,/g, ""));

      return Number.isFinite(number) ? number : 0;
    };

    return (aledgernames || []).reduce(
      (total, row) => {
        total.openingBalance += toNumber(row?.opening_balance);
        total.currentBalance += toNumber(row?.current_balance);
        total.chicksBalance += toNumber(row?.chicksCurrentBalance);
        total.othersBalance += toNumber(row?.othersPCurrentBalance);

        return total;
      },
      {
        openingBalance: 0,
        currentBalance: 0,
        chicksBalance: 0,
        othersBalance: 0,
      },
    );
  }, [aledgernames]);

  const formatBalance = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const balanceCards = [
    {
      label: "Total Opening Balance",
      value: balanceTotals.openingBalance,
      className:
        "border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    },
    {
      label: "Total Current Balance",
      value: balanceTotals.currentBalance,
      className:
        "border-sky-400/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    },
    {
      label: "Total Chicks Balance",
      value: balanceTotals.chicksBalance,
      className:
        "border-emerald-400/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Total Others Balance",
      value: balanceTotals.othersBalance,
      className:
        "border-violet-400/40 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    },
  ];
  //

  // Form state
  const [company_id, setCompanyId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [groupId, setGroupId] = useState("");
  const [subGroupId, setSubGroupId] = useState("");
  const [classId, setClassId] = useState("");
  const [nature, setNature] = useState("");
  const [opening_balance, setOpeningBalance] = useState("");
  const [current_balance, setCurrentBalance] = useState("");
  const [chicksCurrentBalance, setChicksCurrentBalance] = useState("");
  const [othersPCurrentBalance, setOthersPCurrentBalance] = useState("");
  const [is_active, setIsActive] = useState(true);
  const [is_posting_allowed, setIsPostingAllowed] = useState(true);
  const [description, setDescription] = useState("");

  // Filtering state
  const [filterCode, setFilterCode] = useState("");
  const [filterClassId, setFilterClassId] = useState(null);
  const [filterGroupId, setFilterGroupId] = useState(null);
  const [filterSubGroupId, setFilterSubGroupId] = useState(null);
  const [filterLedgerName, setFilterLedgerName] = useState("");

  // Search cascading dropdown options
  const [filterGroups, setFilterGroups] = useState([]);
  const [filterSubGroups, setFilterSubGroups] = useState([]);
  const [filterHierarchyLoading, setFilterHierarchyLoading] = useState(false);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const handleFilterClassChange = async (selectedOption) => {
    setFilterClassId(selectedOption || null);

    // Parent change হলে child selection reset
    setFilterGroupId(null);
    setFilterSubGroupId(null);
    setFilterGroups([]);
    setFilterSubGroups([]);

    if (!selectedOption?.value) {
      return;
    }

    try {
      setFilterHierarchyLoading(true);

      const classData = await new AccountClassService().getGroupsAndSubGroupsBy(
        selectedOption.value,
      );

      const groups = (classData?.[0]?.groups || []).map((group) => ({
        label: group?.groupName,
        value: group?.groupId,
        subGroups: group?.subGroups || [],
      }));

      setFilterGroups(groups);
    } catch (error) {
      console.error("Failed to load class groups:", error);
      setFilterGroups([]);
      setFilterSubGroups([]);
      toast.error("Group list load করা যায়নি।");
    } finally {
      setFilterHierarchyLoading(false);
    }
  };
  const handleFilterGroupChange = (selectedOption) => {
    setFilterGroupId(selectedOption || null);
    setFilterSubGroupId(null);
    setFilterSubGroups([]);

    if (!selectedOption?.value) {
      return;
    }

    const selectedGroup = filterGroups.find(
      (group) => String(group.value) === String(selectedOption.value),
    );

    const subGroups = (selectedGroup?.subGroups || []).map((subGroup) => ({
      label: subGroup?.subGroupName,
      value: subGroup?.subGroupId,
    }));

    setFilterSubGroups(subGroups);
  };

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("company_id", company_id);
      payload.append("name", name);
      payload.append("code", code);
      payload.append("groupId", groupId);
      payload.append("subGroupId", subGroupId);
      payload.append("classId", classId || "");
      payload.append("nature", nature);
      payload.append("opening_balance", opening_balance);
      payload.append("current_balance", current_balance);
      payload.append("chicksCurrentBalance", chicksCurrentBalance);
      payload.append("othersPCurrentBalance", othersPCurrentBalance);
      payload.append("is_active", is_active ? "Yes" : "No");
      payload.append("is_posting_allowed", is_posting_allowed ? "Yes" : "No");
      payload.append("description", description);
      console.log("Class ID in Payload:", classId);
      const data = await new AccountLedgerNameService().create(payload);

      const msg = "Account LedgerName added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setCompanyId("");
      setName("");
      setCode("");
      setGroupId("");
      setSubGroupId("");
      setClassId("");
      setNature("");
      setOpeningBalance("");
      setCurrentBalance("");
      setChicksCurrentBalance("");
      setOthersPCurrentBalance("");
      setIsActive(true);
      setIsPostingAllowed(true);
      setDescription("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  const handleResetFilters = () => {
    // Clear all filter states
    setFilterCode("");
    setFilterClassId(null);
    setFilterGroupId(null);
    setFilterSubGroupId(null);
    setFilterLedgerName("");

    setFilterGroups([]);
    setFilterSubGroups([]);

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  const handleReload = async () => {
    await getAll(
      filterCode,
      filterClassId?.value,
      filterGroupId?.value,
      filterSubGroupId?.value,
      filterLedgerName,
    );
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Account Ledger Name"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Code"
          type="text"
          placeholder={"Code"}
          value={filterCode}
          onChange={(e) => setFilterCode(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Class</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={aclas}
            value={filterClassId}
            onChange={handleFilterClassChange}
            isClearable
            isSearchable
            isDisabled={filterHierarchyLoading || getLoading}
            placeholder="Select Class"
          />
        </div>
        <div className="z-10">
          <label className="form-label">Group</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filterGroups}
            value={filterGroupId}
            onChange={handleFilterGroupChange}
            isClearable
            isSearchable
            isLoading={filterHierarchyLoading}
            isDisabled={!filterClassId || filterHierarchyLoading || getLoading}
            placeholder={filterClassId ? "Select Group" : "Select Class First"}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Sub Group</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filterSubGroups}
            value={filterSubGroupId}
            onChange={(selectedOption) =>
              setFilterSubGroupId(selectedOption || null)
            }
            isClearable
            isSearchable
            isDisabled={!filterGroupId || filterHierarchyLoading || getLoading}
            placeholder={
              filterGroupId ? "Select Sub Group" : "Select Group First"
            }
          />
        </div>
        {/* <Textinput
          label="Account Ledger Name"
          type="text"
          placeholder="Search by any part of ledger name"
          value={filterLedgerName}
          onChange={(e) => setFilterLedgerName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();

              getAll(
                filterCode,
                filterClassId?.value,
                filterGroupId?.value,
                filterSubGroupId?.value,
                filterLedgerName,
              );
            }
          }}
        /> */}

        <div className="">
          <label className="form-label">Account Ledger Name</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={ledgerOptions}
            value={
              ledgerOptions.find((item) => item.value === filterLedgerName) ||
              null
            }
            onChange={(option) => setFilterLedgerName(option?.value || "")}
            placeholder="Select Name"
            isClearable
          />
        </div>

        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterCode,
                filterClassId?.value,
                filterGroupId?.value,
                filterSubGroupId?.value,
                filterLedgerName,
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.accLedgerName.print]}>
          <Link
            to={new QSURL("/_print/acc-ledger-print")
              .append("filterCode", filterCode)
              .append("filterClassId", filterClassId?.value)
              .append("filterGroupId", filterGroupId?.value)
              .append("filterSubGroupId", filterSubGroupId?.value)
              .append("filterLedgerName", filterLedgerName)
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.accLedgerName.create]}>
          <Modal
            labelClass={createFilterButtonClass}
            title="Add AccountLedgerName"
            label="Add Account LedgerName"
            className="max-w-5xl"
            // className='w-full'
            // style={{ maxWidth: '80%', width: '80%' }}
            themeClass="bg-primary-500"
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className="text-base text-slate-600 dark:text-slate-300"
              onSubmit={handleCreate}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Textinput
                  label="Code"
                  type="text"
                  value={code}
                  placeholder="Code"
                  onChange={(e) => setCode(e.target.value)}
                  disabled
                />

                <Select
                  className="whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  label="Company"
                  placeholder="Company"
                  options={companies}
                  value={company_id}
                  onChange={(e) => setCompanyId(e.target.value)}
                  required
                />

                <div className="">
                  <label className="form-label">Class</label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={aclass}
                    value={aclass.find((option) => option.value === classId)}
                    onChange={(selectedOption) =>
                      handleClassChange(selectedOption?.value)
                    }
                    placeholder="Select Class"
                  />
                </div>

                <Select
                  label="Group"
                  placeholder="Select Group"
                  value={groupId}
                  onChange={(e) => {
                    const selectedGroupId = e.target.value;
                    handleGroupChange(selectedGroupId);
                    setSubGroupId("");
                  }}
                  disabled={!filteredGroups.length}
                  options={filteredGroups.map((grp) => ({
                    value: grp.value,
                    label: grp.label,
                  }))}
                />

                <Select
                  label="SubGroup"
                  placeholder="Select SubGroup"
                  value={subGroupId}
                  onChange={(e) => setSubGroupId(e.target.value)}
                  disabled={!filteredSubGroups.length}
                  options={filteredSubGroups.map((sub) => ({
                    value: sub.value,
                    label: sub.label,
                  }))}
                />

                <Textinput
                  label="LedgerName"
                  placeholder="Enter AccLedgerName Name here"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Textinput
                  label="Opening Balance"
                  placeholder="Enter Opening Balance"
                  type="text"
                  value={opening_balance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                />
                <Textinput
                  label="Current Balance"
                  placeholder="Enter Current Balance"
                  type="text"
                  value={current_balance}
                  onChange={(e) => setCurrentBalance(e.target.value)}
                />
                <Textinput
                  label="Chicks Current Balance"
                  placeholder="Enter Chicks Current Balance"
                  type="text"
                  value={chicksCurrentBalance}
                  onChange={(e) => setChicksCurrentBalance(e.target.value)}
                />
                <Textinput
                  label="Others Current Balance"
                  placeholder="Enter Others Current Balance"
                  type="text"
                  value={othersPCurrentBalance}
                  onChange={(e) => setOthersPCurrentBalance(e.target.value)}
                />
                <Checkbox
                  label="Is Active"
                  type="checkbox"
                  value={is_active}
                  onChange={() => setIsActive(!is_active)}
                  activeClass="outline-1 outline-primary-500 bg-primary-500"
                />
                <Checkbox
                  label="Is Posting Allowed"
                  type="checkbox"
                  value={is_posting_allowed}
                  onChange={() => setIsPostingAllowed(!is_posting_allowed)}
                  activeClass="outline-1 outline-primary-500 bg-primary-500"
                />
                <Select
                  label={"Nature"}
                  value={nature}
                  onChange={(e) => setNature(e.target.value)}
                  options={[
                    { label: "Debit", value: "Debit" },
                    { label: "Credit", value: "Credit" },
                  ]}
                  className="my-4"
                />
                <Textarea
                  label="Description"
                  placeholder="Description Details here"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              {success ? (
                <Alert label={success} className="alert-success my-2" />
              ) : null}
              {error ? (
                <Alert label={error} className="alert-danger my-2" />
              ) : null}
              <div className="flex justify-end">
                <Button
                  className="btn-primary my-2"
                  type="submit"
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </form>
          </Modal>
        </Renderer>
      </div>
      {/* {getLoading ? (
        <Loading />
      ) : ( */}
      <div className="flex justify-between">
        <h5 className="mb-4 text-2xl font-semibold"></h5>
        {reloading && <SpinnerSquare />}
        <ReloadButton reloading={reloading} onClick={handleReload} />
      </div>
      <Card>
        {/* <ExportCSV data={aledgernames} /> */}
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Export button left side */}
          <div className="shrink-0">
            <ExportCSV data={aledgernames} />
          </div>

          {/* Balance totals right side */}
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:w-auto xl:grid-cols-4">
            {balanceCards.map((item) => (
              <div
                key={item.label}
                className={`min-w-[180px] rounded-lg border px-4 py-2.5 shadow-sm ${item.className}`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                  {item.label}
                </div>

                <div className="mt-1 text-right text-base font-bold tabular-nums">
                  {formatBalance(item.value)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <DataTable
          // Must use the name solarzied
          theme={darkMode ? "solarized" : "default"}
          title="Manage Account LedgerName"
          columns={columns}
          // These two lines for fixed header and scroll size

          fixedHeader
          fixedHeaderScrollHeight="800px"
          data={data}
          paginationRowsPerPageOptions={[50, 100, 150, 200]}
          paginationPerPage={50} // Setting the initial page size to 10
          customStyles={customStyles}
          pagination
        />
      </Card>
      {/* )} */}
    </div>
  );
};
export default AccountLedgerNameIndex;
