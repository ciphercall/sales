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

// Main ChicksProductionDetails component
const ChicksProductionDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Farm Chicks Production Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.productionId} name={"ProductionId"} />
          <KeyValuePair value={details?.hatchery?.name} name={"Hatchery"} />
          <KeyValuePair value={details?.settingId} name="Setting Id" />
          <KeyValuePair value={details?.breed?.breedName} name="Breed" />
          <KeyValuePair value={details?.color} name="Color" />
          <KeyValuePair value={details?.note} name="Note" />
          <KeyValuePair value={details?.crBy} name="Created By" />
        </div>

        {/* Middle Divider with blue border */}
        <div className="border-l-2 border-blue-500"></div>

        {/* Right Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.eggSource} name="Egg Source" />
          <KeyValuePair
            value={dayjs(details?.hatchDate).format("MMMM D, YYYY")}
            name="Hatch Date"
          />
          <KeyValuePair
            value={dayjs(details?.settingDate).format("MMMM D, YYYY")}
            name="Setting Date"
          />
          <KeyValuePair value={details?.flock?.flockName} name="Flock" />
          <KeyValuePair value={details?.totalEggSetting} name="Total Egg" />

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

export default ChicksProductionDetails;
