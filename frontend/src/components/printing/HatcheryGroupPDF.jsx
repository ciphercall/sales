import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import CompanyHeaderPDF from "@/components/printing/CompanyHeaderPDF.jsx";
import dayjs from "dayjs";
import ProductDetailsPDF from "@/pages/distributions/ProductDetailsPDF.jsx";

// ✅ Register Bangla font ONCE (outside component)
Font.register({
  family: "Bangla",
  fonts: [
    {
      src: `${window.location.origin}/fonts/static/NotoSansBengali-Regular.ttf`,
    },
    {
      src: `${window.location.origin}/fonts/static/NotoSansBengali-Bold.ttf`,
      fontWeight: "bold",
    },
  ],
});

const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontSize: 9,
    fontFamily: "Bangla", // ✅ default font set here
  },
  table: {
    display: "table",
    width: "auto",
    borderStyle: "solid",
    borderColor: "#000",
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  row: {
    flexDirection: "row",
    minHeight: 24,
  },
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
  header: {
    backgroundColor: "#eee",
    fontWeight: "bold",
  },
});

const columnWidths = [
  0.4, // ID
  1.2, // sector
  2.0, // Distribution
  2.5, // Products
  1.8, // Address
  1.3, // Note
  0.4, // Status
];

const Status = [
  { value: "delivered", label: "DLD" },
  { value: "Approved", label: "APD" },
  { value: "declined", label: "DND" },
  { value: "pending", label: "PND" },
];

const HatcheryGroupPDF = ({
  rows,
  invDate,
  selectedRoutes,
  selectedSector,
  companyLabel,
}) => {
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <CompanyHeaderPDF
          date={invDate}
          routes={selectedRoutes}
          sector={selectedSector}
          title="Hatchery Group"
          poweredBy="Hatchery Group"
          companyLabel={companyLabel}
        />

        <View style={styles.table}>
          {/* Header row */}
          <View style={[styles.row, styles.header]} wrap={false}>
            {[
              "ID",
              "Sector & Dates",
              "Distribution",
              "Products",
              "Address",
              "Note",
              "Status",
            ].map((col, i) => (
              <View
                style={[
                  styles.col,
                  { flex: columnWidths[i], justifyContent: "center" },
                ]}
                key={col}
              >
                <Text>{col}</Text>
              </View>
            ))}
          </View>

          {/* Data rows */}
          {rows.map((row, index) => (
            <View style={styles.row} key={row.id} wrap={false}>
              {/* ID */}
              <View style={[styles.col, { flex: columnWidths[0] }]}>
                <Text>{index + 1}</Text>
              </View>

              {/* Sector */}
              <View style={[styles.col, { flex: columnWidths[1] }]}>
                <Text style={{ fontSize: 8 }}>
                  S ID:{" "}
                  {row?.chicks
                    ? typeof row.chicks === "string"
                      ? row.chicks
                      : row.chicks.chicksId
                    : "—"}
                </Text>
                <Text>{row.sector || "—"}</Text>
                <Text>
                  IN D:{" "}
                  {row?.invoiceDate
                    ? dayjs(row?.invoiceDate).format("DD-MM-YYYY")
                    : "—"}
                </Text>
                <Text>
                  Dl D:{" "}
                  {row?.deliveryDate
                    ? dayjs(row?.deliveryDate).format("DD-MM-YYYY")
                    : "—"}
                </Text>
              </View>

              {/* Distribution */}
              <View style={[styles.col, { flex: columnWidths[2] }]}>
                {row.mainDelivery && (
                  <Text
                    style={{
                      textAlign: "center",
                      borderBottomWidth: row.subDeliveries?.length ? 1 : 0,
                      borderColor: "#000",
                    }}
                  >
                    (M) {row.mainDelivery.dealer?.tradeName || "—"}{" "}
                    {row.mainDelivery.dealer?.dealerCode || "—"} —{" "}
                    {row.mainDelivery?.recPhone}
                  </Text>
                )}
                {row.subDeliveries?.map((sub, subIndex) => (
                  <Text
                    key={sub.id || subIndex}
                    style={{
                      textAlign: "center",
                      borderBottomWidth:
                        subIndex < row.subDeliveries.length - 1 ? 1 : 0,
                      borderColor: "#000",
                    }}
                  >
                    (S) {sub.recName || "—"} — {sub.recPhone || "—"}
                  </Text>
                ))}
              </View>

              {/* Products */}
              <View style={[styles.col, { flex: columnWidths[3] }]}>
                {/* Main delivery products */}
                {row.mainDelivery && (
                  <View
                    style={{
                      borderBottomWidth: row.subDeliveries?.length ? 1 : 0,
                      borderColor: "#000",
                    }}
                  >
                    {row.mainDelivery?.delivery_details?.map((item, i) => {
                      const boxCount =
                        parseFloat(item.sQty || 0) /
                        parseFloat(item.product?.sizeOrWeight || 1);
                      return (
                        <View key={`main-${i}`} style={{ marginBottom: 2 }}>
                          {/* Line 1: Product name + Batch No */}
                          <Text
                            style={{
                              textAlign: "center",
                              fontWeight: "bold",
                              fontSize: 8,
                            }}
                          >
                            {item.product?.shortName || "—"}{" "}
                            {item.batchNo ? `(B: ${item.batchNo})` : ""}
                          </Text>

                          {/* Line 2: Sale Qty + Box */}
                          <Text
                            style={{
                              textAlign: "center",
                              fontWeight: "bold",
                              fontSize: 9,
                            }}
                          >
                            S: {item.sQty} | Box:{" "}
                            {boxCount % 1 !== 0
                              ? Math.floor(boxCount) + 1
                              : boxCount}
                          </Text>
                        </View>
                      );
                    })}

                    {/* ✅ Show total for main delivery */}
                    {row.mainDelivery?.delivery_details?.length > 1 && (
                      <Text
                        style={{
                          textAlign: "center",
                          marginTop: 3,
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      >
                        Total Sale:{" "}
                        {row.mainDelivery.delivery_details.reduce(
                          (sum, item) => sum + parseFloat(item.sQty || 0),
                          0,
                        )}{" "}
                        | Total Box:{" "}
                        {row.mainDelivery.delivery_details.reduce(
                          (sum, item) => {
                            const boxCount =
                              parseFloat(item.sQty || 0) /
                              parseFloat(item.product?.sizeOrWeight || 1);
                            return (
                              sum +
                              (boxCount % 1 !== 0
                                ? Math.floor(boxCount) + 1
                                : boxCount)
                            );
                          },
                          0,
                        )}
                      </Text>
                    )}
                  </View>
                )}

                {/* Sub deliveries products */}
                {row.subDeliveries?.map((sub, subIndex) => (
                  <View
                    key={sub.id}
                    style={{
                      borderBottomWidth:
                        subIndex < row.subDeliveries.length - 1 ? 1 : 0,
                      borderColor: "#000",
                      paddingBottom: 2,
                    }}
                  >
                    {sub.delivery_details?.map((item, i) => {
                      const boxCount =
                        parseFloat(item.sQty || 0) /
                        parseFloat(item.product?.sizeOrWeight || 1);
                      return (
                        <View
                          key={`${sub.id}-${i}`}
                          style={{ paddingVertical: 1, marginBottom: 2 }}
                        >
                          {/* Line 1: product + batch */}
                          <Text
                            style={{
                              textAlign: "center",
                              fontWeight: "bold",
                              fontSize: 9,
                            }}
                          >
                            {item.product?.shortName || "—"}{" "}
                            {item.batchNo ? `(Batch: ${item.batchNo})` : ""}
                          </Text>

                          {/* Line 2: S & Box */}
                          <Text
                            style={{
                              textAlign: "center",
                              fontSize: 8,
                            }}
                          >
                            S: {item.sQty} | Box:{" "}
                            {(() => {
                              const size =
                                parseFloat(item.product?.sizeOrWeight || 0) ||
                                0;
                              const qty = parseFloat(item.sQty || 0) || 0;
                              const boxes =
                                size > 0 ? Math.ceil(qty / size) : 0;
                              return boxes;
                            })()}
                          </Text>
                        </View>
                      );
                    })}

                    {/* ✅ Show total for sub delivery */}
                    {sub.delivery_details?.length > 1 && (
                      <Text
                        style={{
                          textAlign: "center",
                          marginTop: 4,
                          fontSize: 10,
                          fontWeight: "bold",
                        }}
                      >
                        Total Sale:{" "}
                        {sub.delivery_details.reduce(
                          (sum, item) => sum + parseFloat(item.sQty || 0),
                          0,
                        )}{" "}
                        | Total Box:{" "}
                        {sub.delivery_details.reduce((sum, item) => {
                          const boxCount =
                            parseFloat(item.sQty || 0) /
                            parseFloat(item.product?.sizeOrWeight || 1);
                          return (
                            sum +
                            (boxCount % 1 !== 0
                              ? Math.floor(boxCount) + 1
                              : boxCount)
                          );
                        }, 0)}
                      </Text>
                    )}
                  </View>
                ))}
              </View>

              {/* Address */}
              <View style={[styles.col, { flex: columnWidths[4] }]}>
                {row.mainDelivery && (
                  <Text
                    style={{
                      textAlign: "center",
                      borderBottomWidth: row.subDeliveries?.length ? 1 : 0,
                      borderColor: "#000",
                      fontSize: 9.5,
                      fontFamily: "Bangla", // ✅ force Bangla font
                      fontWeight: "bold", // ✅ bold (semi-bold effect by size)
                    }}
                  >
                    {row.mainDelivery?.dAddress || "—"}
                  </Text>
                )}

                {row.subDeliveries?.map((sub, subIndex) => (
                  <Text
                    key={sub.id || subIndex}
                    style={{
                      textAlign: "center",
                      borderBottomWidth:
                        subIndex < row.subDeliveries.length - 1 ? 1 : 0,
                      borderColor: "#000",
                      fontSize: 9,
                      fontFamily: "Bangla", // ✅ use Bangla font
                      fontWeight: "normal", // ✅ lighter than main
                    }}
                  >
                    {sub.dAddress || "—"}
                  </Text>
                ))}
              </View>

              {/* Note */}
              <View style={[styles.col, { flex: columnWidths[5] }]}>
                <Text>{row.note || "—"}</Text>
              </View>

              {/* Status */}
              <View style={[styles.col, { flex: columnWidths[6] }]}>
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

        {/* Products Details */}
        <ProductDetailsPDF data={rows} />
      </Page>
    </Document>
  );
};

export default HatcheryGroupPDF;
