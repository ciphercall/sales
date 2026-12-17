import React from "react";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const BreedDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  return (
    <div className="text-left">
      <KeyValuePair value={details?.breedName} name="Breed Name" />
      <KeyValuePair value={details?.note} name="Note" />
    </div>
  );
};

export default BreedDetails;
