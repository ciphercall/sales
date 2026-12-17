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
    approved: "bg-green-500 text-white",
    pending: "bg-orange-500 text-white",
    declined: "bg-red-500 text-white",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-sm font-semibold ${statusColors[status]}`}
    >
      {status}
    </span>
  );
};

// Main LabourInfoDetails component
const LabourInfoDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Labour Info Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.labourName} name="Labour Name" />
          <KeyValuePair value={details?.contactNo} name="Contact No" />
          <KeyValuePair value={details?.depot?.name} name={"Depot"} />
          <KeyValuePair
            value={dayjs(details?.contactDate).format("MMMM D, YYYY")}
            name="Contact Date"
          />
          <KeyValuePair value={details?.fPrice} name="F Price" />
          <KeyValuePair value={details?.oPrice} name="O Price" />
          <KeyValuePair value={details?.paymentType} name="Payment Type" />
          <KeyValuePair value={details?.note} name="Note" />
          <KeyValuePair value={details?.crBy} name="Created By" />
        </div>

        {/* Middle Divider with blue border */}
        <div className="border-l-2 border-blue-500"></div>

        {/* Right Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.concernPerson} name="Concern Person" />
          <KeyValuePair value={details?.location} name="Location" />
          <KeyValuePair value={details?.unit?.name} name={"Unit"} />
          <KeyValuePair
            value={dayjs(details?.expDate).format("MMMM D, YYYY")}
            name="Exp Date"
          />
          <KeyValuePair value={details?.cPrice} name="C Price" />
          <KeyValuePair value={details?.paymentCycle} name="Payment Cycle" />
          <KeyValuePair value={details?.paymentInfo} name="Payment Info" />
          <KeyValuePair value={details?.appBy} name="Approved By" />
        </div>
      </div>

      {/* Status at the bottom */}
      <div className="mt-4 text-center">
        <span>Status :</span> <StatusBadge status={details?.status} />
      </div>
    </div>
  );
};

export default LabourInfoDetails;
