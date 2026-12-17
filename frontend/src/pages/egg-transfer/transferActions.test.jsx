import { render, screen, within, waitFor } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import EggTransferService from "@/services/EggTransferService";
import { TransferActions, TransferStatus } from "./TransferActions";

const row = { id: 24, trId: "ET-24", status: "pending" };

afterEach(() => {
  localStorage.removeItem("user");
  vi.restoreAllMocks();
});

it("updates the selected row and refreshes after the status is saved", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({ permissions: ["eggTransfer.approved"] }),
  );
  const update = vi
    .spyOn(EggTransferService.prototype, "updateStatus")
    .mockResolvedValue({});
  const reload = vi.fn();
  render(<TransferStatus row={row} onReload={reload} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Change egg transfer status" }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("radio", { name: "approved" }));
  fireEvent.click(dialog.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(reload).toHaveBeenCalledOnce());
  expect(update).toHaveBeenCalledWith(24, "approved");
});

it("keeps the delete confirmation open on a failed request and reloads after retry", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({ permissions: ["eggTransfer.delete"] }),
  );
  const remove = vi
    .spyOn(EggTransferService.prototype, "delete")
    .mockRejectedValueOnce({
      response: { data: { message: "Transfer is locked" } },
    })
    .mockResolvedValueOnce({});
  const reload = vi.fn();
  render(
    <MemoryRouter>
      <TransferActions row={row} onReload={reload} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent(
    "Transfer is locked",
  );
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(reload).toHaveBeenCalledOnce());
  expect(remove.mock.calls).toEqual([[24], [24]]);
});
