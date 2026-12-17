import { useEffect, useState } from "react";
import BankListFormModal from "./BankListFormModal";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import BankListService from "@/services/BankListService";
import CompanyService from "@/services/CompanyService";
import { toast } from "react-toastify";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateBankListModal = ({
  details,
  onSuccess,
  onOpen,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;

  // Supplementary form states
  const [companies, setCompanies] = useState([]);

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

  useEffect(() => {
    if (details) {
      setBankName(details.bankName || "");
      setBankBranch(details.bankBranch || "");
      setAccountHolder(details.accountHolder || "");
      setAccountNo(details.accountNo || "");
      setRoutingNo(details.routingNo || "");
      setIsMobileBanking(
        details.isMobileBanking?.toLowerCase() === "yes" || false,
      );
      setIsCash(details.isCash?.toLowerCase() === "yes" || false); // here
      setContactNo(details.contactNo || "");
      setBankAddress(details.bankAddress || "");
      setOpeningBalance(details.openingBalance || "");
      setBankaAccountType(details.bankaAccountType || "");
      setCompanyId(details.company?.id || "");
      setShortName(details.shortName || "");
      setCrBy(details.crBy || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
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
      const svc = new BankListService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Bank List updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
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

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <>
      {!hideTrigger && (
        <Tooltip
          content="Update"
          placement="top"
          arrow
          animation="shift-away"
          theme="warning"
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="action-btn bg-warning-600 btn-warning"
          >
            <Icon icon="heroicons:pencil-square" />
          </button>
        </Tooltip>
      )}
      <BankListFormModal
        title="Update Bank List"
        actionLabel="Update"
        open={open}
        setOpen={setOpen}
        hideTrigger
        onConfirm={onConfirm}
        loading={loading}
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
    </>
  );
};

export default UpdateBankListModal;
