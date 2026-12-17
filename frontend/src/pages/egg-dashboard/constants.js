// ── Date range presets ────────────────────────────────────────────────────────
export const RANGE_OPTIONS = [
  { label: "Today", value: "1" },
  { label: "Last 3 Days", value: "3" },
  { label: "Last 7 Days", value: "7" },
  { label: "Last 15 Days", value: "15" },
  { label: "Last 30 Days", value: "30" },
];

// ── Colour palette ────────────────────────────────────────────────────────────
// Each key → { s: solid stroke, f: transparent fill (area / hover bg) }
export const C = {
  skyBlue: { s: "#2563EB", f: "rgba(37,99,235,0.13)" }, // primary blue
  emerald: { s: "#059669", f: "rgba(5,150,105,0.13)" }, // green / success
  amber: { s: "#D97706", f: "rgba(217,119,6,0.13)" }, // amber / warning
  rose: { s: "#E11D48", f: "rgba(225,29,72,0.13)" }, // red / danger
  violet: { s: "#7C3AED", f: "rgba(124,58,237,0.13)" }, // purple
  teal: { s: "#0D9488", f: "rgba(13,148,136,0.13)" }, // teal
  orange: { s: "#EA580C", f: "rgba(234,88,12,0.13)" }, // orange
  fuchsia: { s: "#A21CAF", f: "rgba(162,28,175,0.13)" }, // magenta
  slate: { s: "#475569", f: "rgba(71,85,105,0.13)" }, // neutral
  indigo: { s: "#4338CA", f: "rgba(67,56,202,0.13)" }, // indigo
  lime: { s: "#4D7C0F", f: "rgba(77,124,15,0.13)" }, // lime
  pink: { s: "#BE185D", f: "rgba(190,24,93,0.13)" }, // pink
  cyan: { s: "#0E7490", f: "rgba(14,116,144,0.13)" }, // cyan
  yellow: { s: "#A16207", f: "rgba(161,98,7,0.13)" }, // yellow
};

// Ordered list used to auto-assign colours to products
export const PROD_COLOR_KEYS = [
  "skyBlue",
  "emerald",
  "amber",
  "rose",
  "violet",
  "teal",
  "orange",
  "fuchsia",
  "slate",
  "indigo",
  "lime",
  "pink",
  "cyan",
  "yellow",
];

// ── Product label short-names ─────────────────────────────────────────────────
export const PROD_LABEL_MAP = {
  "Comercial Brown Big Egg": "Big Egg",
  "Comercial Brown Medium Egg": "Medium Egg",
  "Comercial Brown Small Egg": "Small Egg",
  "Comercial Brown Misshape Egg": "Misshape Egg",
  "Breeder Brown Table Egg": "B.Table Egg",
  "Breeder Brown Broken Egg": "B.Broken Egg",
  "Comercial Brown Liquid Egg": "Liquid Egg",
  "Comercial Brown Broken Egg": "Broken Egg",
  "Comercial Brown Double Egg": "Double Egg",
  "Comercial Brown Big Egg Box": "Big Egg Box",
  "Breeder Brown Double Egg": "B.Double Egg",
  "Breeder Brown Liquid Egg": "B.Liquid Egg",
  "Comercial Brown Wastage Egg": "Wastage Egg",
  "Breeder Brown Wastage Egg": "B.Wastage Egg",
};

// ── Formatters ────────────────────────────────────────────────────────────────
export const fmt = (n) => {
  if (n == null) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return Math.round(n).toLocaleString();
};

export const cur = (n) => {
  if (n == null) return "—";
  const sign = n < 0 ? "-" : "";
  return sign + "৳" + fmt(Math.abs(n));
};

export const shortDate = (str) => str?.slice(5) ?? str; // "2026-05-09" → "05-09"
export const shortLabel = (name) => PROD_LABEL_MAP[name] ?? name;

// ── Base Chart.js options factory ─────────────────────────────────────────────
export const baseOpts = (yFmt = (v) => fmt(v)) => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 400 },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "rgba(15,23,42,0.92)",
      titleColor: "#e2e8f0",
      bodyColor: "#cbd5e1",
      borderColor: "rgba(255,255,255,0.08)",
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: "#94a3b8",
        font: { size: 10 },
        maxRotation: 45,
        autoSkip: true,
        maxTicksLimit: 16,
      },
    },
    y: {
      grid: { color: "rgba(148,163,184,0.10)" },
      ticks: { color: "#94a3b8", font: { size: 10 }, callback: yFmt },
    },
  },
});
