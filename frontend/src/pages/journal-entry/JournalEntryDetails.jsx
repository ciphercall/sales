import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import JournalEntryService from "@/services/JournalEntryService";
import UpdateJournalEntryStatus from "@/components/encaps/journal-entries/UpdateJournalEntryStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

const JournalEntryDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);
    try {
      const data = await new JournalEntryService().getOne(id);

      setDetails(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(id);
  }, [id]);

  const refreshDetails = async () => {
    await fetchData(id);
  };

  if (loading) return <Loading />;

  const print = () => {
    window.print();
  };

  return (
    <>
      <div className="my-2 flex justify-end">
        <Link to="/j-entries">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <div className="mx-auto max-w-4xl rounded-lg border border-gray-300 p-6">
        <div className="mb-6 flex items-center justify-between">
          <h4 className="text-2xl font-bold">Journal Entries</h4>
          <div className="">
            <Renderer permissions={[permissions.jEntry.approved]}>
              <UpdateJournalEntryStatus
                label={
                  details?.status == 0
                    ? "Pending"
                    : details?.status == 1
                      ? "Approved"
                      : "Rejected"
                }
                details={{
                  id: details?.id,
                  status: details?.status,
                }}
                onSuccess={refreshDetails}
                onOpen={() => {}}
              />
            </Renderer>
            <p className="text-sm">
              <strong>Voucher No:</strong> {details?.voucherNo}
            </p>
            <p className="text-sm">
              <strong>Voucher Date:</strong>{" "}
              {dayjs(details?.recDate).format("MMMM D, YYYY")}
            </p>
            <p className="text-sm">
              {" "}
              <strong>Transaction No:</strong> {details?.trxId || "N/A"}
            </p>
            <p className="text-sm">
              {" "}
              <strong>Check No:</strong> {details?.checkNo || "N/A"}
            </p>
            <p className="text-sm">
              <strong>Check Date:</strong>{" "}
              {details?.checkDate && dayjs(details.checkDate).isValid()
                ? dayjs(details.checkDate).format("MMMM D, YYYY")
                : "N/A"}
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p>
            <strong>Company:</strong> {details?.company?.nameEn}{" "}
          </p>
          {/* <p>
            <strong>Approve Date:</strong> {details?.dealer?.zoneName || 'N/A'}
          </p> */}
          <p>
            <strong>Sector:</strong> {details?.sector?.name}{" "}
          </p>
        </div>

        <div className="mb-6">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-primary-500">
                <th className="border border-gray-300 p-2 text-left">
                  Debit SubGroup
                </th>
                <th className="border border-gray-300 p-2 text-left">
                  Debit Ledger
                </th>
                <th className="border border-gray-300 p-2 text-left">
                  Credit SubGroup
                </th>
                <th className="border border-gray-300 p-2 text-left">
                  Credit Ledger
                </th>
                <th className="border border-gray-300 p-2 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-2">
                  {details?.debitSubGroup?.name}
                </td>
                <td className="border border-gray-300 p-2">
                  {details?.debitHead?.name}
                </td>
                <td className="border border-gray-300 p-2">
                  {details?.creditSubGroup?.name}
                </td>
                <td className="border border-gray-300 p-2">
                  {details?.creditHead?.name}
                </td>
                <td className="border border-gray-300 p-2 text-right">
                  {details?.debit}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mb-6">
          <h2 className="pb-2 text-lg font-semibold">Remarks</h2>
          <p>{details?.note}</p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h6 className="font-semibold">Signature</h6>
            <div className="border-black mt-4 w-40 border-t-2"></div>
          </div>

          <Link to={`/_print/j-entry-d-print/${details?.id}`}>
            <Button
              text={"Print Journal Entry Details"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </div>
      </div>
    </>
  );
};

export default JournalEntryDetails;
