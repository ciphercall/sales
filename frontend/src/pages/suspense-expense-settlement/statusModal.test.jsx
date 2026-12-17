import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import StatusForm from "./components/SettlementStatusForm";
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children, title }) =>
    activeModal ? (
      <div role="dialog">
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));
afterEach(cleanup);
const row = {
  id: 10,
  status: "pending",
  advance_amount: 10223,
  expense_total: 264,
  company: { nameEn: "Fair Farms" },
  sector: { name: "Central office" },
};
const options = ["pending", "approved", "settled", "declined"].map((value) => ({
  value,
  label: value,
}));
it("keeps status selection open and saves only after Update Status", async () => {
  const close = vi.fn();
  const saved = vi.fn();
  const updateStatus = vi.fn().mockResolvedValue({ success: true });
  render(
    <StatusForm
      selected={{ action: "status", data: row }}
      setSelected={close}
      service={{ updateStatus }}
      statusOptions={options}
      onStatusUpdated={saved}
      showSettlementSummary
    />,
  );
  expect(screen.getByText("Advance: 10,223.00")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("radio")[1]);
  expect(close).not.toHaveBeenCalled();
  expect(updateStatus).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(updateStatus).toHaveBeenCalledWith(10, "approved"),
  );
  expect(saved).toHaveBeenCalledWith(10, "approved");
  expect(close).toHaveBeenCalledWith(null);
});
it("keeps the modal open when the backend rejects the update", async () => {
  const close = vi.fn();
  const updateStatus = vi
    .fn()
    .mockResolvedValue({ status: "error", message: "Cannot change status." });
  render(
    <StatusForm
      selected={{ action: "status", data: row }}
      setSelected={close}
      service={{ updateStatus }}
      statusOptions={options}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await screen.findByRole("alert");
  expect(screen.getByRole("alert")).toHaveTextContent("Cannot change status.");
  expect(close).not.toHaveBeenCalled();
});
