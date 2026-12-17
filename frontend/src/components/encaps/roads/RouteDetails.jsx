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

// Main FeedProductionDetails component
const RouteDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Road Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.name} name={"Name"} />
          <KeyValuePair value={details?.routeType} name="Road Type" />
          <KeyValuePair
            value={details?.estimatedDistanceKm}
            name="Distance (Km)"
          />
          <KeyValuePair
            value={details?.destinationLocation}
            name="Des Location"
          />
        </div>

        {/* Middle Divider with blue border */}
        <div className="border-l-2 border-blue-500"></div>

        {/* Right Column */}
        <div className="w-1/2">
          <KeyValuePair
            value={details?.sourceLocation}
            name="Source Location"
          />
          <KeyValuePair value={details?.routeDetail} name="Road Detail" />
          <KeyValuePair
            value={details?.estimatedTimeMinutes}
            name="Time (Minutes)"
          />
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

export default RouteDetails;
