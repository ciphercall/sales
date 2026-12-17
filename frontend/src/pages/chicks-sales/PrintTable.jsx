import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import dayjs from "dayjs";

const styles = StyleSheet.create({
  page: { padding: 20, fontSize: 8, fontFamily: "Helvetica" },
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
    textAlign: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  header: { backgroundColor: "#eee", fontWeight: "bold" },
});

const columnWidths = [
  0.4, 1.0, 1.5, 2.0, 2.0, 1.0, 1.0, 1.0, 0.7, 1.0, 1.0, 1.0, 1.0, 0.8,
];
const Status = [
  { value: "delivered", label: "DLD" },
  { value: "Approved", label: "APD" },
  { value: "declined", label: "DND" },
];

const PrintTable = ({ data }) => {
  if (!data || !data.length)
    return (
      <Document>
        <Page>
          <Text>No data available</Text>
        </Page>
      </Document>
    );

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.table}>
          {/* Header */}
          <View style={[styles.row, styles.header]} wrap={false}>
            {[
              "ID",
              "S ID & S Point",
              "INV & DUE Date",
              "Dealer",
              "Sales Details",
              "Due Amount",
              "Total Amount",
              "Dis & VAT",
              "Cost",
              "Sales Person",
              "Road",
              "Note",
              "Payment Status",
              "Status",
            ].map((header, i) => (
              <View style={[styles.col, { flex: columnWidths[i] }]} key={i}>
                <Text>{header}</Text>
              </View>
            ))}
          </View>

          {/* Data rows */}
          {data.map((row, index) => (
            <View style={styles.row} key={row.id} wrap={false}>
              <View style={[styles.col, { flex: columnWidths[0] }]}>
                <Text>{index + 1}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[1] }]}>
                <Text>{row.chicksId || "—"}</Text>
                <Text>
                  S Qty:{" "}
                  {row.chicks_details?.reduce(
                    (sum, d) => sum + parseFloat(d.saleQty || 0),
                    0,
                  ) || "0"}
                </Text>
              </View>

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

              <View style={[styles.col, { flex: columnWidths[3] }]}>
                <Text>{row.dealer?.tradeName || "—"}</Text>
                <Text>{row.dealer?.dealerCode || "—"}</Text>
                <Text>{row.dealer?.phone || "—"}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[4] }]}>
                {row.chicks_details?.map((item, i) => (
                  <Text key={i}>
                    {item.product?.shortName || "—"} [S: {item.saleQty}, Box:{" "}
                    {Math.ceil(item.boxQty || 0)}]
                  </Text>
                ))}
              </View>

              <View style={[styles.col, { flex: columnWidths[5] }]}>
                <Text>{row.dueAmount || 0}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[6] }]}>
                <Text>{row.totalAmount || 0}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[7] }]}>
                <Text>
                  {row.discount || 0}% + {row.vat || 0}%
                </Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[8] }]}>
                <Text>
                  {parseFloat(row.subTotal || 0) +
                    parseFloat(row.transportCost || 0)}
                </Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[9] }]}>
                <Text>{row.employee?.employeeName || "—"}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[10] }]}>
                <Text>{row.cZone?.zoneName || "—"}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[11] }]}>
                <Text>{row.note || "—"}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[12] }]}>
                <Text>{row.paymentStatus || "—"}</Text>
              </View>

              <View style={[styles.col, { flex: columnWidths[13] }]}>
                <Text>
                  {Status.find(
                    (s) =>
                      s.value.toLowerCase() ===
                      (row.status || "").toLowerCase(),
                  )?.label || "—"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
};

export default PrintTable;
