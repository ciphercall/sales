import React from "react";
import { View, Text, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  table: {
    display: "table",
    width: "auto",
    borderStyle: "solid",
    borderColor: "#000",
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    minHeight: 24,
  },
  header: {
    backgroundColor: "#eee",
    fontWeight: "bold",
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
    fontSize: 9,
  },
  colSerial: { flex: 0.5 },
  colProduct: { flex: 2.5 },
  colQty: { flex: 1.5 },
  colBox: { flex: 1.5 },
  totalRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: "#000",
    backgroundColor: "#f2f2f2",
    minHeight: 24,
    alignItems: "center",
    fontWeight: "bold",
  },
});

const ProductDetailsPDF = ({ data }) => {
  // Flatten all products from main + sub deliveries
  const allProducts = data.flatMap((row) => [
    ...(row.mainDelivery?.delivery_details || []),
    ...(row.subDeliveries?.flatMap((s) => s.delivery_details) || []),
  ]);

  // Group by product shortName
  const productMap = {};
  allProducts.forEach((item) => {
    const key = item.product?.shortName || "Unknown";
    const qty = parseFloat(item.sQty || 0);
    const boxCount = qty / parseFloat(item.product?.sizeOrWeight || 1);
    if (!productMap[key]) {
      productMap[key] = { name: key, totalQty: 0, totalBox: 0 };
    }
    productMap[key].totalQty += qty;
    productMap[key].totalBox +=
      boxCount % 1 !== 0 ? Math.floor(boxCount) + 1 : boxCount;
  });

  const groupedProducts = Object.values(productMap);

  // Overall totals
  const grandTotalQty = groupedProducts.reduce((sum, p) => sum + p.totalQty, 0);
  const grandTotalBox = groupedProducts.reduce((sum, p) => sum + p.totalBox, 0);

  return (
    <View style={styles.table}>
      {/* Table Header */}
      <View style={[styles.row, styles.header]} wrap={false}>
        <View style={[styles.col, styles.colSerial]}>
          <Text>#</Text>
        </View>
        <View style={[styles.col, styles.colProduct]}>
          <Text>Product Name</Text>
        </View>
        <View style={[styles.col, styles.colQty]}>
          <Text>Qty</Text>
        </View>
        <View style={[styles.col, styles.colBox]}>
          <Text>Box</Text>
        </View>
      </View>

      {/* Table Rows */}
      {groupedProducts.map((item, i) => (
        <View style={styles.row} key={`prod-${i}`} wrap={false}>
          <View style={[styles.col, styles.colSerial]}>
            <Text>{i + 1}</Text>
          </View>
          <View style={[styles.col, styles.colProduct]}>
            <Text>{item.name}</Text>
          </View>
          <View style={[styles.col, styles.colQty]}>
            <Text>{item.totalQty}</Text>
          </View>
          <View style={[styles.col, styles.colBox]}>
            <Text>{item.totalBox}</Text>
          </View>
        </View>
      ))}

      {/* Total Row */}
      {groupedProducts.length > 0 && (
        <View style={styles.totalRow}>
          <View style={[styles.col, styles.colSerial]}>
            <Text> </Text>
          </View>
          <View style={[styles.col, styles.colProduct]}>
            <Text>Total</Text>
          </View>
          <View style={[styles.col, styles.colQty]}>
            <Text>{grandTotalQty}</Text>
          </View>
          <View style={[styles.col, styles.colBox]}>
            <Text>{grandTotalBox}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default ProductDetailsPDF;
