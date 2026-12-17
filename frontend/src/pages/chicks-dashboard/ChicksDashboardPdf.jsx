import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import grayscaleLogo from "@/assets/images/logo/logo.svg";

const styles = StyleSheet.create({
  page: {
    padding: 24,
    paddingTop: 115,
    paddingBottom: 40,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#202020",
  },
  header: {
    position: "absolute",
    top: 24,
    left: 24,
    right: 24,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: "#333333",
    textAlign: "center",
  },
  logo: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 52,
    height: 52,
    objectFit: "contain",
  },
  company: { fontSize: 16, fontWeight: "bold", marginBottom: 3 },
  title: { fontSize: 12, fontWeight: "bold", marginBottom: 8 },
  notes: { fontSize: 8, lineHeight: 1.4, marginBottom: 10, color: "#444444" },
  row: { flexDirection: "row", borderLeftWidth: 0.5, borderColor: "#cccccc" },
  cell: {
    padding: 5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#cccccc",
    flexGrow: 1,
    flexBasis: 0,
  },
  tableHeader: {
    backgroundColor: "#e5e5e5",
    fontWeight: "bold",
    borderTopWidth: 0.5,
    borderColor: "#cccccc",
  },
  footer: {
    position: "absolute",
    bottom: 15,
    left: 24,
    right: 24,
    borderTopWidth: 0.5,
    borderColor: "#cccccc",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
  },
});

// Helvetica has no taka glyph; spell out the currency in PDF text.
const text = (value) => String(value || "").replaceAll("৳", "Tk ");

function TableRow({ cells, header = false, repeat = false, index = 0 }) {
  return (
    <View
      fixed={repeat}
      wrap={false}
      style={[
        styles.row,
        header
          ? styles.tableHeader
          : { backgroundColor: index % 2 ? "#f7f7f7" : "#ffffff" },
      ]}
    >
      {cells.map((cell, i) => (
        <Text
          key={i}
          style={[styles.cell, { flexGrow: cell.span, textAlign: cell.align }]}
        >
          {text(cell.text)}
        </Text>
      ))}
    </View>
  );
}

export default function ChicksDashboardPdf({ preview, sections }) {
  return (
    <Document
      title="Chicks Sales Dashboard"
      author="Demo Trading Ltd."
    >
      {sections.map((section) => (
        <Page
          key={section.id}
          size="A4"
          orientation="landscape"
          style={styles.page}
        >
          <View fixed style={styles.header}>
            <Image src={grayscaleLogo} style={styles.logo} />
            <Text style={styles.company}>Demo Trading Ltd.</Text>
            <Text>
              OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
            </Text>
            <Text>+880 1700-000001 (Office) +880 1700-000013 (IP)</Text>
            <Text>
              Chicks Sales Dashboard | {preview.startDate} to {preview.endDate}
            </Text>
          </View>
          <Text style={styles.title}>{section.label}</Text>
          {section.notes && (
            <Text style={styles.notes}>{text(section.notes)}</Text>
          )}
          {section.charts.map((chart, index) => (
            <Image
              key={index}
              src={chart.src}
              style={{
                width: "100%",
                height: Math.min(330, (770 * chart.height) / chart.width),
                objectFit: "contain",
                marginBottom: 12,
              }}
            />
          ))}
          {section.tables.map((table, index) => (
            <View key={index} style={{ marginBottom: 12 }}>
              {table.headers.map((cells, row) => (
                <TableRow key={`head-${row}`} cells={cells} header repeat />
              ))}
              {table.rows.map((cells, row) => (
                <TableRow key={row} cells={cells} index={row} />
              ))}
              {table.footer.map((cells, row) => (
                <TableRow key={`foot-${row}`} cells={cells} header />
              ))}
            </View>
          ))}
          <View fixed style={styles.footer}>
            <Text>Generated: {preview.generatedAt}</Text>
            <Text
              render={({ pageNumber, totalPages }) =>
                `Page ${pageNumber} of ${totalPages}`
              }
            />
          </View>
        </Page>
      ))}
    </Document>
  );
}
