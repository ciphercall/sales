import labels from "@/pages/suspense-expense-settlement/labels.json";
const i18n = {
  language: "en",
  resolvedLanguage: "en",
  t(key, options = {}) {
    const value = key.split(".").reduce((node, part) => node?.[part], labels);
    const text =
      typeof value === "string" ? value : (options.defaultValue ?? key);
    return text.replace(
      /\{\{\s*(\w+)\s*\}\}/g,
      (_, name) => options[name] ?? "",
    );
  },
};
const translators = new Map();
export function useTranslation(namespace, { keyPrefix = "" } = {}) {
  if (!translators.has(keyPrefix)) {
    translators.set(keyPrefix, (key, options) =>
      i18n.t(keyPrefix ? `${keyPrefix}.${key}` : key, options),
    );
  }
  return {
    t: translators.get(keyPrefix),
    i18n,
  };
}
export default i18n;
