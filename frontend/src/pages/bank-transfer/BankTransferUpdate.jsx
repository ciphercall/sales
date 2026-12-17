import "./BankTransferWorkspace.css";
import BankTransferFields from "./BankTransferFields";
import {
  transferFormActionClass,
  transferFormBackClass,
  transferFormCardClass,
  transferFormTitleClass,
} from "./bankTransferFormStyles";
import { useEffect, useState } from "react";
import Select from "../../components/ui/Select";
import Textinput from "../../components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "../../components/ui/Textarea";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import DealerService from "@/services/DealerService";
import { useParams } from "react-router-dom";
import {
  AccountsLink as Link,
  useAccountsNavigate as useNavigate,
} from "@/components/accounts/AccountsNavigation";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
//import FlockService from '@/services/FlockService';
import Select2 from "react-select";
import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import BankListService from "@/services/BankListService";
import BankTransferInfoService from "@/services/BankTransferInfoService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const BankTransferUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const id = params.id;
  //const { id } = params;

  const [details, setDetails] = useState(null);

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

  useEffect(() => {
    if (details) {
      setBtrId(details.btrId || "");
      setCompanyId(details.company?.id || "");
      setSectorId(details.sector?.id || "");
      setBankIdTo(details.bankTo?.id || "");
      setBankIdFrom(details.bankFrom?.id || "");
      setHeadId(details.accountLedgerName?.id || "");
      setTransactionId(details.transactionId || "");
      setTransactionDate(details.transactionDate || "");
      setTransferType(details.transferType || "");
      setTrPurpose(details.trPurpose || "");
      setModeOfTransfer(details.modeOfTransfer || "");
      setAmount(details.amount || "");
      setChequeNo(details.chequeNo || "");
      setChequeDate(details.chequeDate || "");
      setNote(details.note || "");
      setEntryBy(details.entryBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");

      setToBankBalance(details.toBankBalance || "");
      setFromBankBalance(details.fromBankBalance || "");
      setBankToOptions(details.bankToOptions || "");
      setTransferId(details.transferId || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState("");
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("companyId", companyId);
      payload.append("sectorId", sectorId);
      payload.append("headId", headId);
      payload.append("transactionId", transactionId);
      payload.append("bankIdFrom", bankIdFrom);
      payload.append("bankIdTo", bankIdTo);
      payload.append("transactionDate", transactionDate);
      payload.append("transferType", transferType);
      payload.append("trPurpose", trPurpose);
      payload.append("modeOfTransfer", modeOfTransfer);
      payload.append("amount", amount);
      payload.append("chequeNo", chequeNo);
      payload.append("chequeDate", chequeDate);
      payload.append("note", note);
      payload.append("entryBy", entryBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new BankTransferInfoService();
      const data = await svc.update(details?.id, payload);
      const msg = "Bank Transfer updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/bt-infos");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new BankTransferInfoService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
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
    getOne(id);
    getSupplements();
  }, []);

  //
  // useEffect(() => {
  //   const data = banklists?.filter((c) => c?.comFId === parseInt(companyId));
  //   console.log('dddd', data);

  //   const filtered = data?.filter((c) => c?.value !== parseInt(bankIdFrom));

  //   // Set an empty option followed by the filtered options
  //   setBankToOptions(filtered);

  //   console.log('filtered', filtered);
  // }, [banklists, bankIdFrom]);

  //without company validation
  useEffect(() => {
    const filtered = banklists?.filter(
      (c) => c?.value !== parseInt(bankIdFrom),
    );
    setBankToOptions(filtered);

    console.log("Filtered Banks:", filtered);
  }, [banklists, bankIdFrom]);

  if (readLoading) return <Loading />;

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
      <div>
        <Card
          title="Update Bank Transfer Info"
          className={transferFormCardClass}
          titleClass={transferFormTitleClass}
        >
          <div>
            <div className="conten-box">
              <form onSubmit={handleUpdate}>
                <div>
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
                    isEdit
                  />
                </div>
                <div className="my-2 flex justify-end">
                  <Button
                    text={"update"}
                    isLoading={uLoading}
                    disabled={uLoading}
                    className={transferFormActionClass}
                    type="submit"
                  />
                </div>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default BankTransferUpdate;
