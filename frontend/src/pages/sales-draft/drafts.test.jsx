import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SalesDraftIndex from "./SalesDraftIndex";
import { draftExport } from "./draftColumns";
const api = vi.hoisted(() => ({
  getAll: vi.fn(),
  getOne: vi.fn(),
  delete: vi.fn(),
}));
vi.mock("@/services/SalesDraftService", () => ({
  default: class {
    constructor() {
      Object.assign(this, api);
    }
  },
}));
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (select) =>
    select({
      auth: { user: { permissions: [] } },
      layout: { skin: "default" },
    }),
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
    canRender() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => (
    <div data-testid="pdf-preview">{data.length} PDF records</div>
  ),
}));
const row = {
  id: 1,
  saleId: "DRAFT001",
  sector: { name: "Farm Office" },
  saleCategory: { name: "Egg" },
  dealer: { tradeName: "Dealer One", dealerCode: "DL1" },
  employeeName: "Employee One",
  invoiceDate: "2026-11-01",
  totalAmount: 100,
  dueAmount: 50,
  discount: 5,
  discountType: "Discount",
  fDiscount: 3,
  vat: 2,
  othersCost: { othersName: "Loading", othersMoney: 7 },
  outTransportInfo: {
    driverName: "Driver One",
    driverPhone: "01700000000",
    driverPlace: "Dhaka",
  },
  sales_draft_details: [
    {
      product: { productName: "Egg" },
      unit: { name: "PCS" },
      qty: 10,
      tradePrice: 8,
      salePrice: 10,
      unitBatchNo: "BATCH01",
    },
  ],
};
beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getAll.mockResolvedValue([row]);
  api.getOne.mockResolvedValue(row);
  api.delete.mockResolvedValue({ success: true });
});
afterEach(cleanup);
const open = () =>
  render(
    <MemoryRouter>
      <SalesDraftIndex />
    </MemoryRouter>,
  );
it("keeps draft amounts, category, transport and product batches", async () => {
  open();
  await screen.findByText("DRAFT001");
  expect(document.querySelector("tbody")).toHaveTextContent(
    "Trade: 8.00; Batch: BATCH01",
  );
  expect(document.querySelector("tbody")).toHaveTextContent("Loading 7.00");
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Total (all drafts)100.00",
  );
  expect(
    screen.queryByRole("button", { name: /Change.*status/ }),
  ).not.toBeInTheDocument();
  expect(draftExport([row])[0]["Total Amount"]).toBe("100.00");
  expect(draftExport([row])[0]["Discount"]).toBe("5%");
});
it("keeps table and sorting mounted during reload, including failed reloads", async () => {
  open();
  await screen.findByText("DRAFT001");
  const table = screen.getByRole("table");
  fireEvent.change(screen.getByLabelText("Sort by"), {
    target: { value: "saleId" },
  });
  let reject;
  api.getAll.mockImplementationOnce(
    () =>
      new Promise((resolve, fail) => {
        reject = fail;
      }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Reload table" }));
  expect(
    screen.getByRole("progressbar", { name: "Updating sales drafts" }),
  ).toBeVisible();
  expect(screen.getByRole("table")).toBe(table);
  expect(screen.getByText("DRAFT001")).toBeVisible();
  reject(new Error("Reload failed"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Reload failed");
  expect(screen.getByRole("table")).toBe(table);
  expect(screen.getByLabelText("Sort by")).toHaveValue("saleId");
});
it("fetches full details and offers three-column printable details", async () => {
  open();
  await screen.findByText("DRAFT001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(api.getOne).toHaveBeenCalledWith(1);
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent("BATCH01");
  expect(dialog).toHaveTextContent("Trade Price");
  expect(dialog).toHaveTextContent("Authorized By");
});
it("prints all drafts across client pagination", async () => {
  api.getAll.mockResolvedValue(
    Array.from({ length: 26 }, (_, index) => ({
      ...row,
      id: index + 1,
      saleId: `DRAFT${index + 1}`,
    })),
  );
  open();
  await screen.findByText("DRAFT1");
  expect(screen.queryByText("DRAFT26")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Print" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "26 PDF records",
  );
});
it("only deletes a draft after confirmation and refreshes the existing list", async () => {
  open();
  await screen.findByText("DRAFT001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(api.delete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Yes" }));
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith(1));
  await waitFor(() => expect(api.getAll).toHaveBeenCalledTimes(2));
});
