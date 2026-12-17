import React, { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Card from "@/old/components/ui/Card.jsx";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import { IoStopwatchOutline } from "react-icons/io5";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { v4 as uuidv4 } from "uuid"; // Import UUID
import CompanyService from "@/services/CompanyService.js";
import DealerService from "@/services/DealerService.js";
import BankListService from "@/services/BankListService.js";
import EmployeeService from "@/services/EmployeeService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch, useSelector } from "react-redux";
import PaymentTypeService from "@/services/PaymentTypeService.js";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService.js";
import TrImageService from "@/services/TrImageService.js";
import Select2 from "react-select";
import { BiSolidTrash } from "react-icons/bi";
import PaymentReceiveHistory from "@/old/components/encaps/payment-receives/PaymentReceiveHistory.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";
// import ScmVendorService from "@/services/ScmVendorService.js";
const PaymentPayableForm = () => {
  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [receiverOptions, setReceiverOptions] = useState([]);
  const [receiverOption, setReceiverOption] = useState([]);
  const [feedDealers, setFeedDealers] = useState([]);
  const [eggDealears, setEggDealears] = useState([]);
  const [lbDealers, setLbDealers] = useState([]);
  const [cullBirdDealers, setCullBirdDealers] = useState([]);
  const [fzDealers, setFzDealers] = useState([]);
  const [wsDealers, setWsDealers] = useState([]);

  const [auths, setAuths] = useState([]);
  const [auth, setAuth] = useState(null);

  // UX States
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);

  const loggedEmployeeId =
    user?.employeeId ?? user?.employee_id ?? user?.employee?.id ?? null;

  // Form Flow States
  const [flow, setFlow] = useState("");

  const [companyId, setCompanyId] = useState("");
  const [chartOfHeadId, setChartOfHeadId] = useState(1);
  const [paidDate, setPaidDate] = useState("");
  const [paidType, setPaidType] = useState("");
  const [paymentTypeOptions, setPaymentTypeOptions] = useState([]);
  const [paymentForOptions, setPaymentForOptions] = useState([]);
  const [paymentType, setPaymentType] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [paymentFor, setPaymentFor] = useState("");
  const [createdBy, setCrBy] = useState("");
  const [modifiedBy, setModifiedBy] = useState("");
  const [deletedBy, setDeleteBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [trxId, setTransactionId] = useState("0");
  const [status, setStatus] = useState("");
  const [voucherNo, setVoucher] = useState("");
  const [receiver, setReceiver] = useState("");
  const [receiverType, setReceiverType] = useState("");
  const [invoiceType, setInvoiceType] = useState("");
  const [receivedTo, setReceivedTo] = useState("");
  const [checkNo, setCheckNo] = useState("");
  const [checkDate, setCheckDate] = useState("");
  const [ref, setRef] = useState("0");
  const [paymentConcern, setPaymentConcern] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [invoices, setInvoices] = useState([]);
  const [payloadData, setPayloadData] = useState([]);
  const [bankLists, setBankLists] = useState([]);
  const [receiverBalance, setReceiverBalance] = useState(0);

  const [vendorLedgers, setVendorLedgers] = useState([]);
  const [vendorLoading, setVendorLoading] = useState(false);

  const [paymentImage, setPaymentImage] = useState(null);

  //
  const PAYMENT_CONCERN_PREFIX = "Payment Concern By: ";

  const navigate = useNavigate();

  console.log("payloadData", payloadData);
  console.log("paymentTypeOptions", paymentTypeOptions);
  // console.log('companyId', companyId);
  // console.log('paymentMode', paymentMode);

  // Helper data fetching
  async function getSupplements() {
    try {
      const authData = await new EmployeeService().getSalesEmpList();
      const comData = await new CompanyService().getAll();
      const dealerData = await new DealerService().getDealList();
      const eggDealerData = await new DealerService().getEggDealList();
      const feedDealerData = await new DealerService().getFeedDealList();
      const salesPersonData = await new EmployeeService().getSalesEmpList();
      const data = await new BankListService().getAll();
      const paymentType = await new PaymentTypeService().getAll();
      const fzDealerData = await new DealerService().getFertilizerDealList();
      // const lbDealerData = await new DealerService().getLiveBirdDealList();
      const lbDealerData = await new DealerService().getLiveBirdDealList(2);
      const cullBirdDealerData = await new DealerService().getLiveBirdDealList(
        3,
      );
      const wsDealerData = await new DealerService().getWastageDealList();

      console.log("eggDealerData", eggDealerData);

      console.log("feedDealerData", feedDealerData);
      // console.log('Dealer Data:', dealerData);
      // console.log('Sales Person Data:', salesPersonData);
      // setPaymentType(data);
      const paymentForOptions = paymentType?.map((item) => ({
        label: item?.name,
        value: item?.id,
      }));

      setPaymentForOptions(paymentForOptions);

      setBankLists(data);
      console.log("banklists", data);

      const authB = authData?.map((aut) => ({
        label: aut?.employeeName,
        value: aut?.employeeId,
      }));

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const deals = dealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const eggDeals = eggDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const feedDeals = feedDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const fzDeals = fzDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const lbDeals = lbDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const cullBirdDeals = cullBirdDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const wsDeals = wsDealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const salesPersons = salesPersonData?.map((ban) => ({
        label: ban?.employeeName,
        value: ban?.employeeId,
      }));

      setCompanies(coms);
      setAuths(authB);
      setEmployees(salesPersons);
      setDealers(deals);
      setEggDealears(eggDeals);
      setFeedDealers(feedDeals);
      setFzDealers(fzDeals);
      setLbDealers(lbDeals);
      setCullBirdDealers(cullBirdDeals);
      setWsDealers(wsDeals);
      // setBanks(bans);
    } catch (err) {
      console.log(err);
    }
  }

  // console.log('Receiver Type:', paidType);
  // console.log('Dealers:', dealers);
  // console.log('Employees:', employees);

  // const getVendorLedgers = async () => {
  //   setVendorLoading(true);

  //   try {
  //     const ledgerData =
  //       await new PaymentPayableInfoService().getVendorLedgers();

  //     const vendorOptions = ledgerData?.map((item) => ({
  //       label: `${item?.code || "N/A"} - ${item?.name || "N/A"}`,

  //       value: item?.partyId,

  //       ledgerId: item?.id,
  //       partyId: item?.partyId,
  //       vendorCode: item?.code,
  //       vendorName: item?.name,
  //       currentBalance: item?.current_balance ?? 0,

  //       originalData: item,
  //     }));

  //     setVendorLedgers(vendorOptions || []);
  //   } catch (error) {
  //     console.error("Vendor ledger load error:", error);

  //     setVendorLedgers([]);

  //     toast.error("Failed to load vendor ledger list.");
  //   } finally {
  //     setVendorLoading(false);
  //   }
  // };

  const getVendorLedgers = async () => {
  setVendorLoading(true);

  try {
    const ledgerData =
      await new PaymentPayableInfoService().getVendorLedgers();

    const vendorOptions = (Array.isArray(ledgerData) ? ledgerData : [])
      .map((item) => ({
        //label: `${item?.code || "N/A"} - ${item?.name || "N/A"}`,
        label: item?.name || "N/A",   
        value: item?.partyId,

        ledgerId: item?.id,
        partyId: item?.partyId,
        vendorCode: item?.code,
        vendorName: item?.name,
        currentBalance: item?.current_balance ?? 0,

        // NEW: Company ID
        companyId: item?.company_id ?? null,

        originalData: item,
      }));

    setVendorLedgers(vendorOptions);
  } catch (error) {
    console.error("Vendor ledger load error:", error);

    setVendorLedgers([]);

    toast.error("Failed to load vendor ledger list.");
  } finally {
    setVendorLoading(false);
  }
};

  useEffect(() => {
    if (String(paidType) !== "3") {
      return;
    }

    getVendorLedgers();
  }, [paidType]);

  //
  useEffect(() => {
    if (!loggedEmployeeId || auths.length === 0) {
      return;
    }

    const matchedEmployee = auths.find(
      (item) => Number(item.value) === Number(loggedEmployeeId),
    );

    if (matchedEmployee) {
      setAuth(matchedEmployee);
      setPaymentConcern(Number(matchedEmployee.value));
    }
  }, [auths, loggedEmployeeId]);
  //

  const cashPaymentMethod = [
    { label: "Head Office Cash", value: "Head Office Cash" },
    { label: "Farm Cash", value: "Farm Cash" },
  ];

  console.log("paymentTypeOptions", paymentTypeOptions);

  //without company validation
  // useEffect(() => {
  //   let lists = bankLists;

  //   // Filter based on payment mode
  //   if (paymentMode === "Mobile Banking") {
  //     lists = lists.filter((list) => list.isMobileBanking === "Yes");
  //     console.log("Mobile Banking hit");
  //   } else if (paymentMode === "Cash") {
  //     lists = lists.filter((list) => list?.isCash === "Yes");
  //     console.log("Cash hit");
  //   } else if (paymentMode !== "Mobile Banking" && paymentMode !== "Cash") {
  //     lists = lists.filter((list) => list.isMobileBanking === "No");
  //     console.log("Not Mobile Banking hit");
  //   }

  //   // Map the filtered list to options
  //   const listOptions = lists.map((item) => ({
  //     label: item?.shortName,
  //     value: item?.id,
  //   }));

  //   setPaymentTypeOptions(listOptions);
  //   console.log("Filtered lists:", lists);
  // }, [paymentMode, bankLists]);

  useEffect(() => {
    let lists = Array.isArray(bankLists) ? [...bankLists] : [];

    if (!paymentMode) {
      setPaymentTypeOptions([]);
      setPaymentType("");
      return;
    }

    // Cash - old behaviour
    if (paymentMode === "Cash") {
      lists = lists.filter((list) => list?.isCash === "Yes");
    }

    // Mobile Banking - old behaviour
    else if (paymentMode === "Mobile Banking") {
      lists = lists.filter((list) => list?.isMobileBanking === "Yes");
    }

    // Other payment modes => company wise bank
    else {
      if (!companyId) {
        setPaymentTypeOptions([]);
        setPaymentType("");
        return;
      }

      lists = lists.filter((list) => {
        const bankCompanyId =
          list?.companyId ?? list?.company_id ?? list?.company?.id ?? null;

        return (
          Number(bankCompanyId) === Number(companyId) &&
          list?.isMobileBanking === "No" &&
          list?.isCash !== "Yes"
        );
      });
    }

    const listOptions = lists.map((item) => ({
      label: item?.shortName || item?.bankName || item?.name || "N/A",

      value: item?.id,
    }));

    setPaymentTypeOptions(listOptions);

    setPaymentType((currentPaymentType) => {
      const stillExists = listOptions.some(
        (item) => String(item.value) === String(currentPaymentType),
      );

      return stillExists ? currentPaymentType : "";
    });
  }, [paymentMode, companyId, bankLists]);

  useEffect(() => {
    const handleBank = async () => {
      // const bankData = await new BankListService().getAll();
      const bankData = await new BankListService().getBankList();

      const mobileBankingList = bankData.filter(
        (bank) => bank.isMobileBanking === "Yes",
      );

      const normalBankList = bankData.filter(
        (bank) =>
          bank.isMobileBanking === "No" && bank.accountHolder !== "Cash",
      );

      if (paymentMode === "Mobile Banking") {
        const bankLists = mobileBankingList?.map((ban) => ({
          label: ban?.shortName,
          value: ban?.id,
        }));
        setBanks(bankLists);
      } else if (
        paymentMode === "Online Banking" ||
        paymentMode === "Online Transfer" ||
        paymentMode === "Pay Order" ||
        paymentMode === "Check" ||
        paymentMode === "DD" ||
        paymentMode === "TT"
      ) {
        const bankLists = normalBankList?.map((ban) => ({
          label: ban?.shortName,
          value: ban?.id,
        }));
        setBanks(bankLists);
      } else if (paymentMode === "Cash") {
        const bankLists = cashPaymentMethod?.map((ban) => ({
          label: ban?.label,
          value: ban?.value,
        }));
        setBanks(bankLists);
      } else {
        setBanks([]); // Reset banks if no valid payment mode
      }
    };
    handleBank();
  }, [paymentMode]);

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

  //
  useEffect(() => {
    // Fetch the next PRI ID when the component loads
    const fetchNextVouNo = async () => {
      try {
        const nextVouNo =
          await new PaymentPayableInfoService().autoGeneratePayVouNo();
        if (nextVouNo) {
          setVoucher(nextVouNo);
        }
      } catch (error) {
        console.error("Error fetching next BTR ID:", error);
      }
    };

    fetchNextVouNo();
  }, []);
  //

  //
  const handlePaymentImageChange = (e) => {
    const file = e.target.files?.[0] || null;

    if (!file) {
      setPaymentImage(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, JPEG, PNG and WEBP images are allowed.");

      e.target.value = "";
      setPaymentImage(null);
      return;
    }

    if (file.size > maxSize) {
      toast.error("Image size must be 10 MB or less.");

      e.target.value = "";
      setPaymentImage(null);
      return;
    }

    setPaymentImage(file);
  };
  //

  // const handleCreate = async (e) => {
  //   e.preventDefault();

  //   if (payloadData.length === 0) {
  //     toast.error("Please add at least one payment receive entry.");
  //     return;
  //   }

  //   setLoading(true);

  //   try {
  //     setSuccess("");
  //     setError("");
  //     setValMsgs({});

  //     // Ensure that chartOfHeadId has a default value for all entries
  //     const updatedPayloadData = payloadData.map((entry) => ({
  //       ...entry,
  //       chartOfHeadId: entry.chartOfHeadId || "default-chart-of-head-id", // Replace with a valid default value
  //     }));

  //     // Construct the payload with the array of updated payloadData
  //     const payload = {
  //       payments: updatedPayloadData,
  //     };

  //     console.log("Payload being sent:", payload);

  //     const data = await new PaymentPayableInfoService().create(payload);

  //     const msg = "Payment Paid added successfully!";
  //     setSuccess(msg);
  //     toast.success(msg);
  //     navigate("/old-accounts/pp-infos");

  //     // Reset form fields and payload data
  //     resetFormFields();
  //     setPayloadData([]);
  //   } catch (err) {
  //     console.log(err);
  //     setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
  //     setValMsgs(err?.response?.data?.errors);
  //     toast.error("Failed to add Payment Paid");
  //   }
  //   setLoading(false);
  // };

  const handleCreate = async (e) => {
    e.preventDefault();

    if (payloadData.length === 0) {
      toast.error("Please add at least one payment receive entry.");
      return;
    }

    setLoading(true);

    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      // Existing code same
      const updatedPayloadData = payloadData.map((entry) => ({
        ...entry,
        chartOfHeadId: entry.chartOfHeadId || "default-chart-of-head-id",
      }));

      const payload = {
        payments: updatedPayloadData,
      };

      console.log("Payload being sent:", payload);

      // ============================================
      // 1. First create Payment Payable
      // ============================================
      const data = await new PaymentPayableInfoService().create(payload);

      console.log("Payment Payable create response:", data);

      /*
       * Backend Payment Payable store returns
       * created Payment Payable records.
       *
       * Support multiple possible Service response shapes.
       */
      const createdPayments = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.data?.data)
            ? data.data.data
            : [];

      const firstCreatedPayment = createdPayments[0] || null;

      // ============================================
      // 2. Save image to tr_images
      // ============================================
      if (paymentImage) {
        const paymentPayableId =
          firstCreatedPayment?.id ??
          firstCreatedPayment?.paymentPayableId ??
          null;

        const paymentVoucherNo =
          firstCreatedPayment?.voucherNo ??
          updatedPayloadData[0]?.voucherNo ??
          "";

        const paymentDate =
          firstCreatedPayment?.paidDate ??
          updatedPayloadData[0]?.paidDate ??
          "";

        if (paymentPayableId) {
          try {
            const imageFormData = new FormData();

            imageFormData.append("trType", "Payment Payable");

            imageFormData.append("trId", String(paymentPayableId));

            imageFormData.append("trfId", paymentVoucherNo);

            imageFormData.append("image", paymentImage);

            if (paymentDate) {
              imageFormData.append("date", paymentDate);
            }

            imageFormData.append("status", "pending");

            await new TrImageService().store(imageFormData);

            console.log("Payment Payable image uploaded successfully.");
          } catch (imageErr) {
            console.error("Payment Payable image upload failed:", imageErr);

            toast.warning("Payment Payable saved, but image upload failed.");
          }
        } else {
          console.error("Payment Payable primary ID not found:", data);

          toast.warning(
            "Payment Payable saved, but image was not uploaded because primary ID was not found.",
          );
        }
      }

      // ============================================
      // Existing success
      // ============================================
      const msg = "Payment Paid added successfully!";

      setSuccess(msg);
      toast.success(msg);

      resetFormFields();
      setPayloadData([]);
      setPaymentImage(null);

      navigate("/old-accounts/pp-infos");
    } catch (err) {
      console.log(err);

      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));

      setValMsgs(err?.response?.data?.errors);

      toast.error("Failed to add Payment Paid");
    }

    setLoading(false);
  };

  const resetFormFields = () => {
    // Reset all input fields
    setCompanyId("");
    setChartOfHeadId(1); // Default value or reset
    setAmount("");
    setPaidDate("");
    setPaidType("");
    setPaymentType("");
    setPaymentMode("");
    setPaymentFor("");
    setNote("");
    setAppBy("");
    setReceiver("");
    setReceiverType("");
    setInvoiceType("");
    setReceivedTo("");
    setCheckNo("");
    setCheckDate("");
    setRef("0");
    // setAuth(null);
    setTransactionId("0");

    // Reset dependent dropdowns and lists
    setPaymentTypeOptions([]); // Clear payment type options
    setReceiverOptions([]); // Clear receiver options

    // Reset other states
    setSelectedInvoices([]); // Clear selected invoices
    setReceiverBalance(0); // Reset receiver balance to zero
    setSuccess(""); // Clear success messages
    setError(""); // Clear error messages
    setValMsgs({}); // Clear validation messages
  };

  const [selectedInvoices, setSelectedInvoices] = useState([]);

  console.log("selectedInvoices", selectedInvoices);

  const employeeOptions = [
    { label: "EM000-Akash Molla", value: "EM000-Akash Molla" },
    { label: "EM100-Bkash Shekh", value: "EM100-Bkash Shekh" },
    { label: "EM200-Ayis Poddar", value: "EM200-Ayis Poddar" },
  ];

  const vendorOptions = [
    { label: "VN001-Jane Doe", value: "VN001-Jane Doe" },
    { label: "VN002-John Smith", value: "VN002-John Smith" },
    { label: "VN003-Alice Brown", value: "VN003-Alice Brown" },
  ];

  // useEffect(() => {
  //   console.log("useEffect triggered, paidType:", paidType);
  //
  //   //   if (paidType === '1' && dealers.length > 0) {
  //   //     setReceiverOptions(dealers);
  //   //   } else if (paidType === '2' && employees.length > 0) {
  //   //     setReceiverOptions(employees);
  //   //   } else {
  //   //     setReceiverOptions([]);
  //   //   }
  //
  //   //   console.log('Receiver Options:', receiverOptions);
  //   // }, [paidType, employees, dealers]);
  //
  //   if (paidType === "1") {
  //     if (receivedTo == 5) {
  //       setReceiverOptions(eggDealears);
  //     } else if (receivedTo == 1) {
  //       setReceiverOptions(feedDealers);
  //     } else {
  //       setReceiverOptions(dealers);
  //     }
  //   } else if (paidType === "2" && employees.length > 0) {
  //     setReceiverOptions(employees);
  //   } else {
  //     setReceiverOptions([]);
  //   }
  //
  //   console.log("Receiver Options:", receiverOptions);
  // }, [paidType, employees, dealers, receivedTo, lbDealers, wsDealers, cullBirdDealers,fzDealers]);

  useEffect(() => {
    console.log("Receiver Type:", paidType);

    /*
     * Receive From Dealer
     */
    if (String(paidType) === "1") {
      switch (Number(receivedTo)) {
        case 3:
          setReceiverOptions(lbDealers);
          break;

        case 4:
          setReceiverOptions(cullBirdDealers);
          break;

        case 5:
          setReceiverOptions(eggDealears);
          break;

        case 1:
        case 2:
          setReceiverOptions(feedDealers);
          break;

        case 7:
          setReceiverOptions(fzDealers);
          break;

        case 11:
          setReceiverOptions(wsDealers);
          break;

        default:
          setReceiverOptions(dealers);
          break;
      }

      return;
    }

    /*
     * Receive From Employee
     */
    if (String(paidType) === "2") {
      setReceiverOptions(employees);
      return;
    }

    /*
     * Receive From Vendor
     */
    // if (String(paidType) === "3") {
    //   setReceiverOptions(vendorLedgers);
    //   return;
    // }

    if (String(paidType) === "3") {
      if (!companyId) {
        setReceiverOptions([]);
        return;
      }

      const companyVendors = vendorLedgers.filter(
        (item) =>
          item.companyId != null &&
          Number(item.companyId) === Number(companyId)
      );

      setReceiverOptions(companyVendors);
      return;
    }

    setReceiverOptions([]);
  }, [
    paidType,
    receivedTo,
    companyId,
    employees,
    dealers,
    eggDealears,
    feedDealers,
    fzDealers,
    lbDealers,
    cullBirdDealers,
    wsDealers,
    vendorLedgers,
   
  ]);

  const handleReceiverTypeChange = (e) => {
    const selectedType = e.target.value;

    setPaidType(selectedType);

    setReceiver("");
    setReceiverOption(null);
    setReceiverOptions([]);
    setReceiverBalance(0);
  };

  // Define payment types for each mode
  const paymentTypeOptionsMap = {
    Cash: [
      { label: "Head Office Cash", value: "Head Office Cash" },
      { label: "Farm Cash", value: "Farm Cash" },
    ],
    "Online Banking": [
      { label: "Janata-004reudj", value: "Janata-004reudj" },
      { label: "Rupali-004reudj", value: "Rupali-004reudj" },
      { label: "Sonali-004reudj", value: "Sonali-004reudj" },
    ],
    "Online Transfer": [
      { label: "Janata-004reudj", value: "Janata-004reudj" },
      { label: "Rupali-004reudj", value: "Rupali-004reudj" },
      { label: "Sonali-004reudj", value: "Sonali-004reudj" },
    ],
    "Mobile Banking": [
      { label: "Bkash", value: "Bkash" },
      { label: "Nagod", value: "Nagod" },
    ],
    "Pay Order": [
      { label: "Pay Order No", value: "Pay Order No" }, // Adjust as needed
    ],
    Check: [
      { label: "Check No", value: "Check No" }, // Adjust as needed
    ],
    DD: [
      { label: "DD No", value: "DD No" }, // Adjust as needed
    ],
    TT: [
      { label: "TT No", value: "TT No" }, // Adjust as needed
    ],
  };

  // Set paymentType options based on selected payment mode
  // const paymentTypeOptions = paymentMode
  //   ? paymentTypeOptionsMap[paymentMode]
  //   : [];

  useEffect(() => {
    const getSalesInvoiceData = async () => {
      if (receiver) {
        const invoiceData = await new BankListService().getSalesInvoiceData(
          receiver,
        );
        setInvoices(invoiceData.data);
        console.log("Invoice Data:", invoiceData);
      }
    };

    if (paidType === "1" || paidType === "2") {
      getSalesInvoiceData();
    }
  }, [receiver, paidType]);

  // SL (Serial Number) column renderer
  const serialNumberBodyTemplate = (rowData, options) => {
    return options.rowIndex + 1; // Generate serial number based on rowIndex
  };

  // Update the total amount whenever selectedInvoices changes
  useEffect(() => {
    const total = selectedInvoices.reduce(
      (sum, invoice) => sum + parseFloat(invoice.totalAmount || 0),
      0,
    );
    setAmount(total);
  }, [selectedInvoices]);

  function calculateUpdatedVouNo(voucherNo) {
    // Extract the prefix (non-numeric part)
    const prefix = voucherNo.match(/[^\d]+/)[0]; // Extract non-numeric part (e.g., "PPI")

    // Extract the numeric part and convert it to a number
    const numberPart = parseInt(voucherNo.match(/\d+$/)[0], 10);

    // Increment the numeric part by 1
    const updatedNumber = numberPart + 1;

    // Return the updated ID
    return prefix + updatedNumber;
  }

  function calculateMinusUpdatedVouNo(voucherNo) {
    // Extract the prefix (non-numeric part)
    const prefix = voucherNo.match(/[^\d]+/)[0]; // Extract non-numeric part (e.g., "PPI")

    // Extract the numeric part and convert it to a number
    const numberPart = parseInt(voucherNo.match(/\d+$/)[0], 10);

    // Increment the numeric part by 1
    const updatedNumber = numberPart - 1;

    // Return the updated ID
    return prefix + updatedNumber;
  }

  const handleAddReceiveData = () => {
    const paymentModeMapping = {
      Cash: 1,
      "Online Banking": 2,
      "Online Transfer": 3,
      "Mobile Banking": 4,
      "Pay Order": 5,
      Check: 6,
      DD: 7,
      TT: 8,
    };

    if (
      !paidType ||
      !receiver ||
      !paymentMode ||
      ([
        "Online Banking",
        "Online Transfer",
        "Mobile Banking",
        "Pay Order",
        "DD",
        "TT",
      ].includes(paymentMode) &&
        !trxId) ||
      (["Check"].includes(paymentMode) && (!checkNo || !checkDate)) ||
      !ref ||
      !amount ||
      !paidDate ||
      !companyId ||
      !invoiceType ||
      !paymentType ||
      !note ||
      !receivedTo
    ) {
      toast.error("Please fill in all required fields before adding.");
      return;
    }

    // const newEntry = {
    //   sl: payloadData.length + 1,
    //   voucherNo: calculateMinusUpdatedVouNo(updatedVoucherNo),
    //   companyId: Number(companyId),
    //   //voucherNo: Number(voucherNo),
    //   paidType: Number(paidType), // Updated
    //   // chartOfHeadId: Number(chartOfHeadId),
    //   payableId: Number(receiver),
    //   amount: parseFloat(amount),
    //   paidDate: paidDate, // Updated
    //   paymentType: Number(paymentType),
    //   paymentMode: paymentModeMapping[paymentMode] || null,
    //   paymentFor: Number(receivedTo),
    //   note,
    //   invoiceType: Number(invoiceType),
    //   checkNo: checkNo || '',
    //   checkDate: checkDate || '',
    //   trxId: trxId || 'NA',
    //   ref: ref || 'NA',
    // };

    //

    // Generate voucher numbers
    const updatedVoucherNo = calculateUpdatedVouNo(voucherNo);
    setVoucher(updatedVoucherNo);

    // Prepare data for adding to the payload
    const newEntry = {
      sl: payloadData.length + 1,
      voucherNo: calculateMinusUpdatedVouNo(updatedVoucherNo),
      paidType: Number(paidType),
      payableId: Number(receiver),
      companyId: Number(companyId),
      chartOfHeadId,
      paidDate,
      invoiceType: Number(invoiceType),
      paymentFor: Number(receivedTo),
      paymentMode: paymentModeMapping[paymentMode] || null, // Map to integer
      paymentType: Number(paymentType) || 1, // Default paymentType to 1 if not selected
      checkNo: ["Pay Order", "Check", "DD", "TT"].includes(paymentMode)
        ? checkNo
        : "",
      checkDate: ["Pay Order", "Check", "DD", "TT"].includes(paymentMode)
        ? checkDate
        : "",
      ref: ref || "",
      amount,
      totalAmount: amount,
      note,
      paymentConcern: auth?.value ? Number(auth.value) : null,
      sale_order: selectedInvoices.map((data) => ({
        id: data.id,
        saleInvoiceId: data.saleId,
        totalAmount: data.totalAmount,
        dueAmount: data.dueAmount || 0,
      })),
      // paymentTypeName:
      // banks.find((item) => item.value === paymentType)?.label || '',
      trxId: trxId || "0",
      receiverName:
        receiverOptions.find((item) => item.value == Number(receiver))?.label ||
        "", //only for show
      paymentForName:
        paymentForOptions.find((item) => item.value == Number(receivedTo))
          ?.label || "", //only for show
      receiverTypeName:
        paidType == "1"
          ? "Dealer"
          : paidType == "2"
            ? "Employee"
            : paidType == "3"
              ? "Vendor"
              : "", //only for show
      invoiceTypeName:
        Number(invoiceType) == 1
          ? "With Voucher"
          : Number(invoiceType) == 2
            ? "Without Voucher"
            : "", //only for show
      paymentModeName: paymentMode,
      paymentTypeName:
        paymentTypeOptions.find((item) => item.value == Number(paymentType))
          ?.label || "",
    };

    //
    setPayloadData([...payloadData, newEntry]);
    toast.success("Payment paid entry added.");
    resetFormFields();
  };

  console.log("payload datatatatata", payloadData);

  const removePayloadItem = (sl) => {
    setPayloadData(payloadData.filter((item) => item.sl !== sl));
    toast.info("Payment receive entry removed.");
  };

  useEffect(() => {
    if (paidType == 1 && receiver) {
      const fetchDealerBalance = async () => {
        const balanceData = await new DealerService().getDealerBalance(
          receiver,
        );
        console.log("balanceData", balanceData);
        setReceiverBalance(balanceData?.balance);
      };
      fetchDealerBalance();
    } else {
      setReceiverBalance(0);
    }
  }, [paidType, receiver]);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/old-accounts/pp-infos">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <Card title="Create Payment Payable">
        <div className="flex flex-col items-start gap-4 lg:flex-row">
          <div className="flex w-full flex-col gap-1 lg:w-[75%]">
            <div className="flex flex-col gap-4 rounded-lg border border-gray-400 p-5 dark:border-blue-500">
              <div className="flex w-full flex-wrap items-start gap-4">
                <div className="min-w-[150px] flex-1">
                  <label className="form-label mb-0">Voucher No</label>
                  <input
                    type="text"
                    value={voucherNo}
                    disabled={true}
                    placeholder="Voucher No"
                    className="mt-2 w-full rounded border border-gray-300 bg-gray-800 px-2 py-1.5 text-white disabled:cursor-not-allowed disabled:bg-gray-700 disabled:opacity-50"
                  />
                </div>
                <div className="min-w-[150px] flex-1">
                  <Textinput
                    label="Voucher Date"
                    placeholder="Enter Date"
                    type="date"
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div className="min-w-[200px] flex-1">
                  <Select
                    label="Company"
                    placeholder="Select Company Name"
                    options={companies}
                    value={companyId}
                    //onChange={(e) => setCompanyId(e.target.value)}
                    // onChange={(e) => {
                    //   setCompanyId(e.target.value);
                    //   setPaymentType("");
                    // }}
                    onChange={(e) => {
                      const newCompanyId = e.target.value;

                      setCompanyId(newCompanyId);
                      setPaymentType("");

                      if (String(paidType) === "3") {
                        setReceiver("");
                        setReceiverOption(null);
                        setReceiverBalance(0);
                        setSelectedInvoices([]);
                      }
                    }}
                  />
                </div>
                {/* <div className="min-w-[200px] flex-1">
                  <Select
                    label="Payment For"
                    placeholder="Select Payment For"
                    options={paymentForOptions}
                    value={receivedTo}
                    onChange={(e) => setReceivedTo(e.target.value)}
                  />
                </div> */}
                <div className="min-w-[200px] flex-1">
                  <label className="form-label">Payment For</label>

                  <div className="mt-2">
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Payment For"
                      options={paymentForOptions}
                      value={
                        paymentForOptions.find(
                          (item) => String(item.value) === String(receivedTo),
                        ) || null
                      }
                      onChange={(selectedOption) => {
                        setReceivedTo(selectedOption?.value || "");
                      }}
                      isClearable
                      isSearchable
                      noOptionsMessage={() => "No Payment For found"}
                    />
                  </div>
                </div>
              </div>
              <div className="flex w-full flex-wrap items-start gap-4">
                <div className="min-w-[200px] flex-1">
                  <Select
                    label="Payment Receiver Type"
                    placeholder="Select Receiver Type"
                    options={[
                      {
                        label: "Receive From Dealer",
                        value: 1,
                      },
                      {
                        label: "Receive From Employee",
                        value: 2,
                      },
                      {
                        label: "Receive From Vendor",
                        value: 3,
                      },
                    ]}
                    value={paidType}
                    onChange={handleReceiverTypeChange}
                  />
                </div>
                <div className="min-w-[200px] flex-1">
                  {/* <Select
                    label='Select Receiver'
                    placeholder='Select Receiver'
                    options={receiverOptions}
                    value={receiver}
                    onChange={(e) => setReceiver(e.target.value)}
                    disabled={!paidType}
                  /> */}
                  <label className="form-label">Select Receiver</label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={receiverOptions}
                    value={receiverOption}
                    onChange={(selectedOption) => {
                      console.log("Selected Receiver:", selectedOption);

                      setReceiverOption(selectedOption);

                      setReceiver(selectedOption?.value || "");
                    }}
                    placeholder={
                      String(paidType) === "3" && vendorLoading
                        ? "Loading vendors..."
                        : "Select Receiver"
                    }
                    isLoading={String(paidType) === "3" && vendorLoading}
                    isDisabled={
                      !paidType || (String(paidType) === "3" && vendorLoading)
                    }
                    isClearable
                    isSearchable
                    noOptionsMessage={() => {
                      if (String(paidType) === "3" && vendorLoading) {
                        return "Loading vendors...";
                      }

                      if (String(paidType) === "3") {
                        return "No active vendor found";
                      }

                      return "No receiver found";
                    }}
                  />
                </div>
                <div className="flex-grow-0">
                  <p className="mb-3 text-sm">Balance</p>
                  <p
                    className={`font-bold ${
                      receiverBalance && receiverBalance.startsWith("-")
                        ? "text-red-500"
                        : "text-green-500"
                    }`}
                  >
                    ৳ {receiverBalance ? receiverBalance : 0}
                  </p>
                </div>
              </div>
              <div className="flex w-full flex-wrap items-start gap-4">
                <div className="min-w-[200px] flex-1">
                  <Select
                    disabled={
                      paidType === "Receive From Employee" ||
                      !paidType ||
                      !receiver
                    }
                    label="Invoice Type"
                    placeholder="Select Invoice Type"
                    options={[
                      {
                        label: "Invoice With Voucher",
                        value: 1,
                      },
                      {
                        label: "Invoice Without Voucher",
                        value: 2,
                      },
                    ]}
                    value={invoiceType}
                    onChange={(e) => setInvoiceType(Number(e.target.value))}
                  />
                </div>

                {/* <div className="min-w-[200px] flex-1">
                  <Select
                    label="Payment Mode"
                    placeholder="Select Payment Mode"
                    options={[
                      { label: "Cash", value: "Cash" },
                      { label: "Online Banking", value: "Online Banking" },
                      { label: "Online Transfer", value: "Online Transfer" },
                      { label: "Mobile Banking", value: "Mobile Banking" },
                      { label: "Pay Order", value: "Pay Order" },
                      { label: "Check", value: "Check" },
                      { label: "DD", value: "DD" },
                      { label: "TT", value: "TT" },
                    ]}
                    value={paymentMode}
                    onChange={(e) => {
                      setPaymentMode(e.target.value);
                      // Reset dependent fields based on payment mode
                      if (e.target.value === "Cash") {
                        setCheckNo("");
                        setCheckDate("");
                        setTransactionId("");
                      } else if (
                        e.target.value === "Online Banking" ||
                        e.target.value === "Online Transfer" ||
                        e.target.value === "Mobile Banking"
                      ) {
                        setCheckNo("");
                        setCheckDate("");
                      } else if (
                        e.target.value === "Pay Order" ||
                        e.target.value === "Check" ||
                        e.target.value === "DD" ||
                        e.target.value === "TT"
                      ) {
                        setTransactionId("");
                      }
                      setPaymentType(""); // Reset payment type when mode changes
                    }}
                  />
                </div> */}
                <div className="min-w-[200px] flex-1">
                  <label className="form-label">Payment Mode</label>

                  <div className="mt-2">
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Payment Mode"
                      options={[
                        { label: "Cash", value: "Cash" },
                        { label: "Online Banking", value: "Online Banking" },
                        { label: "Online Transfer", value: "Online Transfer" },
                        { label: "Mobile Banking", value: "Mobile Banking" },
                        { label: "Pay Order", value: "Pay Order" },
                        { label: "Check", value: "Check" },
                        { label: "DD", value: "DD" },
                        { label: "TT", value: "TT" },
                      ]}
                      value={
                        paymentMode
                          ? {
                              label: paymentMode,
                              value: paymentMode,
                            }
                          : null
                      }
                      onChange={(selectedOption) => {
                        const selectedValue = selectedOption?.value || "";

                        setPaymentMode(selectedValue);

                        // Reset dependent fields based on payment mode
                        if (selectedValue === "Cash") {
                          setCheckNo("");
                          setCheckDate("");
                          setTransactionId("");
                        } else if (
                          selectedValue === "Online Banking" ||
                          selectedValue === "Online Transfer" ||
                          selectedValue === "Mobile Banking"
                        ) {
                          setCheckNo("");
                          setCheckDate("");
                        } else if (
                          selectedValue === "Pay Order" ||
                          selectedValue === "Check" ||
                          selectedValue === "DD" ||
                          selectedValue === "TT"
                        ) {
                          setTransactionId("");
                        }

                        // Reset payment type when mode changes
                        setPaymentType("");
                      }}
                      isClearable
                      isSearchable
                      noOptionsMessage={() => "No Payment Mode found"}
                    />
                  </div>
                </div>

                {/* {paymentMode !== "Cash" && paymentMode !== "" && (
                  <>
                    <div className="min-w-[200px] flex-1">
                      <Select
                        label="Payment Type"
                        placeholder="Select Payment Type"
                        options={paymentTypeOptions}
                        value={paymentType}
                        onChange={(e) => setPaymentType(e.target.value)}
                        disabled={!paymentMode}
                      />
                    </div>

                    <div className="flex-grow-0">
                      <p className="mb-3 text-sm">Balance</p>
                      <p className="text-lg font-semibold">৳ 0</p>
                    </div>
                  </>
                )} */}

                {paymentMode !== "Cash" && paymentMode !== "" && (
                  <>
                    <div className="min-w-[200px] flex-1">
                      <label className="form-label">Payment Type</label>

                      <div className="mt-2">
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          placeholder="Select Payment Type"
                          options={paymentTypeOptions}
                          value={
                            paymentTypeOptions.find(
                              (item) =>
                                String(item.value) === String(paymentType),
                            ) || null
                          }
                          onChange={(selectedOption) => {
                            setPaymentType(selectedOption?.value || "");
                          }}
                          isDisabled={!paymentMode}
                          isClearable
                          isSearchable
                          noOptionsMessage={() => "No Payment Type found"}
                        />
                      </div>
                    </div>

                    <div className="flex-grow-0">
                      <p className="mb-3 text-sm">Balance</p>
                      <p className="text-lg font-semibold">৳ 0</p>
                    </div>
                  </>
                )}
              </div>

              {paymentMode && (
                <div className="grid grid-cols-1 gap-6 rounded border border-gray-300 p-3 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Render specific fields based on paymentMode */}
                  {paymentMode === "Cash" && (
                    <>
                      <Textinput
                        label="Ref"
                        placeholder="Ref"
                        type="text"
                        value={ref}
                        onChange={(e) => setRef(e.target.value)}
                      />
                      <Textinput
                        label="Amount"
                        placeholder="Amount"
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(Number(e.target.value))}
                      />
                    </>
                  )}

                  {paymentMode === "Check" && (
                    <>
                      <Textinput
                        label="Check No"
                        placeholder="Check No"
                        type="text"
                        value={checkNo}
                        onChange={(e) => setCheckNo(e.target.value)}
                      />
                      <Textinput
                        label="Check Date"
                        placeholder="Check Date"
                        type="date"
                        value={checkDate}
                        onChange={(e) => setCheckDate(e.target.value)}
                      />
                      <Textinput
                        label="Ref"
                        placeholder="Ref"
                        type="text"
                        value={ref}
                        onChange={(e) => setRef(e.target.value)}
                      />
                      <Textinput
                        label="Amount"
                        placeholder="Amount"
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(Number(e.target.value))}
                      />
                    </>
                  )}

                  {[
                    "Online Banking",
                    "Online Transfer",
                    "Mobile Banking",
                    "Pay Order",
                    "DD",
                    "TT",
                  ].includes(paymentMode) && (
                    <>
                      <Textinput
                        label="Transaction Id"
                        placeholder="Transaction Id"
                        type="text"
                        value={trxId}
                        onChange={(e) => setTransactionId(e.target.value)}
                      />
                      <Textinput
                        label="Ref"
                        placeholder="Ref"
                        type="text"
                        value={ref}
                        onChange={(e) => setRef(e.target.value)}
                      />
                      <Textinput
                        label="Amount"
                        placeholder="Amount"
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(Number(e.target.value))}
                      />
                    </>
                  )}
                </div>
              )}

              {/* <div className="flex items-center gap-6"> */}
              <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-[280px_minmax(0,1fr)_auto]">
                {/* Authorized */}
                <div className="w-full">
                  <label className="form-label">Payment Concern</label>

                  <div className="mt-2">
                    {/* <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Payment Concern"
                      options={auths}
                      value={auth}
                      onChange={handlePaymentConcernChange}
                      isClearable
                    /> */}

                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Payment Concern"
                      options={auths}
                      value={auth}
                      onChange={(selectedOption) => {
                        setAuth(selectedOption);
                      }}
                      isClearable
                    />
                  </div>
                </div>

                {/* Note */}
                <div className="w-full">
                  <label className="form-label">Note</label>

                  <Textarea
                    placeholder="Enter any note"
                    row={2}
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-2 w-full"
                  />
                </div>

                {/* Add Button */}
                <div className="flex items-start md:pt-[34px]">
                  <Button
                    text="ADD"
                    onClick={handleAddReceiveData}
                    className="rounded bg-blue-500 px-6 py-1.5 text-sm font-medium text-white hover:bg-blue-600"
                  />
                </div>
              </div>
            </div>

            <div>
              {invoiceType === 1 && paidType !== 2 && (
                <div>
                  <div className="mb-1 flex items-center justify-center gap-2">
                    <label
                      htmlFor="input-rowclick"
                      className="text-lg font-semibold"
                    >
                      Select Invoice
                    </label>
                  </div>
                  <DataTable
                    value={invoices}
                    showGridlines
                    tableStyle={{ minWidth: "50rem" }}
                    size="small"
                    selectionMode="checkbox"
                    selection={selectedInvoices}
                    onSelectionChange={(e) => setSelectedInvoices(e.value)}
                    dataKey="id"
                    className="border text-sm dark:border-gray-500"
                  >
                    <Column
                      selectionMode="multiple"
                      headerStyle={{ width: "2.5rem" }}
                      headerClassName="border-r bg-gray-200 dark:bg-transparent"
                      className="border bg-gray-200 dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      body={serialNumberBodyTemplate}
                      header="SL"
                      headerStyle={{ width: "3rem" }}
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="id"
                      header="ID"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="invoiceDate"
                      header="Invoice Date"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="dueDate"
                      header="Due Date"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="productNames"
                      header="Products"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="saleId"
                      header="Sale ID"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                    <Column
                      field="totalAmount"
                      header="Total Amount"
                      headerClassName="dark:bg-transparent dark:text-white"
                      className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
                    ></Column>
                  </DataTable>
                </div>
              )}
            </div>

            <DataTable
              value={payloadData}
              showGridlines
              tableStyle={{ minWidth: "50rem" }}
              size="small"
              className="border text-sm dark:border-gray-500"
            >
              <Column
                field="sl"
                header="SL"
                headerStyle={{ width: "3rem" }}
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                field="receiverTypeName"
                header="Receiver Type"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                field="receiverName"
                header="Receiver Name"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              {/* <Column
                field='recType' // Updated
                header='Receiver Type'
                headerStyle={{ width: '3rem' }}
                className='border dark:border-gray-500 dark:text-white'
              /> */}
              {/* <Column
                field='companyId' // Updated
                header='Company ID'
                className='border dark:border-gray-500 dark:text-white'
              /> */}

              <Column
                field="paidDate"
                header="Payment Date"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              {/* <Column
                field='invoiceType' // Updated
                header='Invoice Type'
                className='border dark:border-gray-500 dark:text-white'
              />
              <Column
                field='paymentFor' // Updated
                header='Payment For'
                className='border dark:border-gray-500 dark:text-white'
              />
              <Column
                field='paymentMode' // Updated
                header='Payment Mode'
                className='border dark:border-gray-500 dark:text-white'
              /> */}
              <Column
                field="invoiceTypeName"
                header="Invoice Type"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                field="paymentForName"
                header="Payment For"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                field="paymentModeName"
                header="Payment Mode"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              {/* <Column
                field='paymentType' // Updated
                header='Payment Type'
                className='border dark:border-gray-500 dark:text-white'
              /> */}
              <Column
                // field='paymentTypeName'
                field="paymentTypeName"
                header="Payment Type"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                field="trxId"
                header="Transaction ID"
                // className='border dark:border-gray-500 dark:text-white'
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              />
              <Column
                field="checkNo"
                header="Check No"
                // className='border dark:border-gray-500 dark:text-white'
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              />
              <Column
                field="checkDate"
                header="Check Date"
                // className='border dark:border-gray-500 dark:text-white'
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              />
              {/* <Column
                field='amount' // Updated to match new payload
                header='Amount'
                className='border dark:border-gray-500 dark:text-white'
              /> */}
              <Column
                field="totalAmount"
                header="Total Amount"
                headerClassName="dark:bg-transparent dark:text-white"
                className="border dark:border-gray-500 dark:bg-secondary-800 dark:text-white"
              ></Column>
              <Column
                header="Remove"
                headerClassName="text-center dark:bg-transparent dark:text-white"
                bodyClassName="bg-white dark:bg-gray-800 dark:text-white border dark:border-gray-500"
                body={(rowData) => (
                  <div className="flex items-center justify-center">
                    <button
                      onClick={() => removePayloadItem(rowData.sl)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <BiSolidTrash className="h-6 w-6" />
                    </button>
                  </div>
                )}
              />
            </DataTable>

            {/* <div className="flex justify-end">
              <Button
                text="SAVE"
                onClick={handleCreate}
                className="rounded bg-blue-500 px-6 py-1.5 text-white hover:bg-blue-600"
                disabled={loading}
              />
            </div> */}
            {/* Payment Payable Image */}
            <div className="mt-3 flex flex-col gap-3 rounded-lg border border-gray-300 p-3 dark:border-gray-600 md:flex-row md:items-end md:justify-between">
              <div className="w-full md:max-w-md">
                <label className="form-label">Payment Payable Image</label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePaymentImageChange}
                  className="mt-2 block w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
                />

                {paymentImage && (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded border border-gray-200 px-3 py-2 text-xs dark:border-gray-700">
                    <span className="truncate">{paymentImage.name}</span>

                    <button
                      type="button"
                      onClick={() => setPaymentImage(null)}
                      className="font-medium text-red-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <p className="mt-1 text-xs text-gray-500">
                  Optional. JPG, JPEG, PNG or WEBP. Maximum 10 MB.
                </p>
              </div>

              <Button
                text="SAVE"
                onClick={handleCreate}
                className="rounded bg-blue-500 px-6 py-1.5 text-white hover:bg-blue-600"
                disabled={loading}
              />
            </div>
          </div>

          <PaymentReceiveHistory
            paymentFor={receivedTo}
            chartOfHeadId={receiver}
            companyId={companyId}
            type="payable"
          />
        </div>
      </Card>
    </>
  );
};

export default PaymentPayableForm;
