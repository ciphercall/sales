import React from "react";
import { Text, View } from "@react-pdf/renderer";
import { styles } from "./pdfStyles.jsx";
import LineItemsPDF from "./LineItemsPDF.jsx";
// import { joinDealerLine, safe } from "./pdfHelpers.jsx";
import {
  joinDealerLine,
  safe,
  toBnDigits,
  toBnPhone,
  nfc,
} from "./pdfHelpers.jsx";
import dayjs from "dayjs";

const ChallanBodyPDF = ({
  delivery,
  badge = "CHALLAN",
  mainDealer = null,
  poweredBy,
  saleDetails = [],
}) => {
  if (!delivery) return null;

  const d = delivery;
  const dealer = d?.dealer || {};
  const driverInfo = d?.driverInfo;
  const showOutDrv =
    d?.outDriverInfo && Object.values(d.outDriverInfo).some((v) => v);
  const isSub =
    d?.receiverType === "sub" || d?.role === "sub" || badge === "SUB";

  const mainDealerChunk =
    mainDealer && (mainDealer?.tradeName || mainDealer?.phone)
      ? ` ( ${[mainDealer?.tradeName, mainDealer?.phone]
          .filter((x) => x && String(x).trim() !== "")
          .join(" - ")})`
      : "";

  //
  const bnDealerLine =
    [
      nfc(d?.dealer?.tradeNameBn),
      nfc(d?.dealer?.addressBn),
      d?.dealer?.phone ? toBnPhone(d?.dealer?.phone) : null,
    ]
      .filter(Boolean)
      .join(" - ") || "—";

  return (
    <View>
      {/* Meta Information */}
      <View style={styles.metaContainer}>
        <View>
          <Text style={{ paddingRight: 10, width: "70%" }}>
            <Text>{isSub ? "Sub Dealer" : "Dealer"}</Text> :{" "}
            {isSub
              ? ([d?.recName, d?.recPhone, d?.dAddress]
                  .filter((v) => v && String(v).trim() !== "")
                  .join(" - ") || "—") + mainDealerChunk
              : joinDealerLine(dealer)}
          </Text>

          <Text style={{ fontFamily: "Bangla" }} wrap={false}>
            <Text style={{ fontWeight: "bold" }}>ডিলার</Text> :{" "}
            {bnDealerLine}{" "}
          </Text>

          {driverInfo?.name && (
            <Text>
              <Text style={{ fontWeight: "bold" }}>Driver</Text> :{" "}
              {[driverInfo?.name, driverInfo?.phone, driverInfo?.designation]
                .filter((v) => v && String(v).trim() !== "")
                .join(" · ")}
            </Text>
          )}
          {showOutDrv && (
            <Text>
              <Text style={{ fontWeight: "bold" }}>Out Driver</Text> :{" "}
              {[
                d?.outDriverInfo?.name,
                d?.outDriverInfo?.phone,
                d?.outDriverInfo?.address,
              ]
                .filter((v) => v && String(v).trim() !== "")
                .join(" · ")}
            </Text>
          )}
          <Text>
            <Text style={{ fontWeight: "bold", fontFamily: "Bangla" }}>
              Delivery Address
            </Text>{" "}
            : {safe(d?.dAddress)}
          </Text>
        </View>

        <View>
          {/* <Text>
            <Text style={{ fontWeight: "bold", fontFamily: "Bangla" }}>
              ডেলিভারি তারিখ
            </Text>
            :{" "}
            {d?.deliveryDate ? dayjs(d.deliveryDate).format("DD-MM-YYYY") : "—"}
          </Text> */}
          <Text>
            <Text style={{ fontWeight: "bold" }}>S O</Text> :{" "}
            {safe(d?.chicks?.employeeName)}
          </Text>
          <Text wrap={false}>
            <Text style={{ fontWeight: "bold" }}>Phone</Text> :{" "}
            {safe(d?.chicks?.employeePhone)}
          </Text>
          <Text>
            <Text style={{ fontWeight: "bold" }}>Road</Text> :{" "}
            {safe(d?.road?.name)}
          </Text>
          <Text>
            <Text style={{ fontWeight: "bold" }}>Vehicle</Text> :{" "}
            {safe(d?.vehicle?.vehicleNo)}
          </Text>
        </View>
      </View>

      {/* Items */}
      <LineItemsPDF
        details={d?.delivery_details}
        saleDetails={saleDetails}
        mode={isSub ? "sub" : "main"}
        poweredBy={poweredBy}
      />

      {/* Signatures */}
      <View style={styles.signatureRow}>
        {["Prepared By", "Approved By", "Delivered By", "Received By"].map(
          (lbl) => (
            <View key={lbl} style={styles.signatureBox}>
              <View style={styles.signatureLine} />
              <Text>{lbl}</Text>
            </View>
          ),
        )}
      </View>
    </View>
  );
};

export default ChallanBodyPDF;
