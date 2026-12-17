import React from "react";
import dayjs from "dayjs";

// KeyValuePair component for individual fields with colored labels and values
const KeyValuePair = ({ name, value }) => {
  return (
    <div className="flex justify-between py-2">
      <div className="font-semibold text-gray-600 dark:text-gray-300">
        {name}
      </div>
      <div className="text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  );
};

// StatusBadge component to handle the color of status based on its value
const StatusBadge = ({ status }) => {
  const statusColors = {
    active: "bg-green-500 text-white",
    underMaintenance: "bg-orange-500 text-white",
    inactive: "bg-red-500 text-white",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-sm font-semibold ${statusColors[status]}`}
    >
      {status}
    </span>
  );
};

// Main VehicleDetails component
const VehicleDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Vehicle Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.vehicleNo} name="vehicleNo" />
          <KeyValuePair value={details?.brand} name="Brand" />
          <KeyValuePair value={details?.engineNo} name="EngineNo" />
          <KeyValuePair value={details?.registrationNo} name="RegNo" />
          <KeyValuePair value={details?.capacityKg} name="CapacityKg" />
          <KeyValuePair value={details?.boxQty} name="BoxQty" />
          <KeyValuePair
            value={details?.currentMeterReading}
            name="currMeterReading"
          />
        </div>

        {/* Middle Divider with blue border */}
        <div className="border-l-2 border-blue-500"></div>

        {/* Right Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.vehicleType} name={"vehicleType"} />
          <KeyValuePair value={details?.model} name="Model" />
          <KeyValuePair value={details?.chassisNo} name="ChassisNo" />

          <KeyValuePair
            value={dayjs(details?.registrationDate).format("MMMM D, YYYY")}
            name="Reg Date"
          />
          <KeyValuePair
            value={dayjs(details?.purchaseDate).format("MMMM D, YYYY")}
            name="Purchase Date"
          />
          <KeyValuePair value={details?.fuelType} name="FuelType" />
          <KeyValuePair value={details?.remarks} name="Remarks" />
        </div>
      </div>

      {/* Status at the bottom */}
      <div className="mt-4 text-center">
        <span>Status :</span> <StatusBadge status={details?.status} />
      </div>
    </div>
  );
};

export default VehicleDetails;
