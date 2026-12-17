import { useEffect, useState } from "react";
import { FaRegAddressCard, FaRegUserCircle } from "react-icons/fa";
import { IoCheckmarkDoneCircleOutline } from "react-icons/io5";
import { LiaMoneyCheckAltSolid } from "react-icons/lia";
import { PiMapPinAreaBold } from "react-icons/pi";
import { GrStatusGood } from "react-icons/gr";
import { MdOutlineHomeRepairService } from "react-icons/md";
import EmployeeService from "@/services/EmployeeService.js";
import MovingBorderButton from "@/old/components/others/MovingBorderButton.jsx";

// One labeled value with a leading icon. The dealer-info grid below
// repeated this exact markup ~25 times with only the icon/label/value
// changing — this is now the only thing each usage has to supply.
const InfoField = ({ icon: Icon, label, value }) => (
  <div className="dealer-info-field flex items-start gap-2 border-r">
    <Icon size={18} />
    <div className="flex flex-col">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p>{value}</p>
    </div>
  </div>
);

const DealerInfoDetails = ({ details }) => {
  const [employeeName, setEmployeeName] = useState("N/A");

  useEffect(() => {
    const fetchEmployeeName = async () => {
      try {
        const employeeService = new EmployeeService();
        const employeeList = await employeeService.getSalesEmpList();

        // Create a map of employeeId to employeeName
        const employeeMap = employeeList.reduce((acc, emp) => {
          acc[emp.employeeId] = emp.employeeName;
          return acc;
        }, {});

        setEmployeeName(employeeMap[details?.salesPerson] || "N/A");
      } catch (error) {
        console.error("Failed to fetch employee data:", error);
      }
    };

    if (details?.salesPerson) {
      fetchEmployeeName();
    }
  }, [details?.salesPerson]);

  return (
    <div className="dealer-info-details">
      <div className="dealer-info-hero">
        <MovingBorderButton color="from-pink-900/30 via-pink-700 to-pink-500">
          <div className="rounded-t-lg border-gray-500 shadow dark:border">
            <div className="h-12 w-full rounded-t-lg bg-gradient-to-r from-cyan-500 to-blue-500 py-4 dark:from-amber-500/50"></div>
            <div className="grid w-full grid-cols-1 gap-4 p-4 md:grid-cols-5">
              <div>
                <p>Dealer Name</p>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  {details?.tradeName}{" "}
                  {details?.tradeNameBn && `(${details?.tradeNameBn})`}
                </p>
              </div>
              <div>
                <p>Dealer Code</p>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  {details?.dealerCode}
                </p>
              </div>
              <div>
                <p>Trade License</p>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  {details?.tradeLicenseNo}
                </p>
              </div>
              <div>
                <p>Contact Person</p>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  {details?.contactPerson}
                </p>
              </div>
              <div>
                <p>Mobile</p>
                <p className="mt-1 text-sm font-medium text-gray-500">
                  {details?.phone}
                </p>
              </div>
            </div>
          </div>
        </MovingBorderButton>
      </div>
      <div className="dealer-info-panel mt-4 border-gray-400 shadow dark:border">
        <div className="dealer-info-title w-full border-b border-gray-300 bg-slate-100 py-3 text-center text-lg font-semibold dark:bg-transparent">
          Dealer Info
        </div>
        <div className="dealer-info-rows flex flex-col gap-6 p-4">
          <div className="dealer-info-row grid grid-cols-2 gap-6 border-b border-gray-200 pb-4 md:grid-cols-5">
            <InfoField
              icon={PiMapPinAreaBold}
              label="Alter Phone"
              value={details?.alterPhone}
            />
            <InfoField
              icon={PiMapPinAreaBold}
              label="Email"
              value={details?.email}
            />
            <InfoField
              icon={MdOutlineHomeRepairService}
              label="DEALER GROUP"
              value={details?.dealerGroup}
            />
            <InfoField
              icon={MdOutlineHomeRepairService}
              label="Opening Balance"
              value={details?.openingBalance}
            />
            <InfoField
              icon={MdOutlineHomeRepairService}
              label="Chicks Opening Balance"
              value={details?.chicksOpeningBalance}
            />
          </div>

          <div className="dealer-info-row grid grid-cols-2 gap-6 border-b border-gray-200 pb-4 md:grid-cols-5">
            <InfoField
              icon={MdOutlineHomeRepairService}
              label="Sales Person"
              value={employeeName}
            />
            <InfoField
              icon={PiMapPinAreaBold}
              label="ZONE"
              value={details?.zone?.zoneName}
            />
            <InfoField
              icon={PiMapPinAreaBold}
              label="DIVISION"
              value={details?.division?.name}
            />
            <InfoField
              icon={PiMapPinAreaBold}
              label="DISTRICT"
              value={details?.district?.name}
            />
            <InfoField
              icon={PiMapPinAreaBold}
              label="UPAZILA"
              value={details?.upazila?.name}
            />
          </div>

          <div className="dealer-info-row grid grid-cols-2 gap-6 border-b border-gray-200 pb-4 md:grid-cols-5">
            {/* NOTE: the original markup rendered `{address} ({address})` — the
                same value twice. That looked like a copy-paste bug (probably
                meant a Bangla address field), so this shows it once. Swap in
                the right field if there is a second address value. */}
            <InfoField
              icon={FaRegAddressCard}
              label="ADDRESS"
              value={details?.address}
            />
            <InfoField
              icon={FaRegAddressCard}
              label="SHIPPING ADDRESS"
              value={details?.shippingAddress}
            />
            <InfoField
              icon={FaRegUserCircle}
              label="GUARANTOR"
              value={details?.guarantor}
            />
            <InfoField
              icon={FaRegUserCircle}
              label="GUARANTOR PERSON"
              value={details?.guarantorPerson}
            />
            <InfoField
              icon={FaRegUserCircle}
              label="GUARANTOR BY CHECK"
              value={details?.guarantorByCheck || "N/A"}
            />
          </div>

          <div className="dealer-info-row grid grid-cols-2 gap-6 border-b border-gray-200 pb-4 md:grid-cols-5">
            <InfoField
              icon={MdOutlineHomeRepairService}
              label="DEALER TYPE"
              value={details?.dealerType}
            />
            <InfoField
              icon={IoCheckmarkDoneCircleOutline}
              label="IS DUEABLE"
              value={details?.isDueable ? "YES" : "NO"}
            />
            <InfoField
              icon={LiaMoneyCheckAltSolid}
              label="DUE LIMIT"
              value={details?.dueLimit}
            />
            <InfoField
              icon={GrStatusGood}
              label="STATUS"
              value={details?.status}
            />
            <InfoField
              icon={FaRegUserCircle}
              label="REFERENCE BY"
              value={details?.referenceBy}
            />
          </div>

          <div className="dealer-info-row grid grid-cols-2 gap-6 border-b border-gray-200 pb-4 md:grid-cols-5">
            <InfoField
              icon={FaRegUserCircle}
              label="CREATED BY"
              value={details?.crBy}
            />
            <InfoField icon={FaRegUserCircle} label="APPROVED BY" value="N/A" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DealerInfoDetails;
