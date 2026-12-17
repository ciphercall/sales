import React from "react";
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
    paddingBottom: 38,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#202020",
  },
  company: {
    textAlign: "center",
    marginBottom: 16,
    paddingBottom: 12,
    fontSize: 9,
    lineHeight: 1.4,
    minHeight: 74,
    paddingHorizontal: 72,
    justifyContent: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: "#333333",
  },
  logo: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 62,
    height: 62,
    objectFit: "contain",
  },
  name: { fontSize: 17, fontWeight: "bold", marginBottom: 4 },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  title: { fontSize: 12, fontWeight: "bold" },
  muted: { color: "#555555", fontSize: 8 },
  balanceBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 3,
  },
  balanceLabel: { fontSize: 8, color: "#555555", marginRight: 8 },
  balance: { fontSize: 11, fontWeight: "bold" },
  row: {
    flexDirection: "row",
    borderLeftWidth: 0.5,
    borderLeftColor: "#cccccc",
  },
  cell: {
    padding: 6,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#cccccc",
  },
  header: {
    backgroundColor: "#e5e5e5",
    fontWeight: "bold",
    borderTopWidth: 0.5,
    borderTopColor: "#cccccc",
  },
  strong: { fontWeight: "bold" },
  detail: { marginTop: 3, color: "#444444" },
  total: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 10,
    backgroundColor: "#eeeeee",
    marginTop: 10,
    fontWeight: "bold",
  },
  signatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 38,
  },
  signature: {
    borderTopWidth: 0.5,
    borderTopColor: "#777777",
    paddingTop: 6,
    width: 155,
    textAlign: "center",
  },
  footer: {
    position: "absolute",
    bottom: 15,
    left: 24,
    right: 24,
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: "#cccccc",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#555555",
  },
});

const value = (input) =>
  input === null || input === undefined || input === "" ? "N/A" : String(input);
const yes = (input) =>
  input === true ||
  input === 1 ||
  ["yes", "true", "1"].includes(String(input).toLowerCase());
const amount = (input) => (Number.isFinite(Number(input)) ? Number(input) : 0);
const money = (input) =>
  amount(input).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const columns = [
  ["ID", 5],
  ["Company / Holder", 17],
  ["Bank / Account", 23],
  ["Account Type", 15],
  ["Contact / Address", 17],
  ["Balance", 13],
  ["Status / Note", 10],
];

function BankCells({ bank }) {
  const cells = [
    <Text>{value(bank.id)}</Text>,
    <>
      <Text style={styles.strong}>{value(bank.company?.nameEn)}</Text>
      <Text style={styles.detail}>Holder: {value(bank.accountHolder)}</Text>
    </>,
    <>
      <Text style={styles.strong}>
        {value(bank.bankName)} ({value(bank.shortName)})
      </Text>
      <Text style={styles.detail}>A/C: {value(bank.accountNo)}</Text>
      <Text style={styles.detail}>Branch: {value(bank.bankBranch)}</Text>
      <Text style={styles.detail}>Routing: {value(bank.routingNo)}</Text>
    </>,
    <>
      <Text style={styles.strong}>{value(bank.bankaAccountType)}</Text>
      <Text style={styles.detail}>Cash: {yes(bank.isCash) ? "Yes" : "No"}</Text>
      <Text style={styles.detail}>
        Mobile banking: {yes(bank.isMobileBanking) ? "Yes" : "No"}
      </Text>
    </>,
    <>
      <Text>{value(bank.contactNo)}</Text>
      <Text style={styles.detail}>{value(bank.bankAddress)}</Text>
    </>,
    <Text style={styles.strong}>{money(bank.partyCurrentBalance)}</Text>,
    <>
      <Text style={styles.strong}>{value(bank.status)}</Text>
      <Text style={styles.detail}>Note: {value(bank.note)}</Text>
    </>,
  ];
  return columns.map(([label, width], index) => (
    <View
      key={label}
      style={[
        styles.cell,
        {
          width: `${width}%`,
          textAlign: label === "Balance" ? "right" : "left",
        },
      ]}
    >
      {cells[index]}
    </View>
  ));
}

export default function BankListPdf({ data = [], generatedAt }) {
  const totalBalance = data.reduce(
    (sum, bank) => sum + amount(bank.partyCurrentBalance),
    0,
  );
  return (
    <Document title="Bank List" author="Demo Trading Ltd.">
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.company}>
          <Image src={grayscaleLogo} style={styles.logo} />
          <Text style={styles.name}>Demo Trading Ltd.</Text>
          <Text>
            OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
          </Text>
          <Text>+880 1700-000001 (Office) +880 1700-000013 (IP)</Text>
          <Text>
            FACTORY: 45 Industrial Estate, Gazipur, Mobile:
            +880 1700-000002
          </Text>
        </View>
        <View style={styles.heading}>
          <Text style={styles.title}>Bank List</Text>
          <Text style={styles.muted}>
            Date: {generatedAt} | {data.length} bank accounts
          </Text>
          <View style={styles.balanceBox}>
            <Text style={styles.balanceLabel}>Total Balance</Text>
            <Text style={styles.balance}>{money(totalBalance)}</Text>
          </View>
        </View>
        <View style={[styles.row, styles.header]} fixed>
          {columns.map(([label, width]) => (
            <Text key={label} style={[styles.cell, { width: `${width}%` }]}>
              {label}
            </Text>
          ))}
        </View>
        {data.map((bank, index) => (
          <View
            key={bank.id ?? index}
            style={[
              styles.row,
              { backgroundColor: index % 2 ? "#f7f7f7" : "#ffffff" },
            ]}
            wrap={false}
          >
            <BankCells bank={bank} />
          </View>
        ))}
        {!data.length && <Text style={{ padding: 12 }}>No data available</Text>}
        <View style={styles.total} wrap={false}>
          <Text>Total balance · {data.length} accounts</Text>
          <Text>{money(totalBalance)}</Text>
        </View>
        <View style={styles.signatures} wrap={false}>
          <Text style={styles.signature}>Prepared By</Text>
          <Text style={styles.signature}>Approved By</Text>
        </View>
        <View style={styles.footer} fixed>
          <Text>Demo Trading Ltd. · Bank List</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
