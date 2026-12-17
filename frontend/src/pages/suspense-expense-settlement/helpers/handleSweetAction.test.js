import { expect, it, vi, afterEach } from "vitest";
import Swal from "sweetalert2";
import { handleSweetAction } from "./handleSweetAction";
vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
afterEach(() => vi.clearAllMocks());
it("shows the backend reason when deletion is rejected", async () => {
  Swal.fire.mockResolvedValueOnce({ isConfirmed: true }).mockResolvedValue({});
  const service = {
    delete: vi
      .fn()
      .mockRejectedValue({
        response: {
          data: { message: "Only pending settlements can be deleted." },
        },
      }),
  };
  const success = vi.fn();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await handleSweetAction({
    value: "delete",
    service,
    id: 10,
    onSuccess: success,
  });
  expect(Swal.fire).toHaveBeenLastCalledWith(
    expect.any(String),
    "Only pending settlements can be deleted.",
    "error",
  );
  expect(success).not.toHaveBeenCalled();
  log.mockRestore();
});
it("retains a readable fallback when the API provides no message", async () => {
  Swal.fire.mockResolvedValueOnce({ isConfirmed: true }).mockResolvedValue({});
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await handleSweetAction({
    value: "delete",
    service: { delete: vi.fn().mockRejectedValue({}) },
    id: 10,
  });
  expect(Swal.fire).toHaveBeenLastCalledWith(
    expect.any(String),
    "Failed to delete record. Please try again.",
    "error",
  );
  log.mockRestore();
});
