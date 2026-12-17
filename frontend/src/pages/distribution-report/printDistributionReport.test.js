import { describe, it, expect, vi } from "vitest";
import { printDistributionReport } from "./printDistributionReport";
describe("distribution report print", () => {
  it("preserves charts as images, prints in the current tab and cleans up", async () => {
    const report = document.createElement("div");
    report.innerHTML =
      "<h1>Distribution Report</h1><canvas></canvas><table><tbody><tr><td>Dealer</td></tr></tbody></table>";
    const canvas = report.querySelector("canvas");
    canvas.toDataURL = vi.fn(() => "data:image/png;base64,AA==");
    const print = vi.spyOn(window, "print").mockImplementation(() => {
      const clone = document.getElementById("distribution-report-print");
      expect(clone.style.getPropertyValue("page")).toBe("distribution-report");
      expect(clone.querySelector("canvas")).toBeNull();
      expect(clone.querySelector("img").src).toContain("data:image/png");
      expect(clone.textContent).toContain("Dealer");
    });
    const open = vi.spyOn(window, "open");
    await printDistributionReport(report);
    expect(print).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    expect(document.getElementById("distribution-report-print")).toBeNull();
    expect(
      document.body.classList.contains("printing-distribution-report"),
    ).toBe(false);
    vi.restoreAllMocks();
  });
  it("omits the table only from the print copy when unchecked", async () => {
    const report = document.createElement("div");
    report.innerHTML =
      '<h1>Distribution Report</h1><section class="report-details-table"><table><tr><td>Dealer</td></tr></table></section>';
    const print = vi.spyOn(window, "print").mockImplementation(() => {
      const clone = document.getElementById("distribution-report-print");
      expect(clone.querySelector("table")).toBeNull();
      expect(clone.querySelector("h1").textContent).toBe("Distribution Report");
    });
    await printDistributionReport(report, { includeTable: false });
    expect(print).toHaveBeenCalledTimes(1);
    expect(report.querySelector("table")).not.toBeNull();
    vi.restoreAllMocks();
  });
});
