import { describe, expect, it } from "vitest";
import {
  buildTenderPayload,
  contactWindowFromSchedule,
  joinDateTime,
} from "./tenderPayload";

describe("contactWindowFromSchedule", () => {
  it("mirrors the bid start and end times", () => {
    expect(
      contactWindowFromSchedule({ bidStartTime: "09:00", bidEndTime: "17:30" }),
    ).toEqual({ contactTimeFrom: "09:00", contactTimeTo: "17:30" });
  });

  it("returns empty strings when the schedule is empty", () => {
    expect(contactWindowFromSchedule({})).toEqual({
      contactTimeFrom: "",
      contactTimeTo: "",
    });
  });
});

describe("joinDateTime", () => {
  it("joins date and time with a midnight fallback", () => {
    expect(joinDateTime("2026-11-02", "09:00")).toBe("2026-11-02 09:00");
    expect(joinDateTime("2026-11-02", "")).toBe("2026-11-02 00:00");
  });

  it("returns an empty string without a date", () => {
    expect(joinDateTime("", "09:00")).toBe("");
  });
});

describe("buildTenderPayload", () => {
  const form = {
    tenderDate: "2026-11-02",
    sectorId: "7",
    bidStartDate: "2026-11-02",
    bidStartTime: "09:00",
    bidEndDate: "2026-11-02",
    bidEndTime: "17:30",
    replyTo: "09601-011567",
    status: "running",
    smsBody: "Body",
    showUpcoming: true,
    dealerIds: ["1", "2"],
    items: [
      { productId: "3", unitOfferPrice: "12.5", quantity: "40" },
      { productId: "4", unitOfferPrice: 8, quantity: 10 },
    ],
  };

  it("derives the contact window from the bid times", () => {
    const payload = buildTenderPayload(form);

    expect(payload.contactTimeFrom).toBe("09:00");
    expect(payload.contactTimeTo).toBe("17:30");
    expect(payload).not.toHaveProperty("bidStartTime");
    expect(payload).not.toHaveProperty("bidEndTime");
  });

  it("keeps every API key and coerces item numbers", () => {
    const payload = buildTenderPayload(form);

    expect(payload).toMatchObject({
      tenderDate: "2026-11-02",
      sectorId: "7",
      bidStartAt: "2026-11-02 09:00",
      bidEndAt: "2026-11-02 17:30",
      replyTo: "09601-011567",
      status: "running",
      smsBody: "Body",
      showUpcoming: true,
      dealerIds: ["1", "2"],
    });
    expect(payload.items).toEqual([
      { productId: "3", unitOfferPrice: 12.5, quantity: 40 },
      { productId: "4", unitOfferPrice: 8, quantity: 10 },
    ]);
  });

  it("never shares the dealer id array with the form state", () => {
    const payload = buildTenderPayload(form);

    expect(payload.dealerIds).not.toBe(form.dealerIds);
  });

  it("survives an empty form", () => {
    expect(buildTenderPayload()).toMatchObject({
      bidStartAt: "",
      bidEndAt: "",
      contactTimeFrom: "",
      contactTimeTo: "",
      showUpcoming: false,
      dealerIds: [],
      items: [],
    });
  });
});
