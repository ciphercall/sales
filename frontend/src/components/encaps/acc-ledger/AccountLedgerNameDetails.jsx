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

const AccountLedgerNameDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Account Ledger Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.code} name="Code:" />
          <KeyValuePair value={details?.accountClass?.name} name="Class:" />
          <KeyValuePair
            value={details?.accountSubGroup?.name}
            name="SubGroup:"
          />
          <KeyValuePair
            value={details?.opening_balance}
            name="Opening Balance:"
          />
          <KeyValuePair
            value={details?.chicksCurrentBalance}
            name="C Current Balance:"
          />
          <KeyValuePair
            value={details?.is_active ? "Active" : "Not Active"}
            name="Is Active:"
          />
          <KeyValuePair value={details?.nature} name="Nature:" />
        </div>

        {/* Middle Divider with blue border */}
        <div className="border-l-2 border-blue-500"></div>

        {/* Right Column */}
        <div className="w-1/2">
          <KeyValuePair value={details?.company?.nameEn} name={"Company:"} />
          <KeyValuePair value={details?.accountGroup?.name} name="Group:" />
          <KeyValuePair value={details?.name} name="Ledger Name:" />

          <KeyValuePair
            value={details?.current_balance}
            name="Current Balance:"
          />

          <KeyValuePair
            value={details?.othersPCurrentBalance}
            name="O Current Balance:"
          />
          <KeyValuePair
            value={details?.is_posting_allowed ? "Allowed" : "Not Allowed"}
            name="Is Posting Allowed:"
          />
          <KeyValuePair value={details?.description} name="Description:" />
        </div>
      </div>
    </div>
  );
};

export default AccountLedgerNameDetails;
