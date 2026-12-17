// The accounts dashboard uses English labels. A stable formatter lets the
// shared map controls interpolate values without adding an i18n dependency.
const translate = (label, values = {}) =>
  label.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? key);

export default function useGpsTranslation() {
  return translate;
}
