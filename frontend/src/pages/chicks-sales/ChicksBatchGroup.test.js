import { describe, it, expect, vi, beforeEach } from "vitest";
const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/services/ServiceBase", () => ({ default: class { constructor() { this.axios = { get: mocks.get }; this.baseURL = "https://example.test"; } } }));
import ChicksSaleService from "@/services/ChicksSaleService";
beforeEach(() => mocks.get.mockReset());
describe("Chicks batch group filter", () => {
  it("loads dropdown data from the batch group list endpoint", async () => {
    mocks.get.mockResolvedValue({ data: { data: ["25-62-B.N"] } });
    expect(await new ChicksSaleService().getChicksBatchGroupList()).toEqual(["25-62-B.N"]);
    expect(mocks.get).toHaveBeenCalledWith("https://example.test/api/v2/chicks-batch-group-list");
  });
  it("sends the selected batchGroup without changing pagination or routes", async () => {
    mocks.get.mockResolvedValue({ data: { data: [], meta: { total: 0 } } });
    await new ChicksSaleService().getAll("", "", "", "", "", "", "", [2, 3], "approved", "", "", 2, 50, "Batch A & B");
    const url = new URL(mocks.get.mock.calls[0][0]);
    expect(url.searchParams.get("batchGroup")).toBe("Batch A & B");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.getAll("routeIds[]")).toEqual(["2", "3"]);
  });
  it("omits batchGroup when the filter is cleared", async () => {
    mocks.get.mockResolvedValue({ data: { data: [] } });
    await new ChicksSaleService().getAll();
    expect(new URL(mocks.get.mock.calls[0][0]).searchParams.has("batchGroup")).toBe(false);
  });
});
