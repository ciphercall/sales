import { Chart } from "chart.js";

export async function printDistributionReport(
  element,
  { includeTable = true } = {},
) {
  if (!element || document.getElementById("distribution-report-print")) return;
  const clone = element.cloneNode(true);
  clone.id = "distribution-report-print";
  if (!includeTable) clone.querySelector(".report-details-table")?.remove();
  clone.style.setProperty("page", "distribution-report", "important");
  const charts = clone.querySelector(".report-chart-grid");
  const road = clone.querySelector(".report-road-chart");
  if (charts && road) charts.append(road);
  const originals = element.querySelectorAll("canvas");
  clone.querySelectorAll("canvas").forEach((canvas, index) => {
    const image = document.createElement("img");
    const source = originals[index];
    const chart = Chart.getChart(source);
    const originalSize = chart
      ? { width: chart.width, height: chart.height }
      : null;
    try {
      if (chart) {
        const fullWidth = Math.round(((297 - 12) * 96) / 25.4);
        chart.resize(
          index === 0
            ? fullWidth - 22
            : index === 1
              ? (fullWidth - 20) / 3 - 22
              : ((fullWidth - 20) * 2) / 3 - 12,
          index === 0 ? 180 : 140,
        );
        chart.update("none");
      }
      image.src = source.toDataURL("image/png");
    } finally {
      if (chart && originalSize) {
        chart.resize(originalSize.width, originalSize.height);
        chart.update("none");
      }
    }
    image.alt = "Distribution chart";
    image.style.cssText = "width:100%;height:100%;object-fit:contain";
    canvas.replaceWith(image);
  });
  document.body.append(clone);
  document.body.classList.add("printing-distribution-report");
  try {
    await Promise.all(
      Array.from(clone.querySelectorAll("img")).map((image) =>
        image.decode?.().catch(() => {}),
      ),
    );
    window.print();
  } finally {
    clone.remove();
    document.body.classList.remove("printing-distribution-report");
  }
}
