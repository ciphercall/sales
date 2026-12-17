import React, { useEffect, useState } from "react";
import {
  ChevronRightIcon,
  CheckBadgeIcon,
} from "@heroicons/react/16/solid/index.js";
import clsx from "clsx";
import ChicksDeliveryService from "@/services/ChicksDeliveryService.js";

import {
  InputField,
  LabelField,
  SelectField,
  UiSwitch,
} from "@/components/ui/FromField.jsx";

const chicksDeliveryService = new ChicksDeliveryService();

const discountTypes = [
  { value: "percentage", label: "Percentage" },
  { value: "fixed", label: "Fixed Amount" },
];

export default function SalesCheckOut({
  singleDelivery,
  setSingleDelivery,
  multipleDelivery,
  setMultipleDelivery,
  selectedDealer,
  handleCheckOutSubmit,
  checkoutData,
  setCheckoutData,
  setValidationErrors,
  addProducts,
  routes,
  deliveryData,
  setDeliveryData,
  validQty,
  deliveryValidationErrors,
  allEdit,
  resetForm,
  checkoutLoading,
  subDeliveries,
}) {
  const [hasDeliveryChanges, setHasDeliveryChanges] = useState(false);
  const [discountType, setDiscountType] = useState("percentage");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otherCostOpen, setOtherCostOpen] = useState(false);

  const routeOptions = routes.map((route) => ({
    value: route.id.toString(), // **Important: always string**
    label: route.name,
  }));

  // Calculate initial total when products change
  useEffect(() => {
    if (addProducts?.length > 0) {
      const total = addProducts.reduce((sum, product) => {
        return sum + (product.quantity || 0) * (product.sPrice || 0);
      }, 0);

      setCheckoutData((prev) => ({
        ...prev,
        total: total.toFixed(2),
        grossTotal: calculateGrossTotal({
          ...prev,
          total: total.toFixed(2),
        }).toFixed(2),
      }));
    } else {
      setCheckoutData((prev) => ({
        ...prev,
        total: "0.00",
        grossTotal: "0.00",
      }));
    }
  }, [addProducts]);

  // Auto-fill delivery data when selectedDealer or allEdit changes
  useEffect(() => {
    let route = "";

    const fetchSaleData = async () => {
      if (allEdit) {
        try {
          const saleData = await chicksDeliveryService.getSaleAccroding(
            allEdit.id,
          );

          if (Array.isArray(saleData)) {
            const mainDelivery = saleData.find(
              (delivery) => delivery.receiverType === "main",
            );

            if (mainDelivery) {
              route = mainDelivery.road?.id?.toString() || "";
            }
          }
        } catch (error) {
          console.error("Failed to fetch sale data:", error);
        }
      }

      if (selectedDealer?.originalData) {
        const dealer = selectedDealer.originalData;
        setDeliveryData({
          contactName:
            allEdit?.dealer?.contactPerson || dealer.contactPerson || "",
          contactNumber: dealer.phone || "",
          route: allEdit?.route || route || "", // ensure string here
          contactAddress:
            allEdit?.deliveryAddress ||
            dealer.shippingAddress ||
            dealer.addressBn ||
            dealer.address ||
            "",
        });

        // Clear errors if any for delivery fields
        setValidationErrors((prev) => ({
          ...prev,
          contactName: undefined,
          contactNumber: undefined,
          route: undefined,
          contactAddress: undefined,
        }));
        setHasDeliveryChanges(false);
      }
    };

    fetchSaleData();
  }, [selectedDealer, allEdit]);

  console.log("allEdit", allEdit);

  const calculateGrossTotal = (data) => {
    const total = parseFloat(data.total) || 0;
    const vatPercent = parseFloat(data.vat) || 0;
    const discountValue = parseFloat(data.discount) || 0;
    const fixedDiscount = parseFloat(data.fixedDiscount) || 0;
    const transportCost = parseFloat(data.transportCost) || 0;
    const otherCost = parseFloat(data.otherCost?.[1]) || 0;

    const vatAmount = total * (vatPercent / 100);
    let discountAmount =
      discountType === "percentage"
        ? total * (discountValue / 100)
        : fixedDiscount;

    return Math.max(
      total + vatAmount - discountAmount + transportCost + otherCost,
      0,
    );
  };

  const handleDeliveryChange = (e) => {
    const { name, value } = e.target;
    setDeliveryData((prev) => ({ ...prev, [name]: value }));
    setHasDeliveryChanges(true);
  };

  const handleCheckoutChange = (e) => {
    const { name, value } = e.target;
    const newData = {
      ...checkoutData,
      [name]: value,
    };
    setCheckoutData(newData);
    setValidationErrors((prev) => ({ ...prev, [name]: undefined }));

    if (
      [
        "vat",
        "discount",
        "fixedDiscount",
        "transportCost",
        "otherCost",
      ].includes(name)
    ) {
      setCheckoutData((prev) => ({
        ...prev,
        grossTotal: calculateGrossTotal({
          ...prev,
          [name]: value,
        }).toFixed(2),
      }));
    }
  };

  const handleRouteSelect = (option) => {
    setDeliveryData((prev) => ({
      ...prev,
      route: option ? option.value : "",
    }));
    setHasDeliveryChanges(true);
  };

  const handleDiscountTypeChange = (option) => {
    setDiscountType(option.value);
    setCheckoutData((prev) => ({
      ...prev,
      discountType: option.value,
      discount: "",
      fixedDiscount: "",
      grossTotal: calculateGrossTotal({
        ...prev,
        discount: "",
        fixedDiscount: "",
      }).toFixed(2),
    }));
  };

  const handleOtherCostChange = (index, value) => {
    const updated = [...(checkoutData.otherCost || ["", ""])];
    updated[index] = value;

    const newData = {
      ...checkoutData,
      otherCost: updated,
    };

    setCheckoutData({
      ...newData,
      grossTotal: calculateGrossTotal(newData).toFixed(2),
    });
  };

  // Auto fill transport cost from allEdit
  useEffect(() => {
    if (allEdit) {
      setCheckoutData((prev) => ({
        ...prev,
        transportCost: allEdit.transportCost || "",
        vat: allEdit.vat || "",
        discountType: allEdit.discountType || "",
        discount: allEdit.discount || "",
        fixedDiscount: allEdit.fDiscount || "",
        otherCost: allEdit.otherCost || ["", "0"],
      }));

      setDiscountType(allEdit.discountType || "percentage");
    }
  }, [allEdit]);

  return (
    <div className="mt-4 flex flex-col gap-4 md:flex-row md:justify-between">
      {/* Delivery Section */}
      <div className="flex flex-1 flex-col gap-4">
        {validQty || allEdit ? (
          <>
            <div className="flex items-center gap-2">
              <UiSwitch
                enabled={singleDelivery}
                setEnabled={setSingleDelivery}
              />
              <p className="text-xl font-semibold">Single Delivery</p>
            </div>

            {deliveryValidationErrors.route && (
              <p className="mt-1 text-xs text-red-500">
                {deliveryValidationErrors.route}
              </p>
            )}

            {singleDelivery && (
              <div className="space-y-4">
                <div>
                  <LabelField htmlFor="contactName">Contact Name</LabelField>
                  <InputField
                    onChange={handleDeliveryChange}
                    value={deliveryData.contactName}
                    name="contactName"
                    placeholder="Contact Name..."
                  />
                </div>

                <div>
                  <LabelField htmlFor="contactNumber">
                    Contact Number
                  </LabelField>
                  <InputField
                    onChange={handleDeliveryChange}
                    value={deliveryData.contactNumber}
                    name="contactNumber"
                    placeholder="Contact Number..."
                  />
                </div>

                <div>
                  <LabelField htmlFor="route">Route</LabelField>
                  <SelectField
                    options={routeOptions}
                    value={
                      routeOptions.find(
                        (route) =>
                          route.value ===
                          (deliveryData.route
                            ? deliveryData.route.toString()
                            : ""),
                      ) || null
                    }
                    onChange={handleRouteSelect}
                    placeholder="Select a route..."
                  />
                </div>

                <div>
                  <LabelField htmlFor="contactAddress">Address</LabelField>
                  <InputField
                    onChange={handleDeliveryChange}
                    value={deliveryData.contactAddress}
                    name="contactAddress"
                    placeholder="Contact Address..."
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <UiSwitch
                enabled={multipleDelivery}
                setEnabled={setMultipleDelivery}
              />
              <p className="text-xl font-semibold">Multi Delivery </p>
              {subDeliveries.length > 0 && (
                <CheckBadgeIcon className="h-5 w-5 text-green-500" />
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 text-2xl font-bold">No Products Selected</p>
        )}

        <button
          onClick={resetForm}
          className="btn-sm max-w-40 rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
        >
          Reset All Form
        </button>
      </div>

      {/* Checkout Summary */}
      <div className="flex w-full max-w-xs flex-col gap-4 rounded-md border border-gray-500 p-4">
        <div className="flex flex-row gap-2">
          <LabelField className="w-40">Total Amount</LabelField>
          <InputField name="total" value={checkoutData.total} readOnly />
        </div>

        <div className="flex flex-row gap-2">
          <LabelField className="w-40">VAT (%)</LabelField>
          <InputField
            name="vat"
            placeholder="VAT %"
            value={checkoutData.vat}
            onChange={handleCheckoutChange}
            type="number"
            min="0"
            max="100"
          />
        </div>

        <div className="flex flex-row gap-2">
          <LabelField className="w-40">Discount Type</LabelField>
          <SelectField
            options={discountTypes}
            value={discountTypes.find((d) => d.value === discountType)}
            onChange={handleDiscountTypeChange}
          />
        </div>

        {discountType === "percentage" && (
          <div className="flex flex-row gap-2">
            <LabelField className="w-40">Discount (%)</LabelField>
            <InputField
              name="discount"
              value={checkoutData.discount}
              placeholder="Discount %"
              onChange={handleCheckoutChange}
              type="number"
              min="0"
              max="100"
            />
          </div>
        )}

        {discountType === "fixed" && (
          <div className="flex flex-row gap-2">
            <LabelField className="w-40">Fixed Discount</LabelField>
            <InputField
              name="fixedDiscount"
              placeholder="00.0"
              value={checkoutData.fixedDiscount}
              onChange={handleCheckoutChange}
              type="number"
              min="0"
            />
          </div>
        )}

        <div className="flex flex-row gap-2">
          <LabelField className="w-40">Transport Cost</LabelField>
          <InputField
            onChange={handleCheckoutChange}
            name="transportCost"
            placeholder="00.0"
            value={checkoutData.transportCost}
            type="number"
            min="0"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-row gap-2">
            <button
              onClick={() => setOtherCostOpen(!otherCostOpen)}
              className="group flex w-40 cursor-pointer justify-between"
            >
              <LabelField className="group-hover:underline dark:group-hover:text-green-400">
                Other Cost
              </LabelField>
              <ChevronRightIcon
                className={clsx(
                  "h-5 w-5 group-hover:text-slate-600 dark:group-hover:text-green-400",
                  otherCostOpen && "rotate-90",
                )}
              />
            </button>

            <InputField
              value={checkoutData.otherCost?.[0] || ""}
              onChange={(e) => handleOtherCostChange(0, e.target.value)}
              name="otherCostTitle"
              placeholder="Title..."
              type="text"
            />
          </div>

          {otherCostOpen && (
            <div className="flex flex-row gap-2">
              <LabelField className="w-40">Amount</LabelField>
              <InputField
                value={checkoutData.otherCost?.[1] || ""}
                onChange={(e) => handleOtherCostChange(1, e.target.value)}
                name="otherCostAmount"
                placeholder="00.0"
                type="number"
                min="0"
              />
            </div>
          )}
        </div>

        <div className="flex flex-row gap-2">
          <LabelField className="w-45">Gross Total</LabelField>
          <InputField
            name="grossTotal"
            value={checkoutData.grossTotal}
            readOnly
          />
        </div>

        <button
          onClick={() => {
            setIsSubmitting(true);
            handleCheckOutSubmit();
          }}
          className="btn-sm mt-4 rounded bg-green-500 px-6 py-2 text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:bg-gray-300"
          disabled={checkoutLoading}
        >
          {checkoutLoading ? (
            <div role="status" className="flex items-center justify-center">
              <svg
                aria-hidden="true"
                className="h-5 w-5 animate-spin fill-green-100 text-gray-200 dark:text-gray-600"
                viewBox="0 0 100 101"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                  fill="currentColor"
                />
                <path
                  d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                  fill="currentFill"
                />
              </svg>
              <span className="sr-only">Loading...</span>
            </div>
          ) : allEdit ? (
            "Update"
          ) : (
            "Checkout"
          )}
        </button>
      </div>
    </div>
  );
}
