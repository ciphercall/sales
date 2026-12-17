import React from "react";
import { Text, View } from "@react-pdf/renderer";
import { styles } from "./pdfStyles.jsx";
import FakeBarcode from "./FakeBarcode.jsx";
import dayjs from "dayjs";
import { sectorLabel } from "@/services/SectorService";

const CompanyHeaderPDF = ({
  //date,
  invoiceDate,
  deliveryDate,
  challanNo,
  invoiceNo,
  copyLabel = "Office Copy",
  badge = "CHALLAN",
  poweredBy = "challan", // default
  sector,
  companyLabel = "CHICKS HATCHERY DISTRIBUTION", //add
}) => {
  // const d = date
  //   ? dayjs(date).format("DD-MM-YYYY")
  //   : dayjs().format("DD-MM-YYYY");
  const inv = invoiceDate ? dayjs(invoiceDate).format("DD-MM-YYYY") : "—";
  const del = deliveryDate ? dayjs(deliveryDate).format("DD-MM-YYYY") : "—";

  // Determine the number and label dynamically
  const number = poweredBy === "invoice" ? invoiceNo : challanNo;

  return (
    <View>
      {/* Header row */}
      <View
        style={{
          flexDirection: poweredBy === "company" ? "row" : "row",
          justifyContent:
            poweredBy === "company" ||
            poweredBy === "invoice" ||
            poweredBy === "challan"
              ? "space-between"
              : "center",
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        {/* Copy label */}
        {poweredBy === "challan" || poweredBy === "invoice" ? (
          <Text
            style={{
              fontSize: 10,
              fontWeight: "bold",
              backgroundColor: "#000",
              padding: "2px 5px",
              color: "#fff",
              borderRadius: "2px",
            }}
          >
            <Text style={{ fontFamily: "Bangla" }}>
              {" "}
              {copyLabel === "Office Copy" ? "অফিস কপি" : "কাস্টমার কপি"}
            </Text>
          </Text>
        ) : (
          <Text
            style={{
              width: 50,
            }}
          ></Text>
        )}

        {/* Company info */}
        <View style={{ alignItems: "center", textAlign: "center" }}>
          <Text style={styles.companyName}>
            Demo Trading Ltd.
          </Text>
          <Text style={{ textAlign: "center", fontSize: 9 }}>
            OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
          </Text>
          <Text style={{ textAlign: "center", fontSize: 9 }}>
            Mobile: +880 1700-000001, +880 1700-000005, +880 1700-000006 (Office) +880 2-000-0000
          </Text>
          <Text style={{ textAlign: "center", fontSize: 9 }}>
            FARM: 45 Industrial Estate, Gazipur, Mobile: +880 1700-000007
          </Text>
        </View>

        {/* Barcode */}
        {poweredBy === "challan" && <FakeBarcode value={number || "—"} />}
        {poweredBy === "invoice" && <FakeBarcode value={number || "—"} />}
      </View>

      {/* Info section */}
      <View style={styles.challanInfo}>
        {/* <Text>
          <Text style={{ fontWeight: "bold" }}>
            {poweredBy === "challan" && "Sector :"}
            {poweredBy === "invoice" && "Invoice No :"}
            {sector ? "Sector :" : "ALL SECTOR"}
          </Text>{" "}
          {sector && sector.label}
        </Text> */}
        <Text>
          <Text style={{ fontWeight: "bold" }}>
            {poweredBy === "challan" && "Sector :"}
            {poweredBy === "invoice" && "Invoice No :"}
            {!poweredBy && "Sector :"}
          </Text>{" "}
          {sector ? sectorLabel(sector) : ""}
        </Text>

        {poweredBy === "challan" && (
          <View style={styles.badge}>
            <Text>
              {badge === "SUB" ? "SUB-Dealer Challan" : "Main-Dealer Challan"}
            </Text>
          </View>
        )}

        {/* {poweredBy === "company" && (
          <View style={styles.badge}>
            <Text>Chicks Hatchery Distribution</Text>
          </View>
        )} */}

        {poweredBy === "Hatchery Group" && (
          <View style={styles.badge}>
            <Text style={{ textTransform: "uppercase" }}>{companyLabel}</Text>
          </View>
        )}

        <View>
          <Text>
            <Text style={{ fontWeight: "bold" }}>Invoice Date :</Text> {inv}
          </Text>
          <Text>
            <Text style={{ fontWeight: "bold" }}>Delivery Date :</Text> {del}
          </Text>

          {poweredBy === "company" && (
            <View
              style={{
                paddingTop: 5,
              }}
            >
              <Text style={{ fontWeight: "bold" }}>D : —</Text>
              <Text style={{ fontWeight: "bold" }}>H : —</Text>
              <Text style={{ fontWeight: "bold" }}>V : —</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

export default CompanyHeaderPDF;
