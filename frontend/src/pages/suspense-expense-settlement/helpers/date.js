export const formatDate = (dateString) => {
  if (!dateString) return "—";
  if (Array.isArray(dateString)) {
    return dateString.map((d) => formatDate(d)).join(" | ");
  }
  if (typeof dateString !== "string") return "—";
  const d = new Date(dateString.replace(" ", "T"));
  if (isNaN(d)) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};
export const formatDateTime = (dateStr) => {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${day}-${month}-${year}, ${hours}:${minutes} ${ampm}`;
};
