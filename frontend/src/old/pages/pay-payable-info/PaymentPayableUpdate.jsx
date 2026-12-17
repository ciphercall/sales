import { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Fileinput from "@/old/components/ui/Fileinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Loading from "@/old/components/Loading.jsx";
import Alert from "@/old/components/ui/Alert.jsx";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/old/components/ui/Icon.jsx";
import Card from "@/old/components/ui/Card.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import Select2 from "react-select";
import CompanyService from "@/services/CompanyService.js";
import DealerService from "@/services/DealerService.js";
import BankListService from "@/services/BankListService.js";
import EmployeeService from "@/services/EmployeeService.js";
import PaymentTypeService from "@/services/PaymentTypeService.js";
import { paymentModeMapping } from "@/old/util/data.js";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService.js";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import TrImageService from "@/services/TrImageService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const PaymentPayableUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const id = params.id;
  //const { id } = params;

  const [details, setDetails] = useState(null);

  // Payment Payable Image
  const [trImage, setTrImage] = useState(null);
  const [paymentImage, setPaymentImage] = useState(null);

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [receiverOptions, setReceiverOptions] = useState([]);
  const [vendorLedgers, setVendorLedgers] = useState([]);

  // Form state
  const [companyId, setCompanyId] = useState("");
  const [chartOfHeadId, setChartOfHeadId] = useState(1);
  const [paidDate, setPaidDate] = useState("");
  const [paidType, setPaidType] = useState(0);
  const [paymentTypeOptions, setPaymentTypeOptions] = useState([]);
  const [paymentForOptions, setPaymentForOptions] = useState([]);
  const [paymentType, setPaymentType] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [paymentFor, setPaymentFor] = useState("");
  const [createdBy, setCrBy] = useState("");
  const [modifiedBy, setModifiedBy] = useState("");
  const [deletedBy, setDeleteBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [trxId, setTransactionId] = useState("");
  const [status, setStatus] = useState("");
  const [voucherNo, setVoucher] = useState("");
  const [receiver, setReceiver] = useState("");
  const [receiverType, setReceiverType] = useState("");
  const [invoiceType, setInvoiceType] = useState("");
  const [checkNo, setCheckNo] = useState("");
  const [checkDate, setCheckDate] = useState("");
  const [ref, setRef] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [invoices, setInvoices] = useState([]);
  const [payloadData, setPayloadData] = useState([]);
  const [bankLists, setBankLists] = useState([]);
  const [receiverBalance, setReceiverBalance] = useState(0);
  const [selectedInvoices, setSelectedInvoices] = useState([]);

  console.log("paymentMode", paymentMode);
  console.log("banks", banks);
  console.log("receiverBalance", receiverBalance);
  console.log("paidType", paidType);
  console.log("receiver", receiver);
  console.log("invoices", invoices);
  console.log("chartOfHeadId", chartOfHeadId);
  console.log("selectedInvoices", selectedInvoices);
  console.log("invoiceType", invoiceType);
  console.log("paymentType", paymentType);

  useEffect(() => {
    if ((paidType == "Dealer" || paidType == 1) && chartOfHeadId) {
      const fetchDealerBalance = async () => {
        const balanceData = await new DealerService().getDealerBalance(
          chartOfHeadId,
        );
        console.log("balanceData", balanceData);
        setReceiverBalance(balanceData?.balance);
      };
      fetchDealerBalance();
    } else {
      setReceiverBalance(0);
    }
  }, [paidType, chartOfHeadId]);

  useEffect(() => {
    if (details) {
      // console.log("Details object:", details);
      setVoucher(details.voucherNo || "");
      setCompanyId(details.company?.id || "");
      // setChartOfHeadId(details.dealer?.id || "");
      /*
       * Receiver Type
       * 1 = Dealer
       * 2 = Employee
       * 3 = Vendor
       */
      const receiverType =
        details?.paidType === "Dealer"
          ? 1
          : details?.paidType === "Employee"
            ? 2
            : details?.paidType === "Vendor"
              ? 3
              : "";

      setPaidType(receiverType);

      /*
       * Receiver ID
       */
      if (details?.paidType === "Dealer") {
        setChartOfHeadId(details?.dealer?.id || "");
      } else if (details?.paidType === "Employee") {
        setChartOfHeadId(details?.employee?.id || "");
      } else if (details?.paidType === "Vendor") {
        // vendor.id = Account Ledger partyId
        setChartOfHeadId(details?.vendor?.id || "");
      } else {
        setChartOfHeadId("");
      }
      setPaidDate(details.paidDate || "");
      // setPaidType(details.paidType || "");
      setInvoiceType(details.invoiceType || "");
      setPaymentType(details.bank?.id || "");
      setPaymentFor(details.pFor?.id || "");
      setPaymentMode(details.paymentMode || "");
      setCheckNo(details.checkNo || "N/A");
      setCheckDate(details.checkDate || "");
      setTransactionId(details.trxId || "N/A");
      setAmount(details.amount || "");
      setRef(details.ref || "");
      setNote(details.note || "");
      setCrBy(details.createdBy || "");
      setModifiedBy(details.modifiedBy || "");
      setDeleteBy(details.deletedBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");

      // setReceiverBalance(details.receiverBalance || "");
      setPaymentTypeOptions(details.paymentTypeOptions || "");
      setPaymentForOptions(details.paymentForOptions || "");
      // setReceiver(details.receiver || "");
    }
  }, [details]);

  console.log("details", details);

  // UX state
  const [success, setSuccess] = useState("");
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState("");
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  console.log("invoiceType", invoiceType);

  const cashPaymentMethod = [
    { label: "Head Office Cash", value: 1 },
    { label: "Farm Cash", value: 2 },
  ];

  // useEffect(() => {
  //   const handleBank = async () => {
  //     const bankData = await new BankListService().getAll();

  //     const mobileBankingList = bankData.filter(
  //       (bank) => bank.isMobileBanking === "Yes",
  //     );

  //     const normalBankList = bankData.filter(
  //       (bank) =>
  //         bank.isMobileBanking === "No" && bank.accountHolder !== "Cash",
  //     );

  //     if (paymentMode == 4) {
  //       const bankLists = mobileBankingList?.map((ban) => ({
  //         label: ban?.bankName,
  //         value: ban?.id,
  //       }));
  //       setBanks(bankLists);
  //     } else if (
  //       paymentMode == 2 ||
  //       paymentMode == 3 ||
  //       paymentMode == 5 ||
  //       paymentMode == 6 ||
  //       paymentMode == 7 ||
  //       paymentMode == 8
  //     ) {
  //       const bankLists = normalBankList?.map((ban) => ({
  //         label: ban?.bankName,
  //         value: ban?.id,
  //       }));
  //       setBanks(bankLists);
  //     } else if (paymentMode == 1) {
  //       const bankLists = cashPaymentMethod?.map((ban) => ({
  //         label: ban?.label,
  //         value: ban?.value,
  //       }));
  //       setBanks(bankLists);
  //     } else {
  //       setBanks([]); // Reset banks if no valid payment mode
  //     }
  //   };
  //   handleBank();
  // }, [paymentMode]);

  useEffect(() => {
    const handleBank = async () => {
      try {
        const bankData = await new BankListService().getAll();

        const allBanks = Array.isArray(bankData) ? bankData : [];

        // Cash - আগের মতো, company filter হবে না
        if (Number(paymentMode) === 1) {
          const cashLists = cashPaymentMethod.map((ban) => ({
            label: ban?.label,
            value: ban?.value,
          }));

          setBanks(cashLists);
          return;
        }

        // Mobile Banking - আগের মতো, company filter হবে না
        if (Number(paymentMode) === 4) {
          const mobileBankingList = allBanks
            .filter((bank) => bank?.isMobileBanking === "Yes")
            .map((ban) => ({
              label: ban?.shortName || ban?.bankName || ban?.name || "N/A",
              value: ban?.id,
            }));

          setBanks(mobileBankingList);
          return;
        }

        // Online Banking / Online Transfer / Pay Order / Check / DD / TT
        // এগুলো company wise হবে
        const companyWiseModes = [2, 3, 5, 6, 7, 8];

        if (companyWiseModes.includes(Number(paymentMode))) {
          if (!companyId) {
            setBanks([]);
            return;
          }

          const normalBankList = allBanks
            .filter((bank) => {
              const bankCompanyId =
                bank?.companyId ??
                bank?.company_id ??
                bank?.company?.id ??
                null;

              return (
                Number(bankCompanyId) === Number(companyId) &&
                bank?.isMobileBanking === "No" &&
                bank?.accountHolder !== "Cash" &&
                bank?.isCash !== "Yes"
              );
            })
            .map((ban) => ({
              label: ban?.shortName || ban?.bankName || ban?.name || "N/A",
              value: ban?.id,
            }));

          setBanks(normalBankList);

          // company change হলে আগের bank ভুল হলে clear করবে
          setPaymentType((currentValue) => {
            if (!currentValue) return currentValue;

            const exists = normalBankList.some(
              (item) => String(item.value) === String(currentValue),
            );

            return exists ? currentValue : "";
          });

          return;
        }

        setBanks([]);
      } catch (error) {
        console.error("Bank loading error:", error);

        setBanks([]);
      }
    };

    handleBank();
  }, [paymentMode, companyId]);

  useEffect(() => {
    const total = selectedInvoices.reduce(
      (sum, invoice) => sum + parseFloat(invoice.totalAmount || 0),
      0,
    );
    setAmount(total);
  }, [selectedInvoices]);

  //
  const handlePaymentImageChange = (e) => {
    const file = e.target.files?.[0] || null;

    if (!file) {
      setPaymentImage(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 10 * 1024 * 1024; // 10 MB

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

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      // payload.append("_method", "PATCH");
      payload.append("companyId", companyId);
      payload.append("chartOfHeadId", chartOfHeadId);
      payload.append(
        "paidType",
        parseInt(
          paidType === "Dealer"
            ? 1
            : paidType === "Employee"
              ? 2
              : paidType === "Vendor"
                ? 3
                : 1,
        ),
      );
      payload.append("payableId", parseInt(chartOfHeadId));
      payload.append("voucherNo", voucherNo);
      payload.append("amount", amount);
      payload.append(
        "paidType",
        paidType == "Dealer"
          ? 1
          : paidType == "Employee"
            ? 2
            : paidType == "Vendor"
              ? 3
              : paidType,
      );
      payload.append("paidDate", paidDate);
      payload.append("paymentType", paymentType);
      payload.append("paymentMode", paymentMode);
      payload.append("paymentFor", paymentFor);
      payload.append("invoiceType", invoiceType === "With Voucher" ? 1 : 2);
      payload.append("checkNo", checkNo);

      // payload.append("checkDate", checkDate);
      if (checkDate) {
        payload.append("checkDate", checkDate);
      }

      payload.append("trxId", trxId);
      payload.append("ref", ref);
      payload.append("note", note);
      payload.append(
        "purcchaseOrder",
        selectedInvoices.map((data) => ({
          id: data?.id,
          saleInvoiceId: data?.saleId,
          totalAmount: data?.totalAmount || 0,
          dueAmount: data?.dueAmount || 0,
        })),
      );
      payload.append("createdBy", createdBy);
      payload.append("modifiedBy", modifiedBy);
      payload.append("deletedBy", deletedBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      console.log("payload", payload);

      const newEntry = {
        sl: payloadData.length + 1,
        _method: "PUT",
        voucherNo: voucherNo,
        paidType: Number(paidType),
        payableId: Number(receiver),
        companyId: Number(companyId),
        chartOfHeadId,
        paidDate,
        invoiceType: Number(invoiceType),
        paymentFor: Number(paymentFor),
        paymentMode: paymentModeMapping[paymentMode] || null, // Map to integer
        paymentType: Number(paymentType) || 1, // Default paymentType to 1 if not selected
        checkNo: ["Pay Order", "Check", "DD", "TT"].includes(paymentMode)
          ? checkNo
          : "",
        checkDate: ["Pay Order", "Check", "DD", "TT"].includes(paymentMode)
          ? checkDate
          : "",
        ref,
        amount,
        totalAmount: amount,
        note,
        // sale_order: selectedInvoices.map((data) => ({
        //   id: data.id,
        //   saleInvoiceId: data.saleId,
        //   totalAmount: data.totalAmount,
        //   dueAmount: data.dueAmount || 0,
        // })),
        // paymentTypeName:
        // banks.find((item) => item.value === paymentType)?.label || '',
        trxId: trxId,
        receiverName:
          receiverOptions.find((item) => item.value == Number(receiver))
            ?.label || "", //only for show
        paymentForName:
          paymentForOptions.find((item) => item.value == Number(paymentFor))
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
      };

      const svc = new PaymentPayableInfoService();
      const updatedData = [newEntry];

      const data = await svc.update(details?.id, payload);
      console.log("update data", data);
      // ============================================
      // Payment Payable Image Update
      // ============================================
      if (paymentImage) {
        try {
          const imageFormData = new FormData();

          imageFormData.append("trType", "Payment Payable");

          imageFormData.append("trId", String(details?.id || id));

          imageFormData.append("trfId", voucherNo);

          imageFormData.append("image", paymentImage);

          if (paidDate) {
            imageFormData.append("date", paidDate);
          }

          const trImageService = new TrImageService();

          if (trImage?.id) {
            await trImageService.update(trImage.id, imageFormData);
          } else {
            await trImageService.store(imageFormData);
          }
        } catch (imageErr) {
          console.error("Payment Payable image update failed:", imageErr);

          toast.error("Payment Payable updated, but image update failed.");

          setULoading(false);
          return;
        }
      }
      // ============================================

      const msg = "Payment Payable Info updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-accounts/pp-infos");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  // console.log("details", details);

  async function getOne(id) {
    setReadLoading(true);

    try {
      const data = await new PaymentPayableInfoService().getOne(id);

      setDetails(data);

      // ============================================
      // Payment Payable Image
      // ============================================
      try {
        const images = await new TrImageService().getByTransaction(
          "Payment Payable",
          id,
        );

        console.log("Payment Payable Update Images:", images);

        if (Array.isArray(images) && images.length > 0) {
          // latest image
          setTrImage(images[0]);
        } else {
          setTrImage(null);
        }
      } catch (imageErr) {
        console.error("Payment Payable image fetch error:", imageErr);

        setTrImage(null);
      }
      // ============================================
    } catch (err) {
      console.log(err);
    }

    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const dealerData = await new DealerService().getDealList();
      const vendorLedgerData =
        await new PaymentPayableInfoService().getVendorLedgers();
      const salesPersonData = await new EmployeeService().getSalesEmpList();
      const data = await new BankListService().getAll();
      const paymentType = await new PaymentTypeService().getAll();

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

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const deals = dealerData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      // const vendorOptions = vendorLedgerData?.map((item) => ({
      //   label:
      //     item?.code && !String(item?.name || "").includes(`(${item.code})`)
      //       ? `${item?.name || "N/A"} (${item.code})`
      //       : item?.name || item?.code || "N/A",

      //   // IMPORTANT: Account Ledger partyId
      //   value: item?.partyId,
      // }));

      const vendorOptions = (Array.isArray(vendorLedgerData)
  ? vendorLedgerData
  : []
).map((item) => ({
  // Existing name and code formatting
  label:
    item?.code && !String(item?.name || "").includes(`(${item.code})`)
      ? `${item?.name || "N/A"} (${item.code})`
      : item?.name || item?.code || "N/A",

  // Existing payableId / partyId
  value: item?.partyId,

  // NEW: Company-wise filtering
  companyId: item?.company_id ?? item?.companyId ?? null,
}));

      const salesPersons = salesPersonData?.map((ban) => ({
        label: ban?.employeeName,
        value: ban?.employeeId,
      }));

      setCompanies(coms);
      setEmployees(salesPersons);
      setDealers(deals);
      setVendorLedgers(vendorOptions || []);
      // setBanks(bans);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
    getSupplements();
  }, []);

  // useEffect(() => {
  //   /*
  //    * Dealer
  //    */
  //   if (Number(paidType) === 1) {
  //     setReceiverOptions(dealers);
  //     return;
  //   }

  //   /*
  //    * Employee
  //    */
  //   if (Number(paidType) === 2) {
  //     setReceiverOptions(employees);
  //     return;
  //   }

  //   /*
  //    * Vendor
  //    */
  //   if (Number(paidType) === 3) {
  //     setReceiverOptions(vendorLedgers);
  //     return;
  //   }

  //   setReceiverOptions([]);
  // }, [paidType, dealers, employees, vendorLedgers]);

useEffect(() => {
  // Dealer - existing
  if (Number(paidType) === 1) {
    setReceiverOptions(dealers);
    return;
  }

  // Employee - existing
  if (Number(paidType) === 2) {
    setReceiverOptions(employees);
    return;
  }

  // Vendor - company wise
  if (Number(paidType) === 3) {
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
}, [paidType, companyId, dealers, employees, vendorLedgers]);



  //
  useEffect(() => {
    const getSalesInvoiceData = async () => {
      if (chartOfHeadId) {
        const invoiceData = await new BankListService().getSalesInvoiceData(
          chartOfHeadId,
        );
        setInvoices(invoiceData.data);
        console.log("Invoice Data:", invoiceData);
      }
    };

    if (paidType === "Dealer" || paidType == 1) {
      getSalesInvoiceData();
    }
  }, [chartOfHeadId, paidType]);

  // SL (Serial Number) column renderer
  const serialNumberBodyTemplate = (rowData, options) => {
    return options.rowIndex + 1; // Generate serial number based on rowIndex
  };

  if (readLoading) return <Loading />;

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
      <div>
        <Card title="Update Payment Payable Info">
          <div>
            <div className="conten-box">
              <form onSubmit={handleUpdate}>
                <div>
                  <div className="grid grid-cols-1 gap-5 pt-10 md:grid-cols-4">
                    <Textinput
                      label=" Voucher No"
                      disabled={true}
                      placeholder=" Voucher No"
                      type="text"
                      value={voucherNo}
                      onChange={(e) => setVoucher(e.target.value)}
                    />
                    <Textinput
                      label="Voucher Date"
                      placeholder="Voucher Date"
                      type="date"
                      value={paidDate}
                      onChange={(e) => setPaidDate(e.target.value)}
                      required
                    />
                    <Select
                      label="Company"
                      placeholder="Company"
                      options={companies}
                      value={companyId}
                      // onChange={(e) => setCompanyId(e.target.value)}
                      // onChange={(e) => {
                      //   setCompanyId(e.target.value);
                      //   setPaymentType("");
                      // }}
                      onChange={(e) => {
                        const newCompanyId = e.target.value;

                        setCompanyId(newCompanyId);
                        setPaymentType("");

                        // Company change হলে আগের Vendor clear
                        if (Number(paidType) === 3) {
                          setChartOfHeadId("");
                          setReceiver("");
                          setReceiverBalance(0);
                          setSelectedInvoices([]);
                        }
                      }}

                    />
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
                      // onChange={(e) => setPaidType(parseInt(e.target.value))}
                      onChange={(e) => {
                        setPaidType(Number(e.target.value));
                        setChartOfHeadId("");
                        setReceiverBalance(0);
                      }}
                    />
                    {/* <Select
                      label="Dealer"
                      placeholder="Dealer"
                      options={dealers}
                      value={chartOfHeadId}
                      onChange={(e) => setChartOfHeadId(e.target.value)}
                    /> */}
                    <Select
                      label={
                        Number(paidType) === 3
                          ? "Vendor"
                          : Number(paidType) === 2
                            ? "Employee"
                            : "Dealer"
                      }
                      placeholder={
                        Number(paidType) === 3
                          ? "Select Vendor"
                          : Number(paidType) === 2
                            ? "Select Employee"
                            : "Select Dealer"
                      }
                      options={receiverOptions}
                      value={chartOfHeadId}
                      onChange={(e) => setChartOfHeadId(e.target.value)}
                    />
                    <Textinput
                      label="Balance"
                      disabled={true}
                      placeholder="Balance"
                      type="text"
                      className="text-white"
                      value={receiverBalance}
                    />
                    <Select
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
                      onChange={(e) => setInvoiceType(e.target.value)}
                    />
                    <Select
                      label="Payment For"
                      placeholder="Select Payment For"
                      options={paymentForOptions}
                      value={paymentFor}
                      required={true}
                      onChange={(e) => setPaymentFor(e.target.value)}
                    />

                    <Select
                      label="Payment Mode"
                      placeholder="Select Payment Mode"
                      required={true}
                      options={[
                        { label: "Cash", value: 1 },
                        { label: "Online Banking", value: 2 },
                        { label: "Online Transfer", value: 3 },
                        { label: "Mobile Banking", value: 4 },
                        { label: "Pay Order", value: 5 },
                        { label: "Check", value: 6 },
                        { label: "DD", value: 7 },
                        { label: "TT", value: 8 },
                      ]}
                      value={paymentMode}
                      onChange={(e) => {
                        setPaymentMode(e.target.value);
                        // Reset dependent fields based on payment mode
                        if (e.target.value == 1) {
                          setCheckNo("");
                          setCheckDate("");
                          setTransactionId("");
                        } else if (
                          e.target.value == 2 ||
                          e.target.value == 3 ||
                          e.target.value == 4
                        ) {
                          setCheckNo("");
                          setCheckDate("");
                        } else if (
                          e.target.value == 5 ||
                          e.target.value == 6 ||
                          e.target.value == 7 ||
                          e.target.value == 8
                        ) {
                          setTransactionId("");
                        }
                        setPaymentType(""); // Reset payment type when mode changes
                      }}
                    />
                    <div className="min-w-[200px] flex-1">
                      <Select
                        label="Payment Type"
                        placeholder="Select Payment Type"
                        options={banks}
                        required={true}
                        value={paymentType}
                        onChange={(e) => setPaymentType(e.target.value)}
                        disabled={!paymentMode} // Disable until a mode is selected
                      />
                    </div>
                    <Textinput
                      label="Transaction ID"
                      placeholder="Enter transaction ID"
                      type="text"
                      value={trxId}
                      onChange={(e) => setTransactionId(e.target.value)}
                    />
                    <Textinput
                      label="Check No"
                      placeholder="Enter check number"
                      type="text"
                      value={checkNo}
                      onChange={(e) => setCheckNo(e.target.value)}
                    />
                    <Textinput
                      label="Check Date"
                      placeholder="Select check date"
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
                      placeholder="Enter amount"
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <Textarea
                      label="Note"
                      placeholder="Enter any note"
                      row={2}
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className=""
                    />
                  </div>
                </div>
                {/* ============================================
    Payment Payable Image
============================================ */}
                <div className="mt-5 rounded-lg border border-gray-300 p-4 dark:border-gray-600">
                  <label className="form-label">Payment Payable Image</label>

                  <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-start">
                    {/* Existing Image */}
                    <div className="shrink-0">
                      {trImage?.imageUrl ? (
                        <div className="flex flex-col items-start gap-2">
                          <a
                            href={trImage.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <img
                              src={trImage.imageUrl}
                              alt={trImage?.image || "Payment Payable"}
                              className="h-32 w-32 rounded-lg border border-gray-300 object-contain dark:border-gray-600"
                            />
                          </a>

                          <span className="max-w-[128px] truncate text-xs text-gray-500">
                            {trImage?.image}
                          </span>
                        </div>
                      ) : (
                        <div className="flex h-32 w-32 items-center justify-center rounded-lg border border-dashed border-gray-400 text-xs text-gray-500 dark:border-gray-600">
                          No Image
                        </div>
                      )}
                    </div>

                    {/* Replace Image */}
                    <div className="w-full max-w-md">
                      <label className="mb-2 block text-sm font-medium">
                        Replace Image
                      </label>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePaymentImageChange}
                        className="block w-full rounded border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-600"
                      />

                      <p className="mt-1 text-xs text-gray-500">
                        Select a new image only if you want to replace the
                        current image. JPG, JPEG, PNG or WEBP. Maximum 10 MB.
                      </p>

                      {paymentImage && (
                        <div className="mt-2 flex items-center justify-between gap-3 rounded border border-gray-200 px-3 py-2 text-xs dark:border-gray-700">
                          <span className="truncate">
                            New: {paymentImage.name}
                          </span>

                          <button
                            type="button"
                            onClick={() => setPaymentImage(null)}
                            className="font-medium text-red-500 hover:text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                {/* ============================================ */}
                <div>
                  {(invoiceType === "With Voucher" || invoiceType == 1) &&
                    (paidType !== "Employee" || paidType !== "2") && (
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
                          onSelectionChange={(e) =>
                            setSelectedInvoices(e.value)
                          }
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
                <div className="my-2 flex justify-end">
                  <Button
                    text={"update"}
                    isLoading={uLoading}
                    disabled={uLoading}
                    className="btn-dark"
                    type="submit"
                  />
                </div>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default PaymentPayableUpdate;
