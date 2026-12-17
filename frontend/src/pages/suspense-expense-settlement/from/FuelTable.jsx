import { DataTable, TableCard, TableFooter } from "@/components/table";
import dayjs from "dayjs";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
export default function FuelTable({ suspenses = [] }) {
  const { t } = useTranslation("translation", {
    keyPrefix: "settlements",
  });
  const totalQty = suspenses.reduce(
    (sum, s) => sum + Number(s.fuel_qty || 0),
    0,
  );
  const totalAmount = suspenses.reduce(
    (sum, s) => sum + Number(s.total_amount || 0),
    0,
  );
  const columns = [
    {
      key: "id",
      header: <>#</>,
      render: (s, i) => <>{i + 1}</>,
      cellClassName: "",
    },
    {
      key: "date",
      header: <>{t("date")}</>,
      render: (s, i) => <>{dayjs(s.fuel_date).format("DD MMM YYYY")}</>,
      cellClassName: "",
    },
    {
      key: "fuel",
      header: <>{t("fuel")}</>,
      render: (s, i) => <>{s.fuel?.fuel_name}</>,
      cellClassName: "",
    },
    {
      key: "quantity",
      header: <>{t("quantity_short")}</>,
      render: (s, i) => <>{s.fuel_qty}</>,
      cellClassName: "text-right",
    },
    {
      key: "price",
      header: <>{t("unit_price")}</>,
      render: (s, i) => <>{s.unit_price}</>,
      cellClassName: "text-right",
    },
    {
      key: "total",
      header: <>{t("total")}</>,
      render: (s, i) => <>{parseFloat(s.total_amount).toFixed(2)}</>,
      cellClassName: "text-right",
    },
    {
      key: "odometer",
      header: <>{t("odometer")}</>,
      render: (s, i) => <>{s.odometer}</>,
      cellClassName: "text-right",
    },
    {
      key: "source",
      header: <>{t("source")}</>,
      render: (s, i) => <>{s.source_type}</>,
      cellClassName: "",
    },
    {
      key: "payment",
      header: <>{t("payment")}</>,
      render: (s, i) => <>{s.payment_source}</>,
      cellClassName: "",
    },
    {
      key: "voucher",
      header: <>{t("voucher")}</>,
      render: (s, i) => <>{s.voucher_no}</>,
      cellClassName: "",
    },
    {
      key: "head",
      header: <>{t("account_head")}</>,
      render: (s, i) => <>{s.account_head?.name}</>,
      cellClassName: "",
    },
    {
      key: "status",
      header: <>{t("status")}</>,
      render: (s, i) => <>{s.status}</>,
      cellClassName: "",
    },
    {
      key: "createdBy",
      header: <>{t("created_by")}</>,
      render: (s, i) => <>{s.crBy}</>,
      cellClassName: "",
    },
    {
      key: "createdAt",
      header: <>{t("created_at")}</>,
      render: (s, i) => (
        <>{dayjs(s.created_at).format("DD MMM YYYY, hh:mm A")}</>
      ),
      cellClassName: "",
    },
  ];
  return (
    <TableCard title={t("outside_fuel_details")}>
      <DataTable
        columns={columns}
        data={suspenses}
        footer={
          <TableFooter>
            <tr>
              <td colSpan={3} className="px-2 text-right">
                {t("total")}:
              </td>

              <td className="px-2 text-right">{totalQty}</td>

              <td className="px-2"></td>

              <td className="px-2 text-right">{totalAmount.toFixed(2)}</td>

              <td colSpan={8}></td>
            </tr>
          </TableFooter>
        }
      />
    </TableCard>
  );
}
