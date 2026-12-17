import "@/utils/pdfBrowserRuntime";
import React from "react";
import {
  Document as PdfDocument,
  Page as PdfPage,
  Text,
  View,
  Image,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import { pdfColumnLines } from "./pdfColumnLines";
import banglaFont from "@/assets/scss/fonts/SolaimanLipi.ttf";

Font.register({ family: "BanglaPdf", src: banglaFont });
const banglaTextStyle = (text) =>
  /[\u0980-\u09FF]/.test(String(text ?? ""))
    ? { fontFamily: "BanglaPdf", fontWeight: 400 }
    : {};

const styles = StyleSheet.create({
  page: {
    padding: 10,
    paddingBottom: 24,
    fontFamily: "Helvetica",
    fontSize: 12,
    color: "#000000",
  },
  letterhead: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
  },
  logo: { width: 72, height: 72, objectFit: "contain", marginRight: 18 },
  companyDetails: { flex: 1, textAlign: "center" },
  logoBalance: { width: 72, marginLeft: 18 },
  company: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    textAlign: "center",
  },
  companyLine: { fontSize: 9, lineHeight: 1.5, marginBottom: 2 },
  officeLine: { fontSize: 8, lineHeight: 1.5, marginBottom: 3 },
  companyLabel: { fontFamily: "Helvetica-Bold" },
  reportHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 6,
  },
  title: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 8, marginBottom: 6 },
  row: {
    flexDirection: "row",
    borderLeftWidth: 0.6,
    borderRightWidth: 0.6,
    borderBottomWidth: 0.6,
    borderColor: "#000000",
    alignItems: "stretch",
  },
  header: {
    flexDirection: "row",
    fontFamily: "Helvetica-Bold",
    borderWidth: 0.6,
    borderColor: "#000000",
  },
  cell: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRightWidth: 0.6,
    borderColor: "#000000",
    justifyContent: "center",
    textAlign: "left",
  },
  primary: { fontFamily: "Helvetica-Bold", marginBottom: 4 },
  secondary: { fontSize: 11, marginBottom: 2 },
  status: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
    textTransform: "capitalize",
  },
  footer: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    textAlign: "right",
    fontSize: 8,
  },
  signatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 40,
    paddingHorizontal: 12,
  },
  signature: { width: "25%", textAlign: "center" },
  signatureLabel: {
    borderTopWidth: 0.7,
    borderTopColor: "#000000",
    paddingTop: 7,
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
  signatureDate: { fontSize: 8, marginTop: 6 },
  details: { borderWidth: 0.6, borderTopWidth: 0, borderColor: "#000000" },
  detailsHeading: {
    padding: 8,
    backgroundColor: "#f1f5f9",
    borderBottomWidth: 0.6,
    borderColor: "#000000",
  },
  detailsHeadingText: { fontSize: 9, fontFamily: "Helvetica-Bold" },
  detailField: { flexDirection: "row", alignItems: "stretch" },
  detailHeader: {
    borderBottomWidth: 0.6,
    borderColor: "#000000",
    backgroundColor: "#f8fafc",
  },
  detailCell: { padding: 8, borderRightWidth: 0.6, borderColor: "#000000" },
  detailLabel: { backgroundColor: "#f8fafc" },
  detailLabelText: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.4,
  },
  detailValueText: { fontSize: 7, lineHeight: 1.4 },
});
// PDF columns use plain text lines rather than interactive table cell components.
const TableDocument = ({
  title,
  columns,
  data,
  totalRows,
  logo,
  detailFields = [],
  getRowLabel,
  orientation = "landscape",
  maxDetailColumns,
  detailLayout = "table",
  compactHeader = true,
  summarySections = [],
  recordSections = [],
  recordTables = [],
}) => {
  const groupSize = Math.max(
    1,
    Math.floor(Number(maxDetailColumns) || detailFields.length || 1),
  );
  const detailGroups = Array.from(
    { length: Math.ceil(detailFields.length / groupSize) },
    (_, index) =>
      detailFields.slice(index * groupSize, (index + 1) * groupSize),
  );
  const scale = orientation === "portrait" ? 0.75 : 1;
  const reportStyles = Object.fromEntries(
    Object.entries(styles).map(([key, value]) => [
      key,
      value.fontSize ? { ...value, fontSize: value.fontSize * scale } : value,
    ]),
  );
  if (compactHeader) {
    const compact = {
      letterhead: { paddingBottom: 5 },
      logo: { width: 42, height: 42, marginRight: 10 },
      logoBalance: { width: 42, marginLeft: 10 },
      company: { fontSize: 14 * scale, marginBottom: 3 },
      officeLine: { fontSize: 6.5 * scale, lineHeight: 1.3, marginBottom: 1 },
      companyLine: { fontSize: 7 * scale, lineHeight: 1.3, marginBottom: 1 },
      reportHeading: { marginTop: 5, marginBottom: 3 },
      title: { fontSize: 9 * scale },
      subtitle: { fontSize: 6.5 * scale, marginBottom: 4 },
    };
    for (const [key, value] of Object.entries(compact))
      reportStyles[key] = { ...reportStyles[key], ...value };
  }
  const columnCellStyle = (column) => ({
    ...(column.paddingHorizontal != null
      ? { paddingHorizontal: column.paddingHorizontal }
      : {}),
    ...(column.paddingVertical != null
      ? { paddingVertical: column.paddingVertical }
      : {}),
    ...(column.align ? { textAlign: column.align } : {}),
  });
  const columnTextStyle = (column, row) => ({
    ...(column.primary === false
      ? { fontFamily: "Helvetica", fontWeight: 400 }
      : {}),
    ...(column.fontSize
      ? { fontSize: column.fontSize * scale, marginBottom: 0, lineHeight: 1.3 }
      : {}),
    ...(row && column.color ? { color: column.color(row) } : {}),
  });
  return (
    <PdfDocument title={title}>
      <PdfPage size="A4" orientation={orientation} style={reportStyles.page}>
        <View wrap={false}>
          <View style={reportStyles.letterhead}>
            {logo && <Image src={logo} style={reportStyles.logo} />}
            <View style={reportStyles.companyDetails}>
              <Text style={reportStyles.company}>
                Demo Trading Ltd.
              </Text>
              <Text style={reportStyles.officeLine}>
                <Text style={reportStyles.companyLabel}>OFFICE: </Text>123 Business Avenue, Suite 500, Dhaka-1217.
                +880 1700-000001 (Office) · +880 1700-000013 (IP)
              </Text>
              <Text style={reportStyles.companyLine}>
                <Text style={reportStyles.companyLabel}>FACTORY: </Text>45 Industrial Estate, Gazipur, Mobile: +880 1700-000002
              </Text>
            </View>
            <View style={reportStyles.logoBalance} />
          </View>
          <View style={reportStyles.reportHeading}>
            <Text style={reportStyles.title}>{title}</Text>
            <Text style={compactHeader ? { fontSize: 8 * scale } : undefined}>
              Date:{" "}
              {new Date().toLocaleDateString("en-GB").replaceAll("/", "-")}
            </Text>
          </View>
          <Text style={reportStyles.subtitle}>
            {data.length} displayed records of {totalRows} total records
          </Text>
        </View>
        {summarySections
          .filter(
            (section) =>
              section.title === "Applied filters" && section.fields.length,
          )
          .map((section) => (
            <Text
              key={section.title}
              style={{ fontSize: 8 * scale, marginBottom: 6, lineHeight: 1.3 }}
            >
              {section.fields
                .map((field) => `${field.label}: ${String(field.value ?? "—")}`)
                .join("  ·  ")}
            </Text>
          ))}
        {summarySections.some(
          (section) => section.title !== "Applied filters",
        ) && (
          <View
            wrap={false}
            style={{ flexDirection: "row", marginBottom: 8, gap: 8 }}
          >
            {summarySections
              .filter((section) => section.title !== "Applied filters")
              .map((section) =>
                section.inline ? (
                  <Text
                    key={section.title}
                    style={{
                      flex: 1,
                      fontSize: (section.fontSize || 7) * scale,
                      lineHeight: 1.3,
                    }}
                  >
                    {section.fields
                      .map(
                        (field) =>
                          `${field.label}: ${String(field.value ?? "—")}`,
                      )
                      .join("  ·  ")}
                  </Text>
                ) : (
                  <View
                    key={section.title}
                    style={{
                      flex: 1,
                      borderWidth: 0.6,
                      borderColor: "#64748b",
                      padding: section.compact ? 4 : 8,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Helvetica-Bold",
                        fontSize: (section.compact ? 8 : 9) * scale,
                        paddingBottom: section.compact ? 3 : 5,
                        marginBottom: section.compact ? 3 : 5,
                        borderBottomWidth: 0.4,
                        borderBottomColor: "#cbd5e1",
                      }}
                    >
                      {section.title}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                      {section.fields.map((field) => (
                        <View
                          key={field.label}
                          style={{
                            width: `${100 / (section.columns || 2)}%`,
                            paddingRight: 6,
                            marginBottom: section.compact ? 2 : 5,
                          }}
                        >
                          <Text
                            style={{
                              fontSize:
                                (section.labelFontSize ||
                                  (section.compact ? 6 : 7)) * scale,
                              color: "#475569",
                              marginBottom: section.compact ? 1 : 3,
                            }}
                          >
                            {field.label}
                          </Text>
                          <Text
                            style={{
                              fontSize:
                                (section.valueFontSize ||
                                  (section.compact ? 7 : 9)) * scale,
                            }}
                          >
                            {String(field.value ?? "—")}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ),
              )}
          </View>
        )}
        <View style={reportStyles.header} fixed>
          {columns.map((column, columnIndex) => (
            <View
              key={column.key}
              style={[
                reportStyles.cell,
                columnCellStyle(column),
                {
                  width: column.width,
                  borderRightWidth:
                    columnIndex === columns.length - 1 ? 0 : 0.6,
                },
              ]}
            >
              <Text
                style={[
                  columnTextStyle(column),
                  column.headerFontSize
                    ? { fontSize: column.headerFontSize }
                    : {},
                ]}
              >
                {column.headerLabel || column.label}
              </Text>
            </View>
          ))}
        </View>
        {data.map((row, index) => (
          <React.Fragment key={row.id ?? index}>
            <View
              style={reportStyles.row}
              wrap={false}
              minPresenceAhead={
                recordTables.length
                  ? 75
                  : detailFields.length || recordSections.length
                    ? 45
                    : 0
              }
            >
              {columns.map((column, columnIndex) => (
                <View
                  key={column.key}
                  style={[
                    reportStyles.cell,
                    columnCellStyle(column),
                    {
                      width: column.width,
                      borderRightWidth:
                        columnIndex === columns.length - 1 ? 0 : 0.6,
                    },
                  ]}
                >
                  {pdfColumnLines(column, row).map((line, lineIndex) => {
                    const structured =
                      line && typeof line === "object" && "value" in line;
                    const text = String(
                      structured ? (line.value ?? "—") : (line ?? "—"),
                    );
                    return (
                      <Text
                        key={lineIndex}
                        style={[
                          column.primary === false
                            ? reportStyles.secondary
                            : column.status && lineIndex === 0
                              ? reportStyles.status
                              : lineIndex === 0
                                ? reportStyles.primary
                                : reportStyles.secondary,
                          columnTextStyle(column, row),
                          banglaTextStyle(text),
                          column.singleLine
                            ? {
                                fontSize:
                                  Math.min(
                                    column.fontSize || 8,
                                    (((orientation === "portrait" ? 575 : 822) *
                                      parseFloat(column.width)) /
                                      100 -
                                      2 * (column.paddingHorizontal ?? 9)) /
                                      Math.max(1, text.length * 0.65),
                                  ) * scale,
                              }
                            : {},
                        ]}
                      >
                        {structured ? (
                          <>
                            <Text>{line.label}: </Text>
                            <Text
                              style={
                                line.boldValue
                                  ? { fontFamily: "Helvetica-Bold" }
                                  : undefined
                              }
                            >
                              {text}
                            </Text>
                          </>
                        ) : (
                          text
                        )}
                      </Text>
                    );
                  })}
                </View>
              ))}
            </View>
            {detailFields.length > 0 && (
              <View
                style={
                  detailLayout === "inline" || detailLayout === "sentence"
                    ? {
                        padding: detailLayout === "sentence" ? 2 : 4,
                        backgroundColor: "#f8fafc",
                        borderLeftWidth: 0.6,
                        borderRightWidth: 0.6,
                        borderBottomWidth: 0.6,
                        borderColor: "#000000",
                      }
                    : detailLayout === "compactGrid"
                      ? {
                          borderWidth: 0.6,
                          borderTopWidth: 0,
                          borderColor: "#000000",
                          padding: 3,
                        }
                      : reportStyles.details
                }
              >
                {detailLayout !== "sentence" && (
                  <View
                    style={
                      detailLayout === "inline" ||
                      detailLayout === "compactGrid"
                        ? { marginBottom: 3 }
                        : reportStyles.detailsHeading
                    }
                    wrap={false}
                    minPresenceAhead={25}
                  >
                    <Text style={reportStyles.detailsHeadingText}>
                      Details:{" "}
                      {getRowLabel?.(row) ||
                        row.cName ||
                        row.cId ||
                        `Record #${row.id ?? index + 1}`}
                    </Text>
                  </View>
                )}
                {detailLayout === "sentence" ? (
                  <Text
                    style={[
                      { fontSize: 7 * scale, lineHeight: 1.3 },
                      banglaTextStyle(
                        detailFields.map((field) => field.value(row)).join(" "),
                      ),
                    ]}
                  >
                    {detailFields
                      .map(
                        (field) =>
                          `${field.label}:${
                            String(field.value(row) ?? "-")
                              .replace(/\s+/g, " ")
                              .trim()
                              .replace(/^—$/, "-") || "-"
                          }`,
                      )
                      .join(" | ")}
                  </Text>
                ) : detailLayout === "inline" ? (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    {detailFields.map((field) => (
                      <View
                        key={field.key}
                        style={{
                          width: field.width || `${100 / detailFields.length}%`,
                          paddingRight: 4,
                        }}
                      >
                        <Text
                          style={[
                            { fontSize: 8 * scale, lineHeight: 1.3 },
                            banglaTextStyle(field.value(row)),
                          ]}
                        >
                          <Text
                            style={{
                              fontFamily: "Helvetica-Bold",
                              fontSize: 7.5 * scale,
                            }}
                          >
                            {field.label}:{"\u00a0"}
                          </Text>
                          {String(field.value(row) ?? "—") || "—"}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : detailLayout === "compactGrid" ? (
                  detailGroups.map((fields, groupIndex) => (
                    <View
                      key={groupIndex}
                      style={[
                        reportStyles.detailField,
                        reportStyles.detailHeader,
                      ]}
                      wrap={false}
                    >
                      {fields.map((field, fieldIndex) => (
                        <View
                          key={field.key}
                          style={{
                            width: field.width || `${100 / fields.length}%`,
                            paddingHorizontal: 3,
                            paddingVertical: 2,
                            borderRightWidth:
                              fieldIndex === fields.length - 1 ? 0 : 0.6,
                            borderBottomWidth: 0.6,
                            borderColor: "#cbd5e1",
                          }}
                        >
                          <Text
                            style={[
                              { fontSize: 7.5 * scale, lineHeight: 1.2 },
                              banglaTextStyle(field.value(row)),
                            ]}
                          >
                            <Text style={{ fontFamily: "Helvetica-Bold" }}>
                              {field.label}:{" "}
                            </Text>
                            {String(field.value(row) ?? "—") || "—"}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))
                ) : (
                  detailGroups.map((fields, groupIndex) => (
                    <View key={groupIndex}>
                      <View
                        style={[
                          reportStyles.detailField,
                          reportStyles.detailHeader,
                        ]}
                        wrap={false}
                        minPresenceAhead={25}
                      >
                        {fields.map((field, fieldIndex) => (
                          <View
                            key={field.key}
                            style={[
                              reportStyles.detailCell,
                              reportStyles.detailLabel,
                              {
                                width: field.width || `${100 / fields.length}%`,
                                ...(field.paddingHorizontal != null
                                  ? {
                                      paddingHorizontal:
                                        field.paddingHorizontal,
                                    }
                                  : {}),
                                ...(field.paddingVertical != null
                                  ? { paddingVertical: field.paddingVertical }
                                  : {}),
                                borderRightWidth:
                                  fieldIndex === fields.length - 1 ? 0 : 0.6,
                              },
                            ]}
                          >
                            <Text style={reportStyles.detailLabelText}>
                              {field.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                      <View style={reportStyles.detailField}>
                        {fields.map((field, fieldIndex) => (
                          <View
                            key={field.key}
                            style={[
                              reportStyles.detailCell,
                              {
                                width: field.width || `${100 / fields.length}%`,
                                ...(field.paddingHorizontal != null
                                  ? {
                                      paddingHorizontal:
                                        field.paddingHorizontal,
                                    }
                                  : {}),
                                ...(field.paddingVertical != null
                                  ? { paddingVertical: field.paddingVertical }
                                  : {}),
                                borderRightWidth:
                                  fieldIndex === fields.length - 1 ? 0 : 0.6,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                reportStyles.detailValueText,
                                ...(field.fontSize
                                  ? [{ fontSize: field.fontSize * scale }]
                                  : []),
                                banglaTextStyle(field.value(row)),
                              ]}
                            >
                              {String(field.value(row) ?? "—") || "—"}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
            {recordTables.length > 0 && (
              <View
                style={{
                  borderLeftWidth: 0.6,
                  borderRightWidth: 0.6,
                  borderBottomWidth: 0.6,
                  borderColor: "#000000",
                  backgroundColor: "#f8fafc",
                  paddingHorizontal: 6,
                  paddingBottom: 6,
                  marginBottom: 6,
                }}
              >
                {recordTables.map((table) => {
                  const entries = table.rows(row);
                  const footerValues =
                    entries.length && table.footerValue
                      ? table.columns.map((column) =>
                          table.footerValue(entries, column.key),
                        )
                      : [];
                  const totalWidth = table.columns.reduce(
                    (sum, column) => sum + (Number(column.weight) || 1),
                    0,
                  );
                  const width = (column) =>
                    `${((Number(column.weight) || 1) / totalWidth) * 100}%`;
                  return (
                    <View
                      key={table.key}
                      wrap={entries.length > 1}
                      style={{ paddingTop: 6, flexShrink: 0 }}
                    >
                      {table.showHeading !== false && (
                        <Text
                          minPresenceAhead={45}
                          style={{
                            fontSize: 8 * scale,
                            fontFamily: "Helvetica-Bold",
                            marginBottom: 4,
                          }}
                        >
                          {getRowLabel?.(row) ||
                            `Record #${row.id ?? index + 1}`}{" "}
                          — {table.label}
                        </Text>
                      )}
                      <View
                        wrap={false}
                        minPresenceAhead={25}
                        style={[
                          reportStyles.row,
                          {
                            backgroundColor: "#f1f5f9",
                            borderTopWidth: 0.6,
                            borderColor: "#000000",
                            flexShrink: 0,
                          },
                        ]}
                      >
                        {table.columns.map((column) => (
                          <View
                            key={column.key}
                            style={[
                              reportStyles.cell,
                              {
                                width: width(column),
                                ...columnCellStyle(column),
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize:
                                  (column.headerFontSize ??
                                    column.fontSize ??
                                    7) * scale,
                                fontFamily: "Helvetica-Bold",
                              }}
                            >
                              {column.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                      {entries.map((entry, index) => (
                        <View
                          key={entry.id ?? index}
                          wrap={false}
                          style={[reportStyles.row, { flexShrink: 0 }]}
                        >
                          {table.columns.map((column) => {
                            const value = column.value
                              ? column.value(entry)
                              : entry[column.key];
                            return (
                              <View
                                key={column.key}
                                style={[
                                  reportStyles.cell,
                                  {
                                    width: width(column),
                                    ...columnCellStyle(column),
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    {
                                      fontSize: (column.fontSize ?? 7) * scale,
                                      lineHeight: 1.3,
                                    },
                                    banglaTextStyle(value),
                                  ]}
                                >
                                  {String(value ?? "—") || "—"}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      ))}
                      {footerValues.some(
                        (value) => value != null && value !== "",
                      ) && (
                        <View
                          wrap={false}
                          style={[
                            reportStyles.row,
                            { backgroundColor: "#e2e8f0", flexShrink: 0 },
                          ]}
                        >
                          {table.columns.map((column, index) => (
                            <View
                              key={column.key}
                              style={[
                                reportStyles.cell,
                                {
                                  width: width(column),
                                  ...columnCellStyle(column),
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: (column.fontSize ?? 7) * scale,
                                  fontFamily: "Helvetica-Bold",
                                }}
                              >
                                {footerValues[index]}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                      {!entries.length && (
                        <View style={reportStyles.row}>
                          <Text style={{ padding: 6, fontSize: 7 * scale }}>
                            No records available.
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
            {recordSections.map((section) => {
              const values = section.values(row);
              if (section.hideWhenEmpty && !values.length) return null;
              if (section.inline)
                return (
                  <View
                    key={section.title || "inline-details"}
                    style={{
                      borderWidth: 0.6,
                      borderTopWidth: 0,
                      borderColor: "#000000",
                      paddingHorizontal: 8,
                      paddingVertical: 5,
                    }}
                  >
                    <Text style={{ fontSize: 7 * scale }}>
                      <Text style={{ fontFamily: "Helvetica-Bold" }}>
                        Sector:{" "}
                      </Text>
                      {values.length ? values.join(", ") : "—"}
                    </Text>
                  </View>
                );
              return (
                <View
                  key={section.title}
                  style={{
                    borderWidth: 0.6,
                    borderTopWidth: 0,
                    borderColor: "#000000",
                    paddingHorizontal: 8,
                    paddingVertical: section.compact ? 3 : 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: (section.compact ? 7 : 8) * scale,
                      fontFamily: "Helvetica-Bold",
                      marginBottom: section.compact ? 2 : 6,
                    }}
                  >
                    {section.title}
                  </Text>
                  {values.length ? (
                    <View
                      style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}
                    >
                      {values.map((entry, entryIndex) => (
                        <View
                          key={entryIndex}
                          wrap={false}
                          style={{
                            borderWidth: 0.5,
                            borderColor: "#64748b",
                            borderRadius: 4,
                            paddingVertical: 4,
                            paddingHorizontal: 6,
                          }}
                        >
                          <Text
                            style={[
                              { fontSize: 7 * scale },
                              banglaTextStyle(entry),
                            ]}
                          >
                            {String(entry)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontSize: 7 * scale,
                        textAlign: section.emptyAlign || "left",
                      }}
                    >
                      {section.emptyMessage || "No details available."}
                    </Text>
                  )}
                </View>
              );
            })}
          </React.Fragment>
        ))}
        {!data.length && <Text style={{ padding: 20 }}>No records found.</Text>}
        <View style={reportStyles.signatures} wrap={false}>
          {["Prepared by", "Checked by", "Approved by"].map((label) => (
            <View key={label} style={reportStyles.signature}>
              <Text style={reportStyles.signatureLabel}>{label}</Text>
              <Text style={reportStyles.signatureDate}>
                Date: __________________
              </Text>
            </View>
          ))}
        </View>
        <Text
          style={reportStyles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
        />
      </PdfPage>
    </PdfDocument>
  );
};

export default TableDocument;
