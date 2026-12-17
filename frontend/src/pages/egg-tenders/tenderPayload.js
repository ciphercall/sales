/**
 * Pure helpers for the egg tender payload.
 *
 * The tender's contact window IS its bid window (client decision 2026-11-02):
 * `contactTimeFrom` / `contactTimeTo` are derived from the bid start / end
 * times instead of being entered separately, so the API contract and the
 * server-rendered SMS body stay unchanged.
 */

export const joinDateTime = (date, time) =>
  date ? `${date} ${time || "00:00"}` : "";

export const contactWindowFromSchedule = ({
  bidStartTime = "",
  bidEndTime = "",
} = {}) => ({
  contactTimeFrom: bidStartTime || "",
  contactTimeTo: bidEndTime || "",
});

export const buildTenderPayload = (current = {}) => ({
  tenderDate: current.tenderDate,
  sectorId: current.sectorId,
  bidStartAt: joinDateTime(current.bidStartDate, current.bidStartTime),
  bidEndAt: joinDateTime(current.bidEndDate, current.bidEndTime),
  ...contactWindowFromSchedule(current),
  replyTo: current.replyTo,
  status: current.status,
  smsBody: current.smsBody,
  showUpcoming: Boolean(current.showUpcoming),
  dealerIds: Array.isArray(current.dealerIds) ? [...current.dealerIds] : [],
  items: (Array.isArray(current.items) ? current.items : []).map((item) => ({
    productId: item.productId,
    unitOfferPrice: Number(item.unitOfferPrice),
    quantity: Number(item.quantity),
  })),
});
