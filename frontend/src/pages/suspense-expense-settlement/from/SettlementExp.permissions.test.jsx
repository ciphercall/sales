import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import SettlementExp from "./SettlementExp";

const auth = vi.hoisted(() => ({ user: { permissions: [] } }));
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (select) => select({ auth, layout: { skin: "default" } }),
}));
vi.mock("@/pages/expened-desert/ExpenedDesertForm", () => ({
  emptyItem: () => ({}),
  useExpenditureLookups: () => ({ options: {} }),
}));
vi.mock("./ExpenseAllocationFields", () => ({
  default: () => <div>Expense allocation form</div>,
  allocationItem: (item) => item,
  allocationAmount: () => 0,
}));
vi.mock(
  "@/pages/suspense-expense-settlement/SettlementDataContext.jsx",
  () => ({
    useGlobalData: () => ({
      expensesAllData: [1],
      bankListsData: [1],
      fetchData: () => {},
    }),
  }),
);
vi.mock("@/pages/suspense-expense-settlement/labels.js", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));
afterEach(() => {
  cleanup();
  localStorage.removeItem("user");
});
const props = { data: [{ id: 1, amount: 10 }], setExpenses: () => {} };
it("hides the expense editor and edit action without permission, keeping expenses visible", () => {
  auth.user = { permissions: [] };
  localStorage.setItem("user", JSON.stringify(auth.user));
  render(<SettlementExp {...props} />);
  expect(screen.queryByText("Expense allocation form")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Edit expense 1" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Delete expense 1" }),
  ).toBeInTheDocument();
});
it("shows the expense editor and edit action with the dedicated permission", () => {
  auth.user = { permissions: ["exSettle.addExpense"] };
  localStorage.setItem("user", JSON.stringify(auth.user));
  render(<SettlementExp {...props} />);
  expect(screen.getByText("Expense allocation form")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Edit expense 1" }),
  ).toBeInTheDocument();
});
