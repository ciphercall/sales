import React, { useState, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import CompanyService from "@/services/CompanyService.js";
import SectorService from "@/services/SectorService.js";
import JournalEntryService from "@/services/JournalEntryService.js";
import { toast } from "react-toastify";
import AccountSubGroupService from "@/services/AccountSubGroupService.js";
import AccountLedgerNameService from "@/services/AccountLedgerNameService.js";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import Select from "react-select";

const JournalEntryForm = () => {
  // State for journal entries and form input
  const [entries, setEntries] = useState([]);
  // const [voucherNo, setVoucher] = useState('');
  const navigate = useNavigate();

  const [inputData, setInputData] = useState({
    voucherNo: "",
    voucherDate: "",
    companyId: "",
    note: "",
    debitSubGroupId: "",
    debitHeadId: "",
    debit: "",
    creditSubGroupId: "",
    creditHeadId: "",
    credit: "",
    checkNo: "",
    checkDate: "",
    trxId: "",
    ref: "",
    sectorId: "",
  });

  console.log("input data", inputData);
  console.log("entries data", entries);

  const [totalAmount, setTotalAmount] = useState(0);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [subGroups, setSubGroups] = useState([]);
  const [ledgers, setLedgers] = useState([]);
  const [debitLedgersOptions, setDebitLedgersOptions] = useState([]);
  const [creditLedgersOptions, setCreditLedgersOptions] = useState([]);

  const [sectorOptions, setSectorOptions] = useState([]);

  console.log("subgroups", subGroups);

  useEffect(() => {
    const fetchSubgroups = async () => {
      const data = await new AccountSubGroupService().getAll();
      setSubGroups(data);
    };

    const fetchLedgers = async () => {
      const data = await new AccountLedgerNameService().getAll();
      setLedgers(data);
    };

    fetchSubgroups();
    fetchLedgers();
  }, []);

  useEffect(() => {
    if (inputData.debitHeadId) {
      const filtered = ledgers.filter(
        (ledger) => ledger.accountSubGroup.id == inputData.debitHeadId,
      );
      setDebitLedgersOptions(filtered);
    }
  }, [inputData.debitHeadId]);

  useEffect(() => {
    if (inputData.creditHeadId) {
      const filtered = ledgers.filter(
        (ledger) => ledger.accountSubGroup.id == inputData.creditHeadId,
      );
      if (inputData.debitHeadId == inputData.creditHeadId) {
        console.log("hola", filtered);

        const filteredMore = filtered.filter(
          (item) => item.id != inputData.debitSubGroupId,
        );
        setCreditLedgersOptions(filteredMore);
      } else {
        setCreditLedgersOptions(filtered);
      }
    }
  }, [inputData.creditHeadId]);

  // console.log("subGroups", subGroups);

  // Function to handle input changes in the form
  const handleInputChange = (field, value) => {
    setInputData({ ...inputData, [field]: value });
  };

  // Function to add a new row to the entries list
  const addRow = () => {
    if (
      !inputData.credit ||
      !inputData.debit ||
      !inputData.companyId ||
      !inputData.sectorId ||
      !inputData.voucherNo ||
      !inputData.voucherDate ||
      !inputData.creditHeadId ||
      !inputData.creditSubGroupId ||
      !inputData.debitHeadId ||
      !inputData.debitSubGroupId
    ) {
      toast.error("Please fill up form value.");
      return;
    }

    const debitSubGroupName =
      subGroups.find((group) => group.id === inputData.debitHeadId)?.name || "";
    const debitHeadName =
      ledgers.find((ledger) => ledger.id === inputData.debitSubGroupId)?.name ||
      "";
    const creditSubGroupName =
      subGroups.find((group) => group.id === inputData.creditHeadId)?.name ||
      "";
    const creditHeadName =
      ledgers.find((ledger) => ledger.id === inputData.creditSubGroupId)
        ?.name || "";

    setEntries([
      ...entries,
      {
        ...inputData,
        id: Date.now(),
        creditSubGroupId: inputData.creditHeadId,
        creditHeadId: inputData.creditSubGroupId,
        debitSubGroupId: inputData.debitHeadId,
        debitHeadId: inputData.debitSubGroupId,
        debitHeadName,
        debitSubGroupName,
        creditHeadName,
        creditSubGroupName,
      },
    ]);

    function calculateUpdatedVouNo(voucherNo) {
      // Extract the prefix (non-numeric part)
      const prefix = voucherNo.match(/[^\d]+/)[0]; // Extract non-numeric part (e.g., "PRI")

      // Extract the numeric part and convert it to a number
      const numberPart = parseInt(voucherNo.match(/\d+$/)[0], 10);

      // Increment the numeric part by 1
      const updatedNumber = numberPart + 1;

      console.log("prefix", prefix + updatedNumber);

      // Return the updated ID
      return prefix + updatedNumber;
    }

    // Reset input data after adding the entry
    setInputData({
      // voucherNo: calculateUpdatedVouNo(voucherNo),
      voucherDate: "",
      companyId: "",
      sectorId: "",
      note: "",
      debitSubGroupId: "",
      debitHeadId: "",
      debit: "",
      creditSubGroupId: "",
      creditHeadId: "",
      credit: "",
      checkNo: "",
      checkDate: "",
      trxId: "",
      ref: "",
    });

    setInputData({
      ...inputData,
      voucherNo: calculateUpdatedVouNo(inputData.voucherNo),
    });
  };

  // Function to remove a row
  const removeRow = (id) => {
    setEntries(entries.filter((entry) => entry.id !== id));
  };

  useEffect(() => {
    const fetchCompany = async () => {
      const comData = await new CompanyService().getAll();
      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));
      setCompanyOptions(coms);
    };

    const fetchSectors = async () => {
      const secData = await new SectorService().getSectorFilterList();

      const sectorData = secData?.data || secData || [];

      const sectors = sectorData?.map((sector) => ({
        label: sector?.name,
        value: sector?.id,
      }));

      setSectorOptions(sectors);
    };

    fetchCompany();
    fetchSectors();
  }, []);

  // Calculate the total amount whenever entries change
  useEffect(() => {
    const total = entries.reduce((sum, entry) => {
      const amount = parseFloat(entry.amount) || 0;
      return sum + amount;
    }, 0);
    setTotalAmount(total);
  }, [entries]);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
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

  const handleAmountChange = (amount) => {
    setInputData({
      ...inputData,
      credit: amount,
      debit: amount,
    });
  };

  //VoucherNo auto
  useEffect(() => {
    // Fetch the next JEI ID when the component loads
    const fetchNextVouNo = async () => {
      try {
        const nextVouNo =
          await new JournalEntryService().autoGenerateJournalVouNo();
        if (nextVouNo) {
          setInputData({
            ...inputData,
            voucherNo: nextVouNo,
          });
          // setVoucher(nextVouNo);
        }
      } catch (error) {
        console.error("Error fetching next JEI ID:", error);
      }
    };

    fetchNextVouNo();
  }, []);
  //

  //post journal here
  const handleCreateJournal = async () => {
    const createData = await new JournalEntryService().create({
      entries: entries,
    });
    setEntries([]); //reset entries
    navigate("/old-accounts/j-entries");
  };
  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/old-accounts/j-entries">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <div>
        <Card title={"Create Journal"}>
          <div>
            <div className="flex w-full gap-6">
              <div className="flex-1">
                {/* <Textinput
                  label='Journal No'
                  type='text'
                  placeholder={'Enter Journal No'}
                  className='mb-1'
                  value={inputData.voucherNo}
                  onChange={(e) =>
                    handleInputChange('voucherNo', e.target.value)
                  }
                /> */}
                <div className="">
                  <label className="form-label mb-0">Journal No</label>
                  <input
                    type="text"
                    value={inputData.voucherNo}
                    disabled={true}
                    placeholder="Voucher No"
                    className="w-36 rounded-md border border-gray-300 bg-gray-800 p-2 text-white disabled:cursor-not-allowed disabled:bg-gray-700 disabled:opacity-50"
                  />
                </div>
                <Textinput
                  label="Date"
                  type="date"
                  value={inputData.voucherDate}
                  onChange={(e) =>
                    handleInputChange("voucherDate", e.target.value)
                  }
                />
              </div>
              <div className="flex-1">
                <div className="mb-1 grid grid-cols-2 gap-3">
                  <div>
                    <p className="mb-2 text-sm font-medium">Company</p>
                    <select
                      value={inputData.companyId}
                      onChange={(e) =>
                        handleInputChange("companyId", parseInt(e.target.value))
                      }
                      className="w-full rounded-lg border bg-transparent p-2"
                    >
                      <option value="" disabled>
                        Select company
                      </option>
                      {companyOptions.map((company) => (
                        <option key={company.value} value={company.value}>
                          {company.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {/* Sector */}
                  <div>
                    <p className="mb-2 text-sm font-medium">Sector</p>

                    <Select
                      options={sectorOptions}
                      value={
                        inputData.sectorId
                          ? sectorOptions.find(
                              (sector) => sector.value === inputData.sectorId,
                            ) || null
                          : null
                      }
                      onChange={(selectedOption) =>
                        handleInputChange(
                          "sectorId",
                          selectedOption ? selectedOption.value : "",
                        )
                      }
                      placeholder="Select sector"
                      isSearchable
                      isClearable
                      menuPortalTarget={document.body}
                      styles={{
                        menuPortal: (base) => ({
                          ...base,
                          zIndex: 9999,
                        }),
                      }}
                    />
                  </div>
                </div>
                <Textarea
                  label="Note"
                  value={inputData.note}
                  onChange={(e) => handleInputChange("note", e.target.value)}
                />
              </div>
            </div>

            {/* Table Section */}
            <div className="mt-6 overflow-x-auto overflow-y-hidden">
              <table className="min-w-full rounded-lg border bg-transparent">
                <thead>
                  <tr className="bg-transparent">
                    <th
                      colSpan={2}
                      className="border-r px-1 py-2 text-center text-sm font-semibold"
                    >
                      Debit
                    </th>
                    <th className="w-24 border-r px-1 py-2 text-center text-sm font-semibold">
                      Amount
                    </th>
                    <th
                      colSpan={2}
                      className="border-r px-1 py-2 text-center text-sm font-semibold"
                    >
                      Credit
                    </th>
                    <th
                      colSpan={2}
                      className="border-r px-1 py-2 text-center text-sm font-semibold"
                    >
                      Cheque Details
                    </th>
                    <th className="w-20 border-r px-1 py-2 text-center text-sm font-semibold">
                      Ref
                    </th>
                    <th className="px-1 py-2 text-center text-sm font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Input Row */}
                  <tr className="min-w-full overflow-y-hidden border-b">
                    {/* Debit Sub-Group */}
                    <td className="px-1">
                      <Select
                        options={subGroups.map((subgroup) => ({
                          value: subgroup.id,
                          label: subgroup.name,
                        }))}
                        value={
                          inputData.debitHeadId
                            ? {
                                value: inputData.debitHeadId,
                                label:
                                  subGroups.find(
                                    (s) => s.id === inputData.debitHeadId,
                                  )?.name || "Select Subgroup",
                              }
                            : null
                        }
                        onChange={(selectedOption) =>
                          handleInputChange(
                            "debitHeadId",
                            selectedOption ? selectedOption.value : "",
                          )
                        }
                        placeholder="Select Subgroup"
                        isClearable
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                    </td>

                    {/* Debit Ledger */}
                    <td className="border-r pr-1">
                      <Select
                        options={debitLedgersOptions.map((ledger) => ({
                          value: ledger.id,
                          label: ledger.name,
                        }))}
                        value={
                          inputData.debitSubGroupId
                            ? {
                                value: inputData.debitSubGroupId,
                                label:
                                  debitLedgersOptions.find(
                                    (l) => l.id === inputData.debitSubGroupId,
                                  )?.name || "Select Ledger",
                              }
                            : null
                        }
                        onChange={(selectedOption) =>
                          handleInputChange(
                            "debitSubGroupId",
                            selectedOption ? selectedOption.value : "",
                          )
                        }
                        placeholder="Select Ledger"
                        isClearable
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                    </td>

                    {/* Amount */}
                    <td className="border-r p-1">
                      <input
                        type="number"
                        placeholder="amount"
                        value={inputData.credit}
                        onChange={(e) =>
                          handleAmountChange(Number(e.target.value))
                        }
                        className="w-24 rounded-lg border bg-transparent p-2"
                      />
                    </td>

                    {/* Credit Sub-Group */}
                    <td className="p-1">
                      <Select
                        options={subGroups.map((subgroup) => ({
                          value: subgroup.id,
                          label: subgroup.name,
                        }))}
                        value={
                          inputData.creditHeadId
                            ? {
                                value: inputData.creditHeadId,
                                label:
                                  subGroups.find(
                                    (s) => s.id === inputData.creditHeadId,
                                  )?.name || "Select Subgroup",
                              }
                            : null
                        }
                        onChange={(selectedOption) =>
                          handleInputChange(
                            "creditHeadId",
                            selectedOption ? selectedOption.value : "",
                          )
                        }
                        placeholder="Select Subgroup"
                        isClearable
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                    </td>

                    {/* Credit Ledger */}
                    <td className="border-r p-1">
                      <Select
                        options={creditLedgersOptions.map((ledger) => ({
                          value: ledger.id,
                          label: ledger.name,
                        }))}
                        value={
                          inputData.creditSubGroupId
                            ? {
                                value: inputData.creditSubGroupId,
                                label:
                                  creditLedgersOptions.find(
                                    (l) => l.id === inputData.creditSubGroupId,
                                  )?.name || "Select Ledger",
                              }
                            : null
                        }
                        onChange={(selectedOption) =>
                          handleInputChange(
                            "creditSubGroupId",
                            selectedOption ? selectedOption.value : "",
                          )
                        }
                        placeholder="Select Ledger"
                        isClearable
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                    </td>

                    {/* Cheque No and Date */}
                    <td className="flex w-36 translate-y-1 p-1">
                      <input
                        type="text"
                        placeholder="txnId"
                        value={inputData.trxId}
                        onChange={(e) =>
                          handleInputChange("trxId", e.target.value)
                        }
                        className="w-full rounded-lg border bg-transparent p-2"
                      />
                      <input
                        type="text"
                        placeholder="Cheque No"
                        value={inputData.checkNo}
                        onChange={(e) =>
                          handleInputChange("checkNo", e.target.value)
                        }
                        className="w-full rounded-lg border bg-transparent p-2"
                      />
                    </td>
                    <td className="border-r p-1">
                      <input
                        type="date"
                        value={inputData.checkDate}
                        onChange={(e) =>
                          handleInputChange("checkDate", e.target.value)
                        }
                        className="w-full rounded-lg border bg-transparent p-2"
                      />
                    </td>

                    {/* Reference */}
                    <td className="border-r p-1">
                      <input
                        type="text"
                        placeholder="Ref"
                        value={inputData.ref}
                        onChange={(e) =>
                          handleInputChange("ref", e.target.value)
                        }
                        className="w-12 rounded-lg border bg-transparent p-2"
                      />
                    </td>

                    {/* Add Row Button */}
                    <td className="p-3">
                      <button
                        onClick={addRow}
                        className="rounded-lg bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                      >
                        +
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Total Amount Display */}
            <div className="mt-4 flex justify-end">
              <h3 className="text-lg font-semibold">
                Total: {totalAmount.toFixed(2)}
              </h3>
            </div>

            {/* Entries Table */}
            {entries.length > 0 && (
              <div className="overflow-x-auto">
                <h3 className="mb-2 text-lg font-semibold">Entries</h3>
                <table className="min-w-full rounded-lg border bg-white dark:bg-transparent">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-transparent">
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Journal No
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Journal Date
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Company
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Sector
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Debit Head
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Debit Sub-Group
                      </th>
                      {/* <th className="p-3 text-sm font-semibold border-r text-center">
                    Debit
                  </th> */}
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Credit Head
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Credit Sub-Group
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Amount
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        TrxId
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Cheque No
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Cheque Date
                      </th>
                      <th className="border-r p-3 text-center text-sm font-semibold">
                        Ref
                      </th>
                      <th className="p-3 text-center text-sm font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="border-b text-sm">
                        <td className="p-3">{entry.voucherNo}</td>
                        <td className="p-3">{entry.voucherDate}</td>
                        <td className="p-3">
                          {
                            companyOptions.find(
                              (company) => company.value === entry.companyId,
                            ).label
                          }
                        </td>
                        <td className="p-3">
                          {sectorOptions.find(
                            (sector) => sector.value === entry.sectorId,
                          )?.label || ""}
                        </td>
                        <td className="p-3">{entry.debitHeadName}</td>
                        <td className="p-3">{entry.debitSubGroupName}</td>
                        {/* <td className="p-3">{entry.debit}</td> */}
                        <td className="p-3">{entry.creditHeadName}</td>
                        <td className="p-3">{entry.creditSubGroupName}</td>
                        <td className="p-3">{entry.credit}</td>
                        <td className="p-3">{entry.trxId}</td>
                        <td className="p-3">{entry.checkNo}</td>
                        <td className="p-3">{entry.checkDate}</td>
                        <td className="p-3">{entry.ref}</td>
                        <td className="p-3">
                          <button
                            onClick={() => removeRow(entry.id)}
                            className="rounded-lg bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                          >
                            x
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {entries.length > 0 && (
              <div className="mt-3 flex justify-end">
                <button
                  onClick={handleCreateJournal}
                  className="rounded-lg bg-green-600 px-6 py-1.5 text-white hover:bg-green-700"
                >
                  Create Journal
                </button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </>
  );
};

export default JournalEntryForm;

// import React, { useState, useEffect } from "react";
// import Card from "@/old/components/ui/Card.jsx";
// import Textinput from "@/old/components/ui/Textinput.jsx";
// import Textarea from "@/old/components/ui/Textarea.jsx";
// // Redux
// import { handleSidebarCollapsed } from "@/store/layout.js";
// import { useDispatch } from "react-redux";
// import CompanyService from "@/services/CompanyService.js";
// import JournalEntryService from "@/services/JournalEntryService.js";
// import { toast } from "react-toastify";
// import AccountSubGroupService from "@/services/AccountSubGroupService.js";
// import AccountLedgerNameService from "@/services/AccountLedgerNameService.js";
// import { Link, useNavigate } from "react-router-dom";
// import Button from "@/old/components/ui/Button.jsx";

// const JournalEntryForm = () => {
//   // State for journal entries and form input
//   const [entries, setEntries] = useState([]);
//   const [inputData, setInputData] = useState({
//     voucherNo: "",
//     voucherDate: "",
//     companyId: "",
//     note: "",
//     debitSubGroupId: "",
//     debitHeadId: "",
//     debit: "",
//     creditSubGroupId: "",
//     creditHeadId: "",
//     credit: "",
//     checkNo: "",
//     checkDate: "",
//     trxId: "",
//     ref: "",
//   });

//   const [totalAmount, setTotalAmount] = useState(0);
//   const [companyOptions, setCompanyOptions] = useState([]);
//   const [subGroups, setSubGroups] = useState([]);
//   const [ledgers, setLedgers] = useState([]);
//   const [debitLedgersOptions, setDebitLedgersOptions] = useState([]);
//   const [creditLedgersOptions, setCreditLedgersOptions] = useState([]);
//   const [debitSearchTerm, setDebitSearchTerm] = useState("");
//   const [creditSearchTerm, setCreditSearchTerm] = useState("");

//   useEffect(() => {
//     const fetchSubgroups = async () => {
//       const data = await new AccountSubGroupService().getAll();
//       setSubGroups(data);
//     };

//     const fetchLedgers = async () => {
//       const data = await new AccountLedgerNameService().getAll();
//       setLedgers(data);
//     };

//     fetchSubgroups();
//     fetchLedgers();
//   }, []);

//   useEffect(() => {
//     if (inputData.debitHeadId) {
//       const filtered = ledgers.filter(
//         (ledger) => ledger.accountSubGroup.id == inputData.debitHeadId
//       );
//       setDebitLedgersOptions(filtered);
//     }
//   }, [inputData.debitHeadId]);

//   useEffect(() => {
//     if (inputData.creditHeadId) {
//       const filtered = ledgers.filter(
//         (ledger) => ledger.accountSubGroup.id == inputData.creditHeadId
//       );
//       if (inputData.debitHeadId == inputData.creditHeadId) {
//         const filteredMore = filtered.filter(
//           (item) => item.id != inputData.debitSubGroupId
//         );
//         setCreditLedgersOptions(filteredMore);
//       } else {
//         setCreditLedgersOptions(filtered);
//       }
//     }
//   }, [inputData.creditHeadId]);

//   const handleInputChange = (field, value) => {
//     setInputData({ ...inputData, [field]: value });
//   };

//   const addRow = () => {
//     if (
//       !inputData.credit ||
//       !inputData.debit ||
//       !inputData.companyId ||
//       !inputData.voucherNo ||
//       !inputData.voucherDate ||
//       !inputData.creditHeadId ||
//       !inputData.creditSubGroupId ||
//       !inputData.debitHeadId ||
//       !inputData.debitSubGroupId
//     ) {
//       toast.error("Please fill up form value.");
//       return;
//     }

//     const debitSubGroupName =
//       subGroups.find((group) => group.id === inputData.debitHeadId)?.name || "";
//     const debitHeadName =
//       ledgers.find((ledger) => ledger.id === inputData.debitSubGroupId)?.name ||
//       "";
//     const creditSubGroupName =
//       subGroups.find((group) => group.id === inputData.creditHeadId)?.name ||
//       "";
//     const creditHeadName =
//       ledgers.find((ledger) => ledger.id === inputData.creditSubGroupId)
//         ?.name || "";

//     setEntries([
//       ...entries,
//       {
//         ...inputData,
//         id: Date.now(),
//         creditSubGroupId: inputData.creditHeadId,
//         creditHeadId: inputData.creditSubGroupId,
//         debitSubGroupId: inputData.debitHeadId,
//         debitHeadId: inputData.debitSubGroupId,
//         debitHeadName,
//         debitSubGroupName,
//         creditHeadName,
//         creditSubGroupName,
//       },
//     ]);

//     function calculateUpdatedVouNo(voucherNo) {
//       const prefix = voucherNo.match(/[^\d]+/)[0];
//       const numberPart = parseInt(voucherNo.match(/\d+$/)[0], 10);
//       const updatedNumber = numberPart + 1;
//       return prefix + updatedNumber;
//     }

//     setInputData({
//       ...inputData,
//       voucherNo: calculateUpdatedVouNo(inputData.voucherNo),
//       voucherDate: "",
//       companyId: "",
//       note: "",
//       debitSubGroupId: "",
//       debitHeadId: "",
//       debit: "",
//       creditSubGroupId: "",
//       creditHeadId: "",
//       credit: "",
//       checkNo: "",
//       checkDate: "",
//       trxId: "",
//       ref: "",
//     });
//   };

//   const removeRow = (id) => {
//     setEntries(entries.filter((entry) => entry.id !== id));
//   };

//   useEffect(() => {
//     const fetchCompany = async () => {
//       const comData = await new CompanyService().getAll();
//       const coms = comData?.map((com) => ({
//         label: com?.nameEn,
//         value: com?.id,
//       }));
//       setCompanyOptions(coms);
//     };
//     fetchCompany();
//   }, []);

//   useEffect(() => {
//     const total = entries.reduce((sum, entry) => {
//       const amount = parseFloat(entry.amount) || 0;
//       return sum + amount;
//     }, 0);
//     setTotalAmount(total);
//   }, [entries]);

//   const [isDarkMode, setIsDarkMode] = useState(false);
//   const dispatch = useDispatch();

//   useEffect(() => {
//     dispatch(handleSidebarCollapsed(true));
//     setIsDarkMode(
//       window.matchMedia &&
//         window.matchMedia("(prefers-color-scheme: dark)").matches
//     );
//     return () => {
//       dispatch(handleSidebarCollapsed(false));
//     };
//   }, []);

//   const handleAmountChange = (amount) => {
//     setInputData({
//       ...inputData,
//       credit: amount,
//       debit: amount,
//     });
//   };

//   useEffect(() => {
//     const fetchNextVouNo = async () => {
//       try {
//         const nextVouNo =
//           await new JournalEntryService().autoGenerateJournalVouNo();
//         if (nextVouNo) {
//           setInputData({
//             ...inputData,
//             voucherNo: nextVouNo,
//           });
//         }
//       } catch (error) {
//         console.error("Error fetching next JEI ID:", error);
//       }
//     };

//     fetchNextVouNo();
//   }, []);

//   const handleCreateJournal = async () => {
//     const createData = await new JournalEntryService().create({
//       entries: entries,
//     });
//     setEntries([]);
//   };

//   const filteredDebitSubGroups = subGroups.filter((subgroup) =>
//     subgroup.name.toLowerCase().includes(debitSearchTerm.toLowerCase())
//   );

//   const filteredCreditSubGroups = subGroups.filter((subgroup) =>
//     subgroup.name.toLowerCase().includes(creditSearchTerm.toLowerCase())
//   );

//   return (
//     <>
//       <div className="flex justify-end my-2 gap-4">
//         <Link to="/old-accounts/j-entries">
//           <Button
//             text="Back"
//             icon="heroicons:arrow-left"
//             className="btn-sm bg-primary-500"
//           />
//         </Link>
//       </div>
//       <div>
//         <Card title={"Create Journal"}>
//           <div>
//             <div className="w-full flex gap-6">
//               <div className="flex-1">
//                 <div className="">
//                   <label className="form-label mb-0">Journal No</label>
//                   <input
//                     type="text"
//                     value={inputData.voucherNo}
//                     disabled={true}
//                     placeholder="Voucher No"
//                     className="w-36 p-2 text-white bg-gray-800 border border-gray-300 rounded-md disabled:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
//                   />
//                 </div>
//                 <Textinput
//                   label="Date"
//                   type="date"
//                   value={inputData.voucherDate}
//                   onChange={(e) =>
//                     handleInputChange("voucherDate", e.target.value)
//                   }
//                 />
//               </div>
//               <div className="flex-1">
//                 <div className="mb-1">
//                   <p className="text-sm mb-2 font-medium">Company</p>
//                   <select
//                     value={inputData.companyId}
//                     onChange={(e) =>
//                       handleInputChange("companyId", parseInt(e.target.value))
//                     }
//                     className="w-full p-2 border rounded-lg bg-transparent"
//                   >
//                     <option value="" disabled>
//                       Select company
//                     </option>
//                     {companyOptions.map((company) => (
//                       <option key={company.value} value={company.value}>
//                         {company.label}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//                 <Textarea
//                   label="Note"
//                   value={inputData.note}
//                   onChange={(e) => handleInputChange("note", e.target.value)}
//                 />
//               </div>
//             </div>

//             {/* Table Section */}
//             <div className="overflow-x-auto overflow-y-hidden mt-6">
//               <table className="min-w-full bg-transparent  border rounded-lg">
//                 <thead>
//                   <tr className="bg-transparent">
//                     <th
//                       colSpan={2}
//                       className="px-1 py-2 text-sm font-semibold border-r text-center"
//                     >
//                       Debit
//                     </th>
//                     <th className="px-1 py-2 text-sm font-semibold border-r text-center w-24">
//                       Amount
//                     </th>
//                     <th
//                       colSpan={2}
//                       className="px-1 py-2 text-sm font-semibold border-r text-center"
//                     >
//                       Credit
//                     </th>
//                     <th
//                       colSpan={2}
//                       className="px-1 py-2 text-sm font-semibold border-r text-center"
//                     >
//                       Cheque Details
//                     </th>
//                     <th className="px-1 py-2 text-sm font-semibold border-r text-center w-20">
//                       Ref
//                     </th>
//                     <th className="px-1 py-2 text-sm font-semibold text-center">
//                       Action
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {/* Input Row */}
//                   <tr className="border-b min-w-full overflow-y-hidden">
//                     {/* Debit Sub-Group */}
//                     <td className="px-1">
//                       <input
//                         type="text"
//                         placeholder="Search Debit Subgroup"
//                         value={debitSearchTerm}
//                         onChange={(e) => setDebitSearchTerm(e.target.value)}
//                         className="w-full p-2 border rounded-lg bg-transparent"
//                       />
//                       <select
//                         value={inputData.debitHeadId}
//                         onChange={(e) =>
//                           handleInputChange(
//                             "debitHeadId",
//                             parseInt(e.target.value)
//                           )
//                         }
//                         className="min-w-20 p-2 border rounded-lg bg-transparent"
//                       >
//                         <option
//                           className="bg-white dark:bg-black-500"
//                           value=""
//                           disabled
//                         >
//                           Select Subgroup
//                         </option>
//                         {filteredDebitSubGroups.map((subgroup) => (
//                           <option
//                             value={subgroup.id}
//                             key={subgroup.id}
//                             className="bg-white dark:bg-black-500"
//                           >
//                             {subgroup.name}
//                           </option>
//                         ))}
//                       </select>
//                     </td>

//                     {/* Debit Ledger */}
//                     <td className="pr-1 border-r">
//                       <select
//                         disabled={!inputData.debitHeadId}
//                         value={inputData.debitSubGroupId || ""}
//                         onChange={(e) => {
//                           handleInputChange(
//                             "debitSubGroupId",
//                             parseInt(e.target.value)
//                           );
//                         }}
//                         className="min-w-20 p-2 border rounded-lg bg-transparent"
//                       >
//                         <option
//                           className="bg-white dark:bg-black-500"
//                           value=""
//                           disabled
//                         >
//                           Select Ledger
//                         </option>
//                         {debitLedgersOptions.map((ledger) => (
//                           <option
//                             className="bg-white dark:bg-black-500"
//                             value={ledger.id}
//                             key={ledger.id}
//                           >
//                             {ledger.name}
//                           </option>
//                         ))}
//                       </select>
//                     </td>

//                     {/* Amount */}
//                     <td className="p-1 border-r">
//                       <input
//                         type="number"
//                         placeholder="amount"
//                         value={inputData.credit}
//                         onChange={(e) =>
//                           handleAmountChange(Number(e.target.value))
//                         }
//                         className="w-24 p-2 border rounded-lg bg-transparent"
//                       />
//                     </td>

//                     {/* Credit Ledger */}
//                     <td className="p-1">
//                       <input
//                         type="text"
//                         placeholder="Search Credit Subgroup"
//                         value={creditSearchTerm}
//                         onChange={(e) => setCreditSearchTerm(e.target.value)}
//                         className="w-full p-2 border rounded-lg bg-transparent"
//                       />
//                       <select
//                         value={inputData.creditHeadId}
//                         onChange={(e) =>
//                           handleInputChange(
//                             "creditHeadId",
//                             parseInt(e.target.value)
//                           )
//                         }
//                         className="min-w-20 p-2 border rounded-lg bg-transparent"
//                       >
//                         <option
//                           className="bg-white dark:bg-black-500"
//                           value=""
//                           disabled
//                         >
//                           Select subgroup
//                         </option>
//                         {filteredCreditSubGroups.map((subgroup) => (
//                           <option
//                             className="bg-white dark:bg-black-500"
//                             value={subgroup.id}
//                             key={subgroup.id}
//                           >
//                             {subgroup.name}
//                           </option>
//                         ))}
//                       </select>
//                     </td>

//                     {/* Credit Sub-Group */}
//                     <td className="p-1 border-r">
//                       <select
//                         value={inputData.creditSubGroupId}
//                         disabled={!inputData.creditHeadId}
//                         onChange={(e) =>
//                           handleInputChange(
//                             "creditSubGroupId",
//                             parseInt(e.target.value)
//                           )
//                         }
//                         className="min-w-20 p-2 border rounded-lg bg-transparent"
//                       >
//                         <option className="bg-white dark:bg-black-500" value="">
//                           Select ledgers
//                         </option>
//                         {creditLedgersOptions.map((ledger) => (
//                           <option
//                             className="bg-white dark:bg-black-500"
//                             value={ledger.id}
//                             key={ledger.id}
//                           >
//                             {ledger.name}
//                           </option>
//                         ))}
//                       </select>
//                     </td>

//                     {/* Cheque No and Date */}
//                     <td className="p-1 w-36 flex translate-y-1">
//                       <input
//                         type="text"
//                         placeholder="txnId"
//                         value={inputData.trxId}
//                         onChange={(e) =>
//                           handleInputChange("trxId", e.target.value)
//                         }
//                         className="p-2 border rounded-lg bg-transparent w-full"
//                       />
//                       <input
//                         type="text"
//                         placeholder="Cheque No"
//                         value={inputData.checkNo}
//                         onChange={(e) =>
//                           handleInputChange("checkNo", e.target.value)
//                         }
//                         className=" p-2 border rounded-lg bg-transparent w-full"
//                       />
//                     </td>
//                     <td className="p-1 border-r">
//                       <input
//                         type="date"
//                         value={inputData.checkDate}
//                         onChange={(e) =>
//                           handleInputChange("checkDate", e.target.value)
//                         }
//                         className="w-full p-2 border rounded-lg bg-transparent"
//                       />
//                     </td>

//                     {/* Reference */}
//                     <td className="p-1 border-r">
//                       <input
//                         type="text"
//                         placeholder="Ref"
//                         value={inputData.ref}
//                         onChange={(e) =>
//                           handleInputChange("ref", e.target.value)
//                         }
//                         className="w-12 p-2 border rounded-lg bg-transparent"
//                       />
//                     </td>

//                     {/* Add Row Button */}
//                     <td className="p-3">
//                       <button
//                         onClick={addRow}
//                         className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700"
//                       >
//                         +
//                       </button>
//                     </td>
//                   </tr>
//                 </tbody>
//               </table>
//             </div>

//             {/* Total Amount Display */}
//             <div className="flex justify-end mt-4">
//               <h3 className="text-lg font-semibold">
//                 Total: {totalAmount.toFixed(2)}
//               </h3>
//             </div>

//             {/* Entries Table */}
//             {entries.length > 0 && (
//               <div className="overflow-x-auto">
//                 <h3 className="text-lg font-semibold mb-2">Entries</h3>
//                 <table className="min-w-full bg-white dark:bg-transparent border rounded-lg">
//                   <thead>
//                     <tr className="bg-gray-100 dark:bg-transparent">
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Journal No
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Journal Date
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Company
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Debit Head
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Debit Sub-Group
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Credit Head
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Credit Sub-Group
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Amount
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         TrxId
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Cheque No
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Cheque Date
//                       </th>
//                       <th className="p-3 text-sm font-semibold border-r text-center">
//                         Ref
//                       </th>
//                       <th className="p-3 text-sm font-semibold text-center">
//                         Action
//                       </th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {entries.map((entry) => (
//                       <tr key={entry.id} className="border-b text-sm">
//                         <td className="p-3">{entry.voucherNo}</td>
//                         <td className="p-3">{entry.voucherDate}</td>
//                         <td className="p-3">
//                           {
//                             companyOptions.find(
//                               (company) => company.value === entry.companyId
//                             ).label
//                           }
//                         </td>
//                         <td className="p-3">{entry.debitHeadName}</td>
//                         <td className="p-3">{entry.debitSubGroupName}</td>
//                         <td className="p-3">{entry.creditHeadName}</td>
//                         <td className="p-3">{entry.creditSubGroupName}</td>
//                         <td className="p-3">{entry.credit}</td>
//                         <td className="p-3">{entry.trxId}</td>
//                         <td className="p-3">{entry.checkNo}</td>
//                         <td className="p-3">{entry.checkDate}</td>
//                         <td className="p-3">{entry.ref}</td>
//                         <td className="p-3">
//                           <button
//                             onClick={() => removeRow(entry.id)}
//                             className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700"
//                           >
//                             x
//                           </button>
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//             {entries.length > 0 && (
//               <div className="flex justify-end mt-3">
//                 <button
//                   onClick={handleCreateJournal}
//                   className="px-6 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
//                 >
//                   Create Journal
//                 </button>
//               </div>
//             )}
//           </div>
//         </Card>
//       </div>
//     </>
//   );
// };
// export default JournalEntryForm;
