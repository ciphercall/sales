import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import dayjs from "dayjs";
import TotalSalesDetails from "@/pages/chicks-sales/TotalSalesDetails.jsx";
import SalesReturnsDetails from "@/pages/chicks-sales/SalesReturnsDetails.jsx";

const styles = StyleSheet.create({
  page: { padding: 10, fontSize: 9, fontFamily: "Helvetica" },
  table: {
    display: "table",
    width: "auto",
    borderStyle: "solid",
    borderColor: "#000",
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  row: { flexDirection: "row", minHeight: 24 },
  col: {
    flex: 1,
    borderStyle: "solid",
    borderColor: "#000",
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderTopWidth: 1,
    textAlign: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  header: { backgroundColor: "#eee", fontWeight: "bold" },
});

const columnWidths = [
  0.4, // 0  ID
  1.2, // 1  Sector
  1.0, // 2  Date
  2.4, // 3  Distributor
  1.0, // 4  Sales Person
  0.8, // 5  Pre-Balance
  0.9, // 6  T.Amount
  0.9, // 7  D.Amount
  2.0, // 8  Payment
  0.8, // 9  C.Balance
  0.8, // 10 Cost
  0.9, // 11 Road
  0.7, // 12 Status
];

const Status = [
  { value: "delivered", label: "DLD" },
  { value: "Approved", label: "APD" },
  { value: "declined", label: "DND" },
  { value: "pending", label: "PD" },
];

const today = dayjs().format("DD-MM-YYYY");

const ChicksOrderPrint = ({ data }) => {
  // Totals calculation
  const totalAmount = data.reduce(
    (sum, row) => sum + Number(row.totalAmount || 0),
    0,
  );
  const totalDue = data.reduce(
    (sum, row) => sum + Number(row.dueAmount || 0),
    0,
  );
  const totalTransport = data.reduce(
    (sum, row) => sum + Number(row.transportCost || 0),
    0,
  );
  const totalOthers = data.reduce(
    (sum, row) => sum + Number((row.othersCost && row.othersCost[1]) || 0),
    0,
  );

  const allReturns = data.flatMap((record) => record.chicks_returns || []);
  const totalReturnAmount = allReturns.reduce(
    (sum, item) => sum + (item.return_amount || 0),
    0,
  );

  const totalPreviousBalance = data.reduce(
    (sum, row) => sum + Number(row.paymentStatements?.chicks?.closing || 0),
    0,
  );

  const totalPayment = data.reduce(
    (sum, row) =>
      sum +
      Number(
        row.paymentStatements?.chicks?.payments?.reduce(
          (sum, payment) => sum + parseFloat(payment?.amount || 0),
          0,
        ) || 0,
      ),
    0,
  );

  const totalClosingBalance =
    totalPreviousBalance + totalAmount - totalReturnAmount - totalPayment;

  const totalCost = totalTransport + totalOthers;

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Company Details */}
        <View style={{ marginBottom: 10, textAlign: "center" }}>
          <Text style={{ fontSize: 18, fontWeight: "bold" }}>
            Demo Trading Ltd.
          </Text>
          <Text style={{ fontSize: 12, marginTop: 2 }}>
            OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
          </Text>
          <Text style={{ fontSize: 12, marginTop: 1 }}>
            Mobile: +880 1700-000001, +880 1700-000005, +880 1700-000006 (Office), +880 2-000-0000
          </Text>
          <Text style={{ fontSize: 12, marginTop: 1 }}>
            FARM: 45 Industrial Estate, Gazipur, Mobile: +880 1700-000007
          </Text>
        </View>

        {/* Title */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: "bold" }}>
            Chicks Sales Order
          </Text>
          <Text style={{ fontSize: 10, fontWeight: "bold" }}>
            Date: {today}
          </Text>
        </View>

        {/* Table */}
        <View style={styles.table}>
          {/* Header Row */}
          <View style={[styles.row, styles.header]} wrap={false}>
            {[
              "ID",
              "Sector",
              "Date",
              "Distributor",
              "Sales Person",
              "Pre-B",
              "T.Amount",
              "D.Amount",
              "Payment",
              "C.Balance",
              "Cost",
              "Road",
              "Status",
            ].map((col, i) => (
              <View
                key={i}
                style={[
                  styles.col,
                  { flex: columnWidths[i], justifyContent: "center" },
                ]}
              >
                <Text>{col}</Text>
              </View>
            ))}
          </View>

          {/* Data Rows */}
          {data.map((row) => (
            <View style={styles.row} key={row.id} wrap={false}>
              {/* id */}
              <View style={[styles.col, { flex: columnWidths[0] }]}>
                <Text>{row.id}</Text>
              </View>

              {/* sector */}
              <View style={[styles.col, { flex: columnWidths[1] }]}>
                <Text>{row.chicksId || "—"}</Text>
                <Text>{row?.sector?.name || "—"}</Text>
                <Text>
                  {row.booking?.id ? `B: ${row.booking.cBookingId}` : "—"}
                </Text>
                <Text>Zone: {row?.cZone?.zoneName || "—"}</Text>
              </View>

              {/* date */}
              <View style={[styles.col, { flex: columnWidths[2] }]}>
                <Text>
                  INV:{" "}
                  {row.invoiceDate
                    ? dayjs(row.invoiceDate).format("DD-MM-YYYY")
                    : "—"}
                </Text>
                <Text>
                  DUE:{" "}
                  {row.dueDate ? dayjs(row.dueDate).format("DD-MM-YYYY") : "—"}
                </Text>
              </View>

              {/* distributor */}
              <View
                style={[
                  styles.col,
                  { paddingVertical: 2, flex: columnWidths[3] },
                ]}
              >
                <Text style={{ fontWeight: "bold", paddingBottom: 4 }}>
                  {row.dealer?.tradeName || "—"}
                </Text>
                {row.chicks_details?.map((item, i) => (
                  <Text key={i}>
                    {item.product?.shortName || "—"} [S: {item.saleQty}, Box:{" "}
                    {Math.ceil(item.boxQty || 0)}]
                  </Text>
                ))}

                {/* Return */}
                {row.chicks_returns.length > 0 && (
                  <Text
                    style={{
                      fontWeight: "bold",
                      paddingTop: 4,
                      paddingBottom: 2,
                    }}
                  >
                    Return:
                  </Text>
                )}
                {row.chicks_returns?.map((item, i) => (
                  <Text key={i}>
                    {item.product?.shortName || "—"} [S: {item?.return_qty},
                    Box: {Math.ceil(item?.return_box_qty || 0)}]
                  </Text>
                ))}
              </View>

              {/* sales person */}
              <View style={[styles.col, { flex: columnWidths[4] }]}>
                <Text>{row.employee?.employeeName || "—"}</Text>
              </View>

              {/*  "Previous B" */}
              <View style={[styles.col, { flex: columnWidths[5] }]}>
                <Text>{row?.paymentStatements.chicks?.closing || 0}</Text>
              </View>

              {/* total amount */}
              <View style={[styles.col, { flex: columnWidths[6] }]}>
                <Text>{row.totalAmount || 0}</Text>
                {row.chicks_returns.length > 0 && (
                  <Text>
                    -{" "}
                    {row.chicks_returns?.reduce(
                      (sum, item) => sum + item.return_amount,
                      0,
                    )}
                  </Text>
                )}

                {row.chicks_returns.length > 0 && (
                  <Text
                    style={{ fontWeight: "bold", borderTop: "1px solid #000" }}
                  >
                    {row.totalAmount -
                      row.chicks_returns?.reduce(
                        (sum, item) => sum + item.return_amount,
                        0,
                      )}
                  </Text>
                )}
              </View>

              {/* due amount */}
              <View style={[styles.col, { flex: columnWidths[7] }]}>
                <Text>{row.dueAmount || 0}</Text>
                {row.chicks_returns.length > 0 && (
                  <Text>
                    -{" "}
                    {row.chicks_returns?.reduce(
                      (sum, item) => sum + item.return_amount,
                      0,
                    )}
                  </Text>
                )}

                {row.chicks_returns.length > 0 && (
                  <Text
                    style={{
                      fontWeight: "bold",
                      borderTop: "0.5px solid #000",
                    }}
                  >
                    {row.dueAmount -
                      row.chicks_returns?.reduce(
                        (sum, item) => sum + item.return_amount,
                        0,
                      )}
                  </Text>
                )}
              </View>

              {/*Payment*/}
              <View style={[styles.col, { flex: columnWidths[8] }]}>
                {row?.paymentStatements?.chicks?.payments?.length > 0 ? (
                  row.paymentStatements.chicks.payments.map(
                    (payment, index) => (
                      <View
                        key={index}
                        style={{
                          borderTopWidth: index > 0 ? 1 : 0,
                          borderColor: "#000",
                          paddingTop: index > 0 ? 3 : 0,
                          marginTop: index > 0 ? 3 : 0,
                        }}
                      >
                        <Text
                          style={{
                            textAlign: "center",
                          }}
                        >
                          {payment?.paymentDate || "N/A"}
                        </Text>
                        <Text
                          style={{
                            textAlign: "center",
                          }}
                        >
                          {payment?.voucherNo || "N/A"}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "center",
                            alignSelf: "center",
                          }}
                        >
                          <Text>{payment?.amount || 0}</Text>
                          <Text
                            style={{
                              fontWeight: "bold",
                              color:
                                payment?.status === 0 ? "#92400e" : "#065f46",
                              backgroundColor:
                                payment?.status === 0 ? "#fef3c7" : "#d1fae5",
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              borderRadius: 999,
                              marginLeft: 2,
                            }}
                          >
                            {payment?.status === 0 ? "P" : "C"}
                          </Text>
                        </View>
                        <Text>{payment?.bankName || "N/A"}</Text>
                      </View>
                    ),
                  )
                ) : (
                  <Text>N/A</Text>
                )}
              </View>

              {/* Closing Balance */}
              <View style={[styles.col, { flex: columnWidths[9] }]}>
                {(() => {
                  const previousBalance = parseFloat(
                    row?.paymentStatements?.chicks?.closing || 0,
                  );
                  const totalAmount = parseFloat(row?.totalAmount || 0);
                  const totalReturnAmount = parseFloat(
                    row?.chicks_returns?.reduce(
                      (sum, item) => sum + item.return_amount,
                      0,
                    ) || 0,
                  );

                  // Sum all payments' amounts
                  const totalReceived =
                    row?.paymentStatements?.chicks?.payments?.reduce(
                      (sum, payment) => sum + parseFloat(payment?.amount || 0),
                      0,
                    );

                  const closingBalance =
                    previousBalance +
                    totalAmount -
                    totalReturnAmount -
                    totalReceived;

                  return (
                    <Text style={{ fontWeight: "bold" }}>
                      {closingBalance.toFixed(2)}
                    </Text>
                  );
                })()}
              </View>

              {/* cost */}
              <View style={[styles.col, { flex: columnWidths[10] }]}>
                <Text>TC: {row.transportCost || 0}</Text>
                {row.othersCost && row.othersCost[1] > 0 && (
                  <Text>
                    OC: {row.othersCost[0]} : {row.othersCost[1]}
                  </Text>
                )}
              </View>

              {/* road */}
              <View style={[styles.col, { flex: columnWidths[11] }]}>
                {Array.isArray(row?.routes) && row.routes.length > 0 ? (
                  row.routes.map((r, i) => <Text key={i}>{r?.name}</Text>)
                ) : (
                  <Text>—</Text>
                )}
              </View>

              {/* status */}
              <View style={[styles.col, { flex: columnWidths[12] }]}>
                <Text>P- {row.paymentStatus || "—"}</Text>
                <Text>
                  S-
                  {Status.find(
                    (s) =>
                      s.value.toLowerCase() ===
                      (row.status || "").toLowerCase(),
                  )?.label || "—"}
                </Text>
              </View>
            </View>
          ))}

          {/* Totals Row */}
          <View
            style={[
              styles.row,
              { backgroundColor: "#eee", fontWeight: "bold" },
            ]}
          >
            {[
              "Total",
              "—",
              "—",
              "—",
              "—",
              totalPreviousBalance,
              totalAmount - totalReturnAmount,
              totalDue - totalReturnAmount,
              totalPayment,
              totalClosingBalance.toFixed(1),
              totalCost,
              "—",
              "—",
              "—",
            ].map((val, i) => (
              <View
                key={i}
                style={[
                  styles.col,
                  { flex: columnWidths[i], justifyContent: "center" },
                ]}
              >
                <Text>{val}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Summary Section */}
        <View
          style={{
            marginTop: 10,
            flexDirection: "row",
            justifyContent: "space-between",
            width: "100%",
            gap: 10,
          }}
        >
          <TotalSalesDetails data={data} />
          <SalesReturnsDetails data={data} />
        </View>
      </Page>
    </Document>
  );
};

export default ChicksOrderPrint;
