import { Text, View, StyleSheet } from "@react-pdf/renderer";

const columnWidths = [
  0.4, // Id
  1.3, // Name
  1.1, // Qty
  1.0, // Box
  0.8, // Price
  1.0, // Total
];

const styles = StyleSheet.create({
  container: { width: "60%" },
  title: {
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
    paddingVertical: 5,
  },
  table: { marginTop: 8, borderWidth: 1, borderColor: "#000" },
  headerRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#000",
    backgroundColor: "#eee",
  },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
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
  totalRow: {
    flexDirection: "row",
    backgroundColor: "#f5f5f5",
    borderTopWidth: 1,
    borderColor: "#000",
  },
});

export default function SalesReturnsDetails({ data }) {
  const allReturns = data.flatMap((record) => record.chicks_returns || []);

  const totalQty = allReturns.reduce(
    (sum, item) => sum + (item.return_qty || 0),
    0,
  );
  const totalBox = allReturns.reduce(
    (sum, item) => sum + (item.return_box_qty || 0),
    0,
  );
  const totalAmount = allReturns.reduce(
    (sum, item) => sum + (item.return_amount || 0),
    0,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sales Returns Details</Text>
      <View style={styles.table}>
        {allReturns.length > 0 ? (
          <>
            {/* Header */}
            <View style={styles.headerRow}>
              <Text style={styles.firstCell(columnWidths[0])}>Id</Text>
              <Text style={styles.cell(columnWidths[1])}>Name</Text>
              <Text style={styles.cell(columnWidths[2])}>Qty</Text>
              <Text style={styles.cell(columnWidths[3])}>Box</Text>
              <Text style={styles.cell(columnWidths[4])}>Price</Text>
              <Text style={styles.lastCell(columnWidths[5])}>Total</Text>
            </View>

            {/* Rows */}
            {allReturns.map((row, i) => (
              <View style={styles.row} key={i}>
                <Text style={styles.firstCell(columnWidths[0])}>
                  {row.product.id}
                </Text>
                <Text style={styles.cell(columnWidths[1])}>
                  {row.product.productName}
                </Text>
                <Text style={styles.cell(columnWidths[2])}>
                  {row.return_qty}
                </Text>
                <Text style={styles.cell(columnWidths[3])}>
                  {row.return_box_qty}
                </Text>
                <Text style={styles.cell(columnWidths[4])}>
                  {row.sale_price}
                </Text>
                <Text style={styles.lastCell(columnWidths[5])}>
                  {row.return_amount}
                </Text>
              </View>
            ))}

            {/* Total */}
            <View style={styles.totalRow}>
              <Text style={styles.firstCell(columnWidths[0])}>Total</Text>
              <Text style={styles.cell(columnWidths[1])}></Text>
              <Text style={styles.cell(columnWidths[2])}>{totalQty}</Text>
              <Text style={styles.cell(columnWidths[3])}>{totalBox}</Text>
              <Text style={styles.cell(columnWidths[4])}></Text>
              <Text style={styles.lastCell(columnWidths[5])}>
                {totalAmount}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.row}>
            <Text style={styles.firstCell(columnWidths[0])}>
              No sales returns data available
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
