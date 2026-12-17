import BankTransferFields from "./BankTransferFields";
import "./BankTransferWorkspace.css";
import {
  transferFormActionClass,
  transferFormBackClass,
  transferFormCardClass,
  transferFormTitleClass,
} from "./bankTransferFormStyles";
import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import { toast } from "react-toastify";
import {
  AccountsLink as Link,
  useAccountsNavigate as useNavigate,
} from "@/components/accounts/AccountsNavigation";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";
import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import BankListService from "@/services/BankListService";
import Select2 from "react-select";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { IoStopwatchOutline } from "react-icons/io5";
import { InputSwitch } from "primereact/inputswitch";
import BankTransferInfoService from "@/services/BankTransferInfoService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const BankTransferForm = () => {
  const [payloadData, setPayloadData] = useState([]);
  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [banks, setBanks] = useState([]);
  const [banklists, setBankLists] = useState([]);
  const [heads, setHeads] = useState([]);

  // Form state
  const [btrId, setBtrId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [headId, setHeadId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [bankIdFrom, setBankIdFrom] = useState("");
  const [bankIdTo, setBankIdTo] = useState("");
  const [transactionDate, setTransactionDate] = useState("");
  const [transferType, setTransferType] = useState("");
  const [trPurpose, setTrPurpose] = useState("");
  const [modeOfTransfer, setModeOfTransfer] = useState("");
  const [amount, setAmount] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [note, setNote] = useState("");
  const [entryBy, setEntryBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");
  const [toBankBalance, setToBankBalance] = useState(0);
  const [fromBankBalance, setFromBankBalance] = useState(0);
  const [bankToOptions, setBankToOptions] = useState("");
  const [transferId, setTransferId] = useState("");

  // UX
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const navigate = useNavigate();

  useEffect(() => {}, []);

  const handlePrev = () => {
    setStepNumber(stepNumber - 1);
  };

  console.log("From Bank ID:", bankIdFrom);

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const secData = await new SectorService().getSecList();
      const bankData = await new BankListService().getBankList();
      const bankListData = await new BankListService().getBankList();
      const headData = await new AccountLedgerNameService().getAll();

      console.log("companyId", companyId);
      console.log("comData", comData);
      console.log("secData", secData);
      console.log("Bank Data:", bankData);
      console.log("Bank list", bankListData);

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const bans = bankData?.map((ban) => ({
        label: ban?.bankName,
        value: ban?.id,
        // comId: ban?.company?.id,
      }));

      const banls = bankListData?.map((banl) => ({
        label: banl?.bankName,
        value: banl?.id,
        // comFId: banl?.company?.id,
      }));

      const ahds = headData?.map((ahd) => ({
        label: ahd?.name,
        value: ahd?.id,
      }));

      setCompanies(coms);
      setSectors(secs);
      setBanks(bans);
      setBankLists(banls);
      setHeads(ahds);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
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

  console.log("bankss updateddd", banks);

  //
  useEffect(() => {
    // Fetch the next BTR ID when the component loads
    const fetchNextBtrId = async () => {
      try {
        const nextBtrId =
          await new BankTransferInfoService().autoGenerateNextBtrId();
        if (nextBtrId) {
          setBtrId(nextBtrId);
        }
      } catch (error) {
        console.error("Error fetching next BTR ID:", error);
      }
    };

    fetchNextBtrId();
  }, []); // Runs once on component mount

  //
  const handleCreate = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = payloadData.map((transfer) => ({
        bankTransferId: transfer.bankTransferId,
        company: transfer.company,
        sector: transfer.sector,
        head: transfer.head,
        transactionId: transfer.transactionId || null,
        fromBankId: transfer.fromBankId,
        toBankId: transfer.toBankId,
        transactionDate: transfer.transactionDate,
        transferType: transfer.transferType || null,
        transferPurpose: transfer.transferPurpose || null,
        transferMode: transfer.transferMode || null,
        amount: transfer.amount,
        chequeNo: transfer.chequeNo || null,
        chequeDate: transfer.chequeDate || null,
        note: transfer.note || null,
      }));

      const response = await new BankTransferInfoService().create(payload);

      console.log("Data after create:", response);

      setSuccess("Bank Transfer added successfully!");
      toast.success("Bank Transfer added successfully!");
      navigate("/bt-infos");

      resetFormFields();
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors || {});
    }

    setLoading(false);
  };

  const resetFormFields = () => {
    setCompanyId("");
    setSectorId("");
    setHeadId("");
    setTransactionId("");
    setBankIdFrom("");
    setBankIdTo("");
    setTransactionDate("");
    setTransferType("");
    setTrPurpose("");
    setModeOfTransfer("");
    setAmount("");
    setChequeDate("");
    setChequeNo("");
    setNote("");
    setEntryBy("");
    setAppBy("");
    setToBankBalance("");
    setFromBankBalance("");
    setBankToOptions("");
    setTransferId("");
    setStatus("");
  };

  //latest
  // Initialize products state with the array provided
  const [products, setProducts] = useState([
    {
      sl: 1,
      fromBank: "",
      toBank: "",
      transferPurpose: "",
      transferMode: "",
      transferDate: "",
      chequeNo: "",
      chequeDate: "",
      transactionId: "",
      amount: "",
    },
  ]);

  const removeProduct = (productId) => {
    setPayloadData(payloadData.filter((product) => product.sl !== productId));
  };

  //without company validation
  useEffect(() => {
    const filtered = banklists?.filter(
      (c) => c?.value !== parseInt(bankIdFrom),
    );
    setBankToOptions(filtered);

    console.log("Filtered Banks:", filtered);
  }, [banklists, bankIdFrom]);

  function calculateUpdatedBtrId(btrId) {
    // Extract the prefix (non-numeric part)
    const prefix = btrId.match(/[^\d]+/)[0]; // Extract non-numeric part (e.g., "BTR")

    // Extract the numeric part and convert it to a number
    const numberPart = parseInt(btrId.match(/\d+$/)[0], 10);

    // Increment the numeric part by 1
    const updatedNumber = numberPart + 1;

    // Return the updated ID
    return prefix + updatedNumber;
  }

  function calculateMinusUpdatedBtrId(btrId) {
    // Extract the prefix (non-numeric part)
    const prefix = btrId.match(/[^\d]+/)[0]; // Extract non-numeric part (e.g., "BTR")

    // Extract the numeric part and convert it to a number
    const numberPart = parseInt(btrId.match(/\d+$/)[0], 10);

    // Increment the numeric part by 1
    const updatedNumber = numberPart - 1;

    // Return the updated ID
    return prefix + updatedNumber;
  }

  const handleAddTransferData = () => {
    const test = calculateUpdatedBtrId(btrId);
    setBtrId(test);
    const newTransfer = {
      sl: payloadData.length + 1,
      bankTransferId: calculateMinusUpdatedBtrId(test),
      company: companyId,
      sector: sectorId,
      head: headId,
      transferId,
      fromBank: banks.find((bank) => bank.value === parseInt(bankIdFrom))
        ?.label,
      fromBankId: bankIdFrom,
      toBank: banks.find((bank) => bank.value === parseInt(bankIdTo))?.label,
      toBankId: bankIdTo,
      fromBankBalance,
      toBankBalance,
      transferPurpose: trPurpose,
      transferMode: modeOfTransfer,
      transferType: transferType,
      note,
      transactionDate: transactionDate,
      chequeNo: chequeNo,
      chequeDate: chequeDate,
      transactionId: transactionId,
      amount: Number(amount),
    };

    console.log("neew data", newTransfer);

    setPayloadData([...payloadData, newTransfer]);

    // Append the newTransfer object to the existing payloadData array
    resetFormFields();
  };

  console.log("payload", payloadData);

  return (
    <div className="bank-transfer-refinement">
      <div className="my-2 flex justify-end gap-4">
        <Link to="/bt-infos">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className={transferFormBackClass}
          />
        </Link>
      </div>
      <Card
        title="Create Bank Transfer"
        className={transferFormCardClass}
        titleClass={transferFormTitleClass}
      >
        <form onSubmit={handleCreate}>
          <div className="flex flex-col items-start gap-4 lg:flex-row">
            <div className="flex w-full flex-col gap-1 lg:w-[75%]">
              <BankTransferFields
                btrId={btrId}
                transactionDate={transactionDate}
                setTransactionDate={setTransactionDate}
                banklists={banklists}
                bankIdFrom={bankIdFrom}
                setBankIdFrom={setBankIdFrom}
                fromBankBalance={fromBankBalance}
                bankToOptions={bankToOptions}
                bankIdTo={bankIdTo}
                setBankIdTo={setBankIdTo}
                toBankBalance={toBankBalance}
                trPurpose={trPurpose}
                setTrPurpose={setTrPurpose}
                modeOfTransfer={modeOfTransfer}
                setModeOfTransfer={setModeOfTransfer}
                transferType={transferType}
                setTransferType={setTransferType}
                note={note}
                setNote={setNote}
                chequeNo={chequeNo}
                setChequeNo={setChequeNo}
                chequeDate={chequeDate}
                setChequeDate={setChequeDate}
                transactionId={transactionId}
                setTransactionId={setTransactionId}
                amount={amount}
                setAmount={setAmount}
                onAdd={handleAddTransferData}
              />
              <DataTable
                value={payloadData}
                showGridlines
                tableStyle={{ minWidth: "50rem" }}
                size="small"
                className="mt-4 border dark:border-gray-500"
              >
                <Column
                  field="sl"
                  header="SL"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="fromBank"
                  header="From Bank"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="toBank"
                  header="To Bank"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="transferPurpose"
                  header="T Purpose"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="transferMode"
                  header="T Mode"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="transactionDate"
                  header="T Date"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="checkInfo"
                  header="Check Info"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                  body={(rowData) => (
                    <span style={{ whiteSpace: "pre-wrap" }}>
                      {rowData.chequeNo}
                      {"\n"}
                      {rowData.chequeDate}
                    </span>
                  )}
                ></Column>

                <Column
                  field="transactionId"
                  header="T Id"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  field="amount"
                  header="Amount"
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                ></Column>
                <Column
                  header="Remove"
                  body={(rowData) => (
                    <button
                      type="button"
                      onClick={() => removeProduct(rowData.sl)}
                      className="text-red-500 hover:text-red-700"
                    >
                      X
                    </button>
                  )}
                  headerClassName="dark:bg-transparent dark:text-white"
                  className="w-10 border text-center dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                />
              </DataTable>
              <div className="mt-1 flex justify-end">
                <Button
                  className={transferFormActionClass}
                  type="submit"
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </div>
            <div className="w-full rounded-lg border border-gray-400 p-3 py-5 shadow-xl dark:border-blue-500 lg:w-[25%]">
              <h5 className="">History</h5>
              <ol className="relative mt-6 max-h-[560px] overflow-y-auto border-s border-gray-300 dark:border-gray-700">
                <li className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <time className="mb-1 text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        24 oct, 2024
                      </time>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Journal Entry
                      </h3>
                      <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                        Make Journal
                      </h3>
                      <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                        From Main Branch Manual Journal No JOURTEEFF231 With
                        Amount ৳ 2000.00 <br /> was created by demo product.
                      </p>
                    </div>
                    <p className="flex items-center gap-1 text-sm">
                      <IoStopwatchOutline /> 03:38:12
                    </p>
                  </div>
                </li>
                <li className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <time className="mb-1 text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        24 oct, 2024
                      </time>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Journal Entry
                      </h3>
                      <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                        Make Journal
                      </h3>
                      <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                        From Main Branch Manual Journal No JOURTEEFF231 With
                        Amount ৳ 2000.00 <br /> was created by demo product.
                      </p>
                    </div>
                    <p className="flex items-center gap-1 text-sm">
                      <IoStopwatchOutline /> 03:38:12
                    </p>
                  </div>
                </li>
                <li className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <time className="mb-1 text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        24 oct, 2024
                      </time>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Journal Entry
                      </h3>
                      <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                        Make Journal
                      </h3>
                      <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                        From Main Branch Manual Journal No JOURTEEFF231 With
                        Amount ৳ 2000.00 <br /> was created by demo product.
                      </p>
                    </div>
                    <p className="flex items-center gap-1 text-sm">
                      <IoStopwatchOutline /> 03:38:12
                    </p>
                  </div>
                </li>
                <li className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <time className="mb-1 text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        24 oct, 2024
                      </time>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Journal Entry
                      </h3>
                      <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                        Make Journal
                      </h3>
                      <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                        From Main Branch Manual Journal No JOURTEEFF231 With
                        Amount ৳ 2000.00 <br /> was created by demo product.
                      </p>
                    </div>
                    <p className="flex items-center gap-1 text-sm">
                      <IoStopwatchOutline /> 03:38:12
                    </p>
                  </div>
                </li>
                <li className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <time className="mb-1 text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        24 oct, 2024
                      </time>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Journal Entry
                      </h3>
                      <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                        Make Journal
                      </h3>
                      <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                        From Main Branch Manual Journal No JOURTEEFF231 With
                        Amount ৳ 2000.00 <br /> was created by demo product.
                      </p>
                    </div>
                    <p className="flex items-center gap-1 text-sm">
                      <IoStopwatchOutline /> 03:38:12
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default BankTransferForm;
