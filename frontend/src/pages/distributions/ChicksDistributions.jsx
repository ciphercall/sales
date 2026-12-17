import DeliveryCard from "@/pages/distributions/DeliveryCard.jsx";

export default function ChicksDistributions({
  delivery,
  setMainDelivery,
  routes,
  subDeliveries = [],
  setSubDeliveries,
}) {
  const updateData = (newData, type, id = null) => {
    if (type === "main" && setMainDelivery) {
      setMainDelivery((prev) => ({ ...prev, ...newData }));
    } else if (type === "sub" && setSubDeliveries && id) {
      setSubDeliveries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...newData } : item)),
      );
    }
  };

  const hasSubDeliveries = subDeliveries && subDeliveries.length > 0;

  return (
    <div className="space-y-6">
      {/* Always show main delivery */}
      {delivery && (
        <DeliveryCard
          type="main"
          data={delivery}
          routes={routes}
          onUpdate={(data) => updateData(data, "main")}
        />
      )}

      {/* Show sub deliveries (if exist) */}
      {hasSubDeliveries &&
        subDeliveries.map((sub) => (
          <DeliveryCard
            key={sub.id}
            type="sub"
            data={sub}
            routes={routes}
            onUpdate={(data) => updateData(data, "sub", sub.id)}
          />
        ))}
    </div>
  );
}
