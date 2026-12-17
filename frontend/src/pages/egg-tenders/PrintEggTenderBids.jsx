import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { activeModule } from "@/constant/modules";
import EggTenderService from "@/services/EggTenderService";

const service = new EggTenderService();

const money = (value) => Number(value || 0).toFixed(2);
const dateText = (value) => (value ? String(value).slice(0, 10) : "—");
const numberText = (value) => Number(value || 0);

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

/**
 * Print friendly bid board. Rendered inside `/_print` so the sidebar and the
 * app chrome are hidden by `PrintLayout`.
 */
export default function PrintEggTenderBids() {
  const { id } = useParams();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    service
      .getBids(id)
      .then((payload) => {
        if (active) setBoard(payload || null);
      })
      .catch((err) => {
        if (active)
          setError(errorMessage(err, "Failed to load the tender bid board."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const tender = board?.tender || null;
  const items = Array.isArray(board?.items) ? board.items : [];
  const bids = Array.isArray(board?.bids) ? board.bids : [];

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h2 className="text-xl font-bold">
          {activeModule.tenderLabel} Bid Board
        </h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-sm bg-success-600 text-white"
        >
          Print
        </button>
      </div>

      {error ? (
        <p role="alert" className="mb-4 text-danger-500">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p role="status">Loading bid board...</p>
      ) : (
        <>
          <div className="mb-4 border-b-2 border-slate-300 pb-4">
            <h3 className="mb-2 text-lg font-bold">
              {tender?.tenderCode || "—"}
            </h3>
            <div className="grid grid-cols-1 gap-1 md:grid-cols-3">
              <p>
                <span className="font-semibold">Date: </span>
                {dateText(tender?.tenderDate)}
              </p>
              <p>
                <span className="font-semibold">Place: </span>
                {tender?.sector?.name || "—"}
              </p>
              <p>
                <span className="font-semibold">Status: </span>
                {tender?.status || "—"}
              </p>
              <p>
                <span className="font-semibold">Contact Time: </span>
                {tender?.contactTimeFrom || "—"} -{" "}
                {tender?.contactTimeTo || "—"}
              </p>
              <p>
                <span className="font-semibold">Bid Start: </span>
                {tender?.bidStartAt ? String(tender.bidStartAt) : "—"}
              </p>
              <p>
                <span className="font-semibold">Bid End: </span>
                {tender?.bidEndAt ? String(tender.bidEndAt) : "—"}
              </p>
            </div>
          </div>

          <h4 className="mb-2 font-semibold">Tender Items</h4>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-200 text-left">
                <th className="border border-slate-400 p-2">Product</th>
                <th className="border border-slate-400 p-2">Quantity</th>
                <th className="border border-slate-400 p-2">Offer Price</th>
                <th className="border border-slate-400 p-2">Highest Bid</th>
                <th className="border border-slate-400 p-2">Total Bids</th>
                <th className="border border-slate-400 p-2">Selected Price</th>
                <th className="border border-slate-400 p-2">Total Bid Price</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="border border-slate-400 p-2">
                    {item.productName || "—"}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {numberText(item.quantity)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {money(item.unitOfferPrice)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {item.highestBid === null || item.highestBid === undefined
                      ? "—"
                      : money(item.highestBid)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {numberText(item.bidsCount)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {item.unitBidAcceptedPrice === null ||
                    item.unitBidAcceptedPrice === undefined
                      ? "—"
                      : money(item.unitBidAcceptedPrice)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {money(item.totalBidPrice ?? item.acceptedTotalPrice)}
                  </td>
                </tr>
              ))}
              {!items.length ? (
                <tr>
                  <td
                    className="border border-slate-400 p-2 text-center"
                    colSpan={7}
                  >
                    No tender items.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>

          <h4 className="mb-2 mt-6 font-semibold">Dealer Bids</h4>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-200 text-left">
                <th className="border border-slate-400 p-2">Bid Id</th>
                <th className="border border-slate-400 p-2">Dealer</th>
                <th className="border border-slate-400 p-2">Mobile</th>
                <th className="border border-slate-400 p-2">Product</th>
                <th className="border border-slate-400 p-2">Qty</th>
                <th className="border border-slate-400 p-2">Bid Price</th>
                <th className="border border-slate-400 p-2">Total</th>
                <th className="border border-slate-400 p-2">Source</th>
                <th className="border border-slate-400 p-2">Received</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((bid) => (
                <tr key={bid.id}>
                  <td className="border border-slate-400 p-2">#{bid.id}</td>
                  <td className="border border-slate-400 p-2">
                    {bid.dealerName || bid.dealer?.tradeName || "—"}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {bid.dealerPhone || bid.dealer?.phone || "—"}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {bid.productName || "—"}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {numberText(bid.bidQuantity)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {money(bid.unitBidPrice)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {money(bid.totalBidPrice)}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {bid.parseSource || "—"}
                  </td>
                  <td className="border border-slate-400 p-2">
                    {bid.createdAt ? String(bid.createdAt) : "—"}
                  </td>
                </tr>
              ))}
              {!bids.length ? (
                <tr>
                  <td
                    className="border border-slate-400 p-2 text-center"
                    colSpan={9}
                  >
                    No bids received yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
