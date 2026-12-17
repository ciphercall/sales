import { describe, it, expect, vi } from "vitest";
import { printChicksDocument } from "./printChicksDocument";

describe("printChicksDocument", () => {
  it("prints two copies in the current tab and preserves the application", async () => {
    const app = document.createElement("div");
    app.textContent = "Application";
    document.body.append(app);
    const invoice = document.createElement("div");
    invoice.textContent = "Order CS123";
    const open = vi.spyOn(window, "open");
    const print = vi.spyOn(window, "print").mockImplementation(() => {
      const root = document.getElementById("chicks-print-root");
      expect(root.querySelectorAll(".chicks-print-copy")).toHaveLength(2);
      expect(root.textContent).toContain("CUSTOMER COPY");
      expect(root.querySelectorAll(".chicks-print-new-page")).toHaveLength(1);
      expect(document.body.classList.contains("printing-chicks-document")).toBe(
        true,
      );
    });
    await printChicksDocument(invoice, {
      copies: 2,
      labels: ["OFFICE COPY", "CUSTOMER COPY"],
    });
    expect(print).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    expect(document.getElementById("chicks-print-root")).toBeNull();
    expect(document.body.contains(app)).toBe(true);
    app.remove();
    vi.restoreAllMocks();
  });
  it("cleans up print content when printing fails", async () => {
    vi.spyOn(window, "print").mockImplementation(() => {
      throw new Error("Print failed");
    });
    await expect(
      printChicksDocument(document.createElement("div")),
    ).rejects.toThrow("Print failed");
    expect(document.getElementById("chicks-print-root")).toBeNull();
    expect(document.body.classList.contains("printing-chicks-document")).toBe(
      false,
    );
    vi.restoreAllMocks();
  });
});
