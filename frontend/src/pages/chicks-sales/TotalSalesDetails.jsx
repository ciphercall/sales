import { Text, View, StyleSheet } from "@react-pdf/renderer";

// Define column widths (flex values)
const columnWidths = [2.5, 0.8, 0.8, 1.2]; // Product Name, Pcs, Box, AVP

const styles = StyleSheet.create({
  container: { width: "40%" },
  title: {
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
    paddingVertical: 5,
  },
  table: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#000",
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  headerRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#000",
    backgroundColor: "#eee",
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#000",
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  cell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  firstCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  lastCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    borderRightWidth: 0,
    borderColor: "#000",
  }),
  headerCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  headerFirstCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  headerLastCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderRightWidth: 0,
    borderColor: "#000",
  }),
  totalRow: {
    flexDirection: "row",
    backgroundColor: "#f5f5f5",
    borderTopWidth: 1,
    borderColor: "#000",
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  totalCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  totalFirstCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#000",
  }),
  totalLastCell: (width) => ({
    flex: width,
    padding: 4,
    fontSize: 8,
    fontWeight: "bold",
    borderRightWidth: 0,
    borderColor: "#000",
  }),
});

export default function TotalSalesDetails({ data }) {
  const details = data?.flatMap((order) => order.chicks_details || []) || [];

  // Aggregate by product
  const productMap = {};
  details.forEach((item) => {
    const name = item.product?.productName || "N/A";
    const pcs = parseFloat(item.saleQty || 0);
    const box = parseFloat(item.boxQty || 0);
    const price = parseFloat(item.salePrice || 0);

    if (!productMap[name]) productMap[name] = { pcs: 0, box: 0, priceList: [] };

    productMap[name].pcs += pcs;
    productMap[name].box += box;
    if (pcs > 0) productMap[name].priceList.push(price);
  });

  const rows = Object.entries(productMap).map(
    ([name, { pcs, box, priceList }]) => {
      const avp =
        priceList.length > 0
          ? (priceList.reduce((a, b) => a + b, 0) / priceList.length).toFixed(
              2,
            ) + "/-"
          : "--";
      return { name, pcs, box, avp };
    },
  );

  const totalPcs = rows.reduce((sum, r) => sum + r.pcs, 0);
  const totalBox = rows.reduce((sum, r) => sum + r.box, 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Total Sales Details</Text>
      <View style={styles.table}>
        {rows.length > 0 ? (
          <>
            {/* Table Header */}
            <View style={styles.headerRow}>
              <Text style={styles.headerFirstCell(columnWidths[0])}>
                Product Name
              </Text>
              <Text style={styles.headerCell(columnWidths[1])}>Pcs</Text>
              <Text style={styles.headerCell(columnWidths[2])}>Box</Text>
              <Text style={styles.headerLastCell(columnWidths[3])}>AVP</Text>
            </View>

            {/* Table Rows */}
            {rows.map((row, i) => (
              <View style={styles.row} key={i}>
                <Text style={styles.firstCell(columnWidths[0])}>
                  {row.name}
                </Text>
                <Text style={styles.cell(columnWidths[1])}>
                  {row.pcs.toLocaleString()}
                </Text>
                <Text style={styles.cell(columnWidths[2])}>
                  {row.box.toFixed(2)}
                </Text>
                <Text style={styles.lastCell(columnWidths[3])}>{row.avp}</Text>
              </View>
            ))}

            {/* Total Row */}
            <View style={styles.totalRow}>
              <Text style={styles.totalFirstCell(columnWidths[0])}>
                Total Quantity
              </Text>
              <Text style={styles.totalCell(columnWidths[1])}>
                {totalPcs.toLocaleString()}
              </Text>
              <Text style={styles.totalCell(columnWidths[2])}>
                {totalBox.toFixed(2)}
              </Text>
              <Text style={styles.totalLastCell(columnWidths[3])}>—</Text>
            </View>
          </>
        ) : (
          <View style={styles.row}>
            <Text style={styles.firstCell(columnWidths[0])}>
              No sales data available
            </Text>
            <Text style={styles.cell(columnWidths[1])}></Text>
            <Text style={styles.cell(columnWidths[2])}></Text>
            <Text style={styles.lastCell(columnWidths[3])}></Text>
          </View>
        )}
      </View>
    </View>
  );
}
