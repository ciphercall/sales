import { describe, expect, it } from "vitest";
import {
  filterDealersByGroup,
  normalizeDealerGroups,
  pruneDealerIdsByGroup,
} from "./dealerFilters";

// Mirrors the shape of the dealer options built by EggTenderForm: a `value`
// (dealer id) plus the raw `dealerGroup` string from the options endpoint.
const dealers = [
  { value: 1, dealerGroup: "Egg" },
  { value: 2, dealerGroup: " Fertilizer " },
  { value: 3, dealerGroup: "Egg" },
  { value: 4, dealerGroup: "Feed And Chicks" },
  { value: 5, dealerGroup: "" },
  { value: 6, dealerGroup: null },
  { value: 7 },
];

describe("normalizeDealerGroups", () => {
  it("trims, sorts and skips blank groups", () => {
    expect(normalizeDealerGroups(dealers)).toEqual([
      { value: "Egg", label: "Egg" },
      { value: "Feed And Chicks", label: "Feed And Chicks" },
      { value: "Fertilizer", label: "Fertilizer" },
    ]);
  });

  it("dedupes case-insensitively and keeps the first display casing", () => {
    expect(
      normalizeDealerGroups([
        { dealerGroup: "  feed and chicks " },
        { dealerGroup: "Egg" },
        { dealerGroup: " egg " },
        { dealerGroup: "FERTILIZER" },
        { dealerGroup: "Fertilizer" },
      ]),
    ).toEqual([
      { value: "Egg", label: "Egg" },
      { value: "feed and chicks", label: "feed and chicks" },
      { value: "FERTILIZER", label: "FERTILIZER" },
    ]);
  });

  it("ignores null, blank and missing dealer groups", () => {
    expect(
      normalizeDealerGroups([
        null,
        {},
        { dealerGroup: "" },
        { dealerGroup: "   " },
        { dealerGroup: null },
        { dealerGroup: undefined },
      ]),
    ).toEqual([]);
  });

  it("tolerates a missing dealer list", () => {
    expect(normalizeDealerGroups()).toEqual([]);
    expect(normalizeDealerGroups(null)).toEqual([]);
  });
});

describe("filterDealersByGroup", () => {
  it("returns every dealer for an empty group", () => {
    const all = filterDealersByGroup(dealers, "");

    expect(all).toHaveLength(dealers.length);
    expect(all).toEqual(dealers);
  });

  it("keeps only the dealers whose trimmed group matches", () => {
    expect(
      filterDealersByGroup(dealers, "Egg").map((dealer) => dealer.value),
    ).toEqual([1, 3]);
    expect(
      filterDealersByGroup(dealers, " fertilizer ").map(
        (dealer) => dealer.value,
      ),
    ).toEqual([2]);
    expect(
      filterDealersByGroup(dealers, "Feed And Chicks").map(
        (dealer) => dealer.value,
      ),
    ).toEqual([4]);
  });

  it("trims both sides and compares case-insensitively", () => {
    const mixed = [
      { value: 1, dealerGroup: " Feed And Chicks " },
      { value: 2, dealerGroup: "FEED AND CHICKS" },
      { value: 3, dealerGroup: "feed and chicks" },
    ];

    expect(
      filterDealersByGroup(mixed, "Feed And Chicks").map((d) => d.value),
    ).toEqual([1, 2, 3]);
    expect(
      filterDealersByGroup(mixed, " fEeD aNd cHiCkS ").map((d) => d.value),
    ).toEqual([1, 2, 3]);
  });

  it("returns nothing for an unknown group", () => {
    expect(filterDealersByGroup(dealers, "Chicks")).toEqual([]);
  });
});

describe("pruneDealerIdsByGroup", () => {
  it("keeps every id for an empty group", () => {
    const ids = [1, 2, 5, 6];

    const pruned = pruneDealerIdsByGroup(ids, dealers, "");

    expect(pruned).toEqual(ids);
    expect(pruned).toBe(ids);
  });

  it("drops the ids whose dealer is outside the filtered group", () => {
    expect(pruneDealerIdsByGroup([1, 2, 5], dealers, "Egg")).toEqual([1]);
    expect(pruneDealerIdsByGroup([4, 2, 1], dealers, " fertilizer ")).toEqual([
      2,
    ]);
    expect(
      pruneDealerIdsByGroup([1, 3, 4], dealers, "Feed And Chicks"),
    ).toEqual([4]);
  });

  it("never mutates the id list it was given", () => {
    const ids = [1, 2, 3, 5];
    const snapshot = [...ids];

    const pruned = pruneDealerIdsByGroup(ids, dealers, "Egg");

    expect(pruned).toEqual([1, 3]);
    expect(pruned).not.toBe(ids);
    expect(ids).toEqual(snapshot);
  });

  it("returns the same reference when nothing is pruned", () => {
    const ids = [1, 3];

    expect(pruneDealerIdsByGroup(ids, dealers, "Egg")).toBe(ids);
  });

  it("tolerates a missing id list", () => {
    expect(pruneDealerIdsByGroup(undefined, dealers, "Egg")).toBeUndefined();
  });
});
