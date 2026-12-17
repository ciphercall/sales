import React from "react";
import dayjs from "dayjs";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const FlockDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  return (
    <div className="text-left">
      <KeyValuePair value={details?.flockName} name="Flock Name" />
      <KeyValuePair value={details?.sector?.name} name="Sector" />
      <KeyValuePair value={details?.flockType} name="Flock Type" />
      <KeyValuePair
        value={dayjs(details?.flockStartDate).format("MMMM D, YYYY")}
        name="Flock Date"
      />
      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default FlockDetails;
