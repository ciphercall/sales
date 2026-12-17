import React from "react";
import { Text, View } from "@react-pdf/renderer";

const FakeBarcode = ({ value, w = 110, h = 20 }) => {
  // bar width
  const barWidth = 1.5;
  const gapWidth = 1.5;
  const totalBars = Math.floor(w / (barWidth + gapWidth));

  return (
    <View style={{ alignItems: "center" }}>
      {/* Bars */}
      <View
        style={{
          flexDirection: "row",
          width: w,
          height: h,
          overflow: "hidden",
        }}
      >
        {Array.from({ length: totalBars }).map((_, i) => (
          <View
            key={i}
            style={{
              width: barWidth,
              height: h,
              backgroundColor: "black",
              marginRight: gapWidth,
            }}
          />
        ))}
      </View>

      {/* Value text below */}
      <Text
        style={{
          fontSize: 8,
          marginTop: 2,
          letterSpacing: 1.5,
        }}
      >
        {value}
      </Text>
    </View>
  );
};

export default FakeBarcode;
