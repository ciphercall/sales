import { expect, it } from "vitest";
import {
  allocationItem,
  allocationAmount,
} from "./from/ExpenseAllocationFields";

it("maps settlement expense inputs into the same allocation item fields", () => {
  const item = allocationItem({
    expenseHead: 42,
    description: "Travel",
    qty: 2,
    rate: 150,
    vatAmount: 15,
    taxAmount: 5,
    employeeId: 29,
    paymentMethod: "cash",
    paymentHead_id: 1197,
    departmentId: 3,
    vehicleId: 4,
    flockId: 5,
    costCenterId: 6,
    farmId: 7,
    projectId: 8,
  });
  expect(item).toMatchObject({
    ledgerId: 42,
    description: "Travel",
    employeeId: 29,
    payment_method: "cash",
    payment_head_id: 1197,
    departmentId: 3,
    vehicleId: 4,
    flockId: 5,
    costCenterId: 6,
    farmId: 7,
    projectId: 8,
  });
  expect(allocationAmount(item)).toBe(310);
});

it("defaults quantity and accepts the searched employee without changing an explicitly selected employee", () => {
  expect(allocationItem({ expenseHead: 42 }, 29)).toMatchObject({
    qty: 1,
    rate: 0,
    employeeId: 29,
  });
  expect(allocationItem({ employeeId: 125 }, 29).employeeId).toBe(125);
});
