import React from "react";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

function showDistricts(districts = []) {
  return districts?.map((district) => district?.name)?.join(", ");
}
function showHeads(heads = []) {
  return heads?.map((head) => head?.employeeName)?.join(", ");
}
function showMembers(members = []) {
  return members?.map((member) => member?.employeeName)?.join(", ");
}

const ChicksZoneDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  return (
    <div className="text-left">
      <KeyValuePair value={details?.zoneName} name="Zone Name" />
      <KeyValuePair value={showDistricts(details?.districts)} name="Location" />
      <KeyValuePair value={showHeads(details?.heads)} name="Zonal Head" />
      <KeyValuePair value={showMembers(details?.members)} name="Zonal Member" />
      <KeyValuePair value={details?.note} name="Note" />
    </div>
  );
};

export default ChicksZoneDetails;
