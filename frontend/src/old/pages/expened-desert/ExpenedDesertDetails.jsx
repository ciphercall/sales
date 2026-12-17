
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiEdit,
  FiCheckCircle,
  FiPrinter,
  FiFileText,
} from "react-icons/fi";

import ExpenditureVoucherService from "@/services/ExpenditureVoucherService.js";


import { FiImage } from "react-icons/fi";

import {
  getExpenditureImage,
} from "@/services/ExpenditureImageService.js";


const service = new ExpenditureVoucherService();

const money = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const valueOrDash = (value) =>
  value === null || value === undefined || value === ""
    ? "-"
    : value;

export default function ExpenedDesertDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);

  const fetchVoucher = useCallback(async () => {
    setLoading(true);

    try {
      const response = await service.getOne(id);
      setVoucher(response);
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to load expenditure details."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVoucher();
  }, [fetchVoucher]);

  const handleApprove = async () => {
    if (
      !window.confirm(
        `Approve voucher ${voucher?.voucherNo}?`
      )
    ) {
      return;
    }

    setApproving(true);

    try {
      await service.updateStatus(id, "approved");
      toast.success("Voucher approved successfully.");
      await fetchVoucher();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Approval failed."
      );
    } finally {
      setApproving(false);
    }
  };

  ///
  
const [voucherImage, setVoucherImage] = useState(null);
const [imageLoading, setImageLoading] = useState(true);

useEffect(() => {
  let active = true;

  const fetchImage = async () => {
    if (!id) return;

    setImageLoading(true);

    try {
      const result = await getExpenditureImage(id);

      if (active) {
        setVoucherImage(result);
      }
    } catch (error) {
      console.error("Image loading failed:", error);

      if (active) {
        setVoucherImage(null);
      }
    } finally {
      if (active) {
        setImageLoading(false);
      }
    }
  };

  fetchImage();

  return () => {
    active = false;
  };
}, [id]);

  ///

  if (loading) {
    return (
      <div className="p-10 text-center">
        Loading voucher details...
      </div>
    );
  }

  if (!voucher) {
    return (
      <div className="p-10 text-center text-slate-500">
        Voucher not found.
      </div>
    );
  }

  const items = Array.isArray(voucher.items) ? voucher.items : [];

  const canApprove = ["draft", "pending"].includes(
    voucher.status
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-800 dark:bg-slate-950 dark:text-slate-100 md:p-6">
      <div className="mx-auto max-w-[1600px] space-y-5">

        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-700 to-purple-700 p-5 text-white print:hidden">
          <div>
            <h1 className="text-2xl font-bold">
              Expenditure Voucher Details
            </h1>

            <p className="mt-1 text-sm text-white/80">
              {voucher.voucherNo}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate("/old-accounts/expenditure-vouchers")}
              className="flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2"
            >
              <FiArrowLeft />
              Back
            </button>

            {voucher.status === "draft" && (
              <button
                onClick={() =>
                  navigate(`/old-accounts/expenditure-vouchers/${id}/edit`)
                }
                className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2"
              >
                <FiEdit />
                Edit
              </button>
            )}

            {/* {canApprove && (
              <button
                onClick={handleApprove}
                disabled={approving}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 disabled:opacity-50"
              >
                <FiCheckCircle />
                {approving ? "Approving..." : "Approve"}
              </button>
            )} */}

            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-indigo-700"
            >
              <FiPrinter />
              Print
            </button>
          </div>
        </div>

        {/* Voucher Heading */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap justify-between gap-4 border-b pb-4 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <FiFileText className="text-3xl text-indigo-600" />
              <div>
                <h2 className="text-xl font-bold">
                  {voucher.voucherNo}
                </h2>
                <p className="text-sm text-slate-500">
                  Voucher Date: {valueOrDash(voucher.voucherDate)}
                </p>
              </div>
            </div>

            <span className="h-fit rounded-full bg-indigo-100 px-4 py-2 text-sm font-bold capitalize text-indigo-700">
              {voucher.status}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Detail
              label="Company"
              value={voucher.companyName}
              id={voucher.companyId}
            />

            <Detail
              label="Sector"
              value={voucher.sectorName}
              id={voucher.sectorId}
            />

            <Detail
              label="Party Type"
              value={voucher.partyType}
            />

            <Detail
              label="Party"
              value={voucher.partyName}
              id={voucher.partyId}
            />

            <Detail
              label="Dealer Code"
              value={voucher.dealerCode}
            />

            <Detail
              label="Invoice No"
              value={voucher.invoiceNo}
            />

            <Detail
              label="Invoice Date"
              value={voucher.invoiceDate}
            />

            <Detail
              label="Payment Type"
              value={voucher.paymentType}
            />

            <Detail
              label="Purpose"
              value={voucher.purpose}
            />

            <Detail
              label="Remarks"
              value={voucher.remarks}
            />

            <Detail
              label="Created By"
              value={voucher.createdByName}
              id={voucher.createdBy}
            />

            <Detail
              label="Approved By"
              value={voucher.approvedByName}
              id={voucher.approvedBy}
            />

            <Detail
              label="Approved At"
              value={voucher.approvedAt}
            />

            <Detail
              label="Transaction ID"
              value={voucher.transactionId}
            />

            <Detail
              label="Created At"
              value={voucher.created_at}
            />

            <Detail
              label="Updated At"
              value={voucher.updated_at}
            />
          </div>
        </section>

        {/* Line Items */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b p-4 dark:border-slate-700">
            <h3 className="text-lg font-bold">
              Expense Items ({items.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[1300px] w-full text-left text-sm">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  {[
                    "SN",
                    "Expense Ledger",
                    "Description",
                    "Qty",
                    "Rate",
                    "Amount",
                    "VAT",
                    "Tax",
                    "Net",
                    "Department / Cost Center",
                    "Reference Details",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-3 py-3 text-xs font-bold uppercase"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y dark:divide-slate-800">
                {items.map((item, index) => (
                  <tr key={item.id ?? index} className="align-top">
                    <td className="px-3 py-3">
                      {index + 1}
                    </td>

                    <td className="px-3 py-3">
                      <NameWithId
                        name={item.ledgerName}
                        id={item.ledgerId}
                      />
                    </td>

                    <td className="max-w-[250px] px-3 py-3">
                      {valueOrDash(item.description)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      {item.qty}
                    </td>

                    <td className="px-3 py-3 text-right">
                      {money(item.rate)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      {money(item.amount)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      {money(item.vatAmount)}
                    </td>

                    <td className="px-3 py-3 text-right">
                      {money(item.taxAmount)}
                    </td>

                    <td className="px-3 py-3 text-right font-bold text-emerald-600">
                      {money(item.netAmount)}
                    </td>

                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold">
                        Department
                      </p>
                      <NameWithId
                        name={item.departmentName}
                        id={item.departmentId}
                      />

                      <p className="mt-2 text-xs font-semibold">
                        Cost Center
                      </p>
                      <NameWithId
                        name={item.costCenterName}
                        id={item.costCenterId}
                      />
                    </td>

                    <td className="min-w-[220px] px-3 py-3">
                      <ReferenceRow
                        label="Vehicle"
                        name={item.vehicleName}
                        id={item.vehicleId}
                      />

                      <ReferenceRow
                        label="Farm"
                        name={item.farmName}
                        id={item.farmId}
                      />

                      <ReferenceRow
                        label="Flock"
                        name={item.flockName}
                        id={item.flockId}
                      />

                      <ReferenceRow
                        label="Employee"
                        name={item.employeeName}
                        id={item.employeeId}
                      />

                      <ReferenceRow
                        label="Project"
                        name={item.projectName}
                        id={item.projectId}
                      />
                    </td>
                  </tr>
                ))}

                {!items.length && (
                  <tr>
                    <td
                      colSpan={11}
                      className="p-8 text-center text-slate-500"
                    >
                      No expense items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
    {/*  */}
    
<section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
  <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
    <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600 dark:bg-indigo-950">
      <FiImage size={22} />
    </div>

    <div>
      <h3 className="font-bold">
        Supporting Document
      </h3>
      <p className="text-xs text-slate-500">
        Attached invoice or expenditure receipt
      </p>
    </div>
  </div>

  {imageLoading ? (
    <div className="py-10 text-center text-sm text-slate-500">
      Loading document image...
    </div>
  ) : voucherImage?.imageUrl ? (
    <div className="grid gap-5 md:grid-cols-[280px_1fr]">
      <a
        href={voucherImage.imageUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        <img
          src={voucherImage.imageUrl}
          alt="Expenditure supporting document"
          className="max-h-[300px] w-full rounded-xl border border-slate-200 object-contain dark:border-slate-700"
        />
      </a>

      <div className="space-y-3 text-sm">
        <div>
          <p className="text-xs text-slate-500">
            Image Name
          </p>
          <p className="font-semibold">
            {voucherImage.image || "-"}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Voucher Reference
          </p>
          <p>{voucherImage.trfId || "-"}</p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Upload Date
          </p>
          <p>{voucherImage.date || "-"}</p>
        </div>

        <a
          href={voucherImage.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white print:hidden"
        >
          View Full Image
        </a>
      </div>
    </div>
  ) : (
    <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-slate-500 dark:border-slate-700">
      <FiImage size={30} className="mx-auto mb-2" />
      <p>No supporting image attached.</p>
    </div>
  )}
</section>

{/*  */}
        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full max-w-md rounded-xl border bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <h3 className="mb-4 text-lg font-bold">
              Amount Summary
            </h3>

            <div className="space-y-3">
              <TotalRow
                label="Gross Amount"
                value={voucher.grossAmount}
              />
              <TotalRow
                label="Discount (-)"
                value={voucher.discountAmount}
              />
              <TotalRow
                label="VAT (+)"
                value={voucher.vatAmount}
              />
              <TotalRow
                label="Tax (-)"
                value={voucher.taxAmount}
              />

              <div className="border-t pt-3 dark:border-slate-700">
                <TotalRow
                  label="Net Payable Amount"
                  value={voucher.netAmount}
                  strong
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, id }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">
        {valueOrDash(value)}
      </p>

      {id !== undefined && id !== null && id !== "" && (
        <p className="text-xs text-slate-400">ID: {id}</p>
      )}
    </div>
  );
}

function NameWithId({ name, id }) {
  return (
    <div>
      <div className="font-medium">
        {name || (id ? `ID: ${id}` : "-")}
      </div>
      {name && id !== null && id !== undefined && (
        <div className="text-xs text-slate-500">
          ID: {id}
        </div>
      )}
    </div>
  );
}

function ReferenceRow({ label, name, id }) {
  if (!name && (id === null || id === undefined || id === "")) {
    return null;
  }

  return (
    <div className="mb-1 text-xs">
      <span className="font-semibold">{label}: </span>
      {name || `ID: ${id}`}
      {name && id ? ` (#${id})` : ""}
    </div>
  );
}

function TotalRow({ label, value, strong = false }) {
  return (
    <div
      className={`flex justify-between gap-4 ${
        strong
          ? "text-lg font-bold text-emerald-600"
          : "text-sm"
      }`}
    >
      <span>{label}</span>
      <span>৳ {money(value)}</span>
    </div>
  );
}
