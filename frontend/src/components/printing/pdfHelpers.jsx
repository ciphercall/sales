//

const BN_ZERO = "০".charCodeAt(0);
const EN_ZERO = "0".charCodeAt(0);

/** 0-9 কে বাংলা সংখ্যায় রূপান্তর করে */
export function toBnDigits(value, { fallback = "—" } = {}) {
  if (value === null || value === undefined || value === "") return fallback;
  const s = String(value);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= EN_ZERO && code <= EN_ZERO + 9) {
      out += String.fromCharCode(BN_ZERO + (code - EN_ZERO));
    } else {
      out += s[i];
    }
  }
  return out;
}

export function toBnPhone(phone, opts) {
  if (!phone) return opts?.fallback ?? "—";
  return toBnDigits(String(phone), opts);
}

export const nfc = (s) => (typeof s === "string" ? s.normalize("NFC") : s);
//

export const toNum = (v) => {
  const n = parseFloat(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};

export const fmtDec = (n) => {
  if (n == null || isNaN(n)) return "0";
  return Number.isInteger(n)
    ? String(n)
    : Number(n).toFixed(2).replace(/\.00$/, "");
};

export const safe = (v, fb = "—") =>
  v == null || String(v).trim() === "" ? fb : v;

export const qtyWithBoxes = (qtyRaw, sizeOrWeight) => {
  const q = toNum(qtyRaw) ?? 0;
  const w = toNum(sizeOrWeight);
  if (w && w > 0) {
    const boxes = q / w;
    return `${fmtDec(q)} Pcs / ${fmtDec(boxes)} Box`;
  }
  return `${fmtDec(q)} Pcs`;
};

export const joinDealerLine = (dealer) =>
  [dealer?.tradeName, dealer?.dealerCode, dealer?.contactPerson, dealer?.phone]
    .filter((v) => v != null && String(v).trim() !== "")
    .join(" - ") || "—";
