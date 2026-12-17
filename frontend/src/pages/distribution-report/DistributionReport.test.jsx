import React from "react";
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/components/ui/authorization/Renderer", () => ({ default: ({ children }) => <>{children}</> }));
vi.mock("react-redux", () => ({
  useSelector: (fn) => fn({ layout: { darkMode: true } }),
}));
vi.mock("react-chartjs-2", () => ({
  Line: () => <div>Daily chart</div>,
  Bar: () => <div>Road chart</div>,
  Doughnut: () => <div>Status chart</div>,
}));
vi.mock("react-select", () => ({
  default: ({ inputId, options, value, isMulti, onChange }) => (
    <select
      id={inputId}
      aria-label={inputId}
      multiple={isMulti}
      value={
        isMulti
          ? value.map((item) => String(item.value))
          : String(value?.value || "")
      }
      onChange={(event) =>
        onChange(
          isMulti
            ? Array.from(event.target.selectedOptions).map((option) =>
                options.find((item) => String(item.value) === option.value),
              )
            : options.find(
                (item) => String(item.value) === event.target.value,
              ) || null,
        )
      }
    >
      <option value="">All</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock("@/services/ChicksDeliveryService", () => ({
  default: class {
    getChicksDistributionReport = mocks.get;
  },
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    async getFeedDealList() {
      return [];
    }
  },
}));
vi.mock("@/services/ChicksSaleService", () => ({
  default: class {
    async getChicksOrderList() {
      return [];
    }
  },
}));
vi.mock("@/services/ChildCategoryService", () => ({
  default: class {
    async getChicksChildCateList() {
      return [];
    }
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    async getChildCateProApproveList() {
      return [];
    }
  },
}));
vi.mock("@/services/RouteService", () => ({
  default: class {
    async getRouteActiveList() {
      return [];
    }
  },
}));
vi.mock("@/services/VehicleService", () => ({
  default: class {
    async getAll() {
      return [{ id: 7, vehicleNo: "DHA-123" }];
    }
  },
}));
import { Report } from "./DistributionReport";
const response = {
  mergedData: [
    {
      id: 1,
      invoiceDate: "2026-12-01",
      mainDelivery: {
        id: 2,
        dealer: { tradeName: "Main Dealer" },
        delivery_details: [
          { sQty: 40, dQty: 20, product: { sizeOrWeight: 40 } },
        ],
      },
      subDeliveries: [
        {
          id: 3,
          recName: "Sub Dealer",
          delivery_details: [
            { sQty: 10, dQty: 5, product: { sizeOrWeight: 40 } },
          ],
        },
      ],
    },
  ],
  total: 1,
};
afterEach(() => {
  cleanup();
  mocks.get.mockReset();
});
describe("Distribution Report page", () => {
  it("sends vehicle and main/sub filters to the report service and resets them", async () => {
    mocks.get.mockResolvedValue(response);
    render(<Report />);
    await screen.findByText("Main Dealer");
    expect(screen.getByText("Daily chart")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("distribution-vehicle"), {
      target: { value: "7" },
    });
    fireEvent.change(screen.getByLabelText("Delivery Type"), {
      target: { value: "sub" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() =>
      expect(mocks.get).toHaveBeenLastCalledWith(
        expect.objectContaining({ vehicleId: 7, deliveryCategory: "sub" }),
      ),
    );
    await waitFor(() => expect(screen.queryByText("Main Dealer")).toBeNull());
    expect(screen.getByText("Sub Dealer")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() =>
      expect(mocks.get).toHaveBeenLastCalledWith(
        expect.objectContaining({ vehicleId: "", deliveryCategory: "total" }),
      ),
    );
    await screen.findByText("Main Dealer");
  });
  it("shows a recoverable API error instead of misleading zero totals", async () => {
    mocks.get.mockRejectedValue(new Error("Report unavailable"));
    render(<Report />);
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      expect.stringContaining("Report unavailable"),
    );
    expect(screen.queryByText("Delivery Records")).toBeNull();
    mocks.get.mockResolvedValue({ mergedData: [], total: 0 });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("No matching distributions");
  });
});
