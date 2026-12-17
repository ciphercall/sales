# Expened Desert backend integration

The frontend module is at `/expened-deserts`, under Accounts. It mirrors Payment Received fields and response structures, with an independent service and permission namespace. These endpoints are proposed contracts; they have not been verified or implemented in this frontend repository. Do not route them to existing payment-receive records.

All endpoints use the existing ServiceBase API host, bearer authentication, and `/api/v2` prefix:

| Method | Path                               | Contract                                                               |
| ------ | ---------------------------------- | ---------------------------------------------------------------------- |
| GET    | `/expened-deserts`                 | Same filters as `pr-infos`; `{ data: [...], meta: { total } }`         |
| GET    | `/expened-deserts/next-voucher-no` | `{ voucherNo }`                                                        |
| GET    | `/expened-deserts/last-10`         | `paymentFor`, `chartOfHeadId`, optional `companyId`; `{ data: [...] }` |
| GET    | `/expened-deserts/:id`             | `{ data: record }`                                                     |
| POST   | `/expened-deserts`                 | Same create payload as Payment Received, including `payments`          |
| POST   | `/expened-desert-update/:id`       | Same update payload as Payment Received                                |
| DELETE | `/expened-deserts/:id`             | Delete only the new module's record                                    |
| POST   | `/expened-deserts/status/:id`      | `{ status }`                                                           |
| POST   | `/expened-deserts/multi-status`    | `{ ids, status }`                                                      |

Register static routes before `/:id`. Keep invoice response fields compatible with the source page (`payment_receive_invoice_list`).

Create these permission records in the backend and assign them through the existing roles system:

- `expenedDesert.create`
- `expenedDesert.read`
- `expenedDesert.update`
- `expenedDesert.delete`
- `expenedDesert.print`
- `expenedDesert.approved`
- `expenedDesert.authorized`
- `expenedDesert.finalApproved`

The frontend constants do not create database permission records. Enforce each action on the backend as well, including authorization/final approval and preventing an authorizer from approving their own record. Refresh the user's permissions after role changes.
