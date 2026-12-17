import { useEffect, useState } from "react";
import { InputField } from "../ui/FromField";
import { CheckIcon, XMarkIcon } from "@heroicons/react/16/solid";

export default function NewProduct({
  products,
  setProducts,
  onSave,
  onCancel,
  availableProducts,
  item,
  subDeliveries,
}) {
  const [newProduct, setNewProduct] = useState({
    ProductName: "",
    quantity: "",
  });
  const [remainingQuantities, setRemainingQuantities] = useState({});
  const [isCalculating, setIsCalculating] = useState(false);

  // ✅ Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewProduct((prev) => ({ ...prev, [name]: value }));
  };

  // ✅ Calculate remaining quantities based on allocated products
  useEffect(() => {
    if (!availableProducts) return;

    const calculateRemaining = () => {
      const newRemaining = {};

      availableProducts.forEach((supply) => {
        const allocated = products
          .filter((product) => product.ProductName === supply.ProductName)
          .reduce((sum, product) => sum + Number(product.quantity || 0), 0);

        newRemaining[supply.ProductName] = Number(supply.quantity) - allocated;
      });

      return newRemaining;
    };

    setIsCalculating(true);
    try {
      const newRemaining = calculateRemaining();
      setRemainingQuantities(newRemaining);
    } catch (error) {
      console.error("Error calculating remaining quantities:", error);
    } finally {
      setIsCalculating(false);
    }
  }, [products, availableProducts]);

  // ✅ Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProduct.ProductName || !newProduct.quantity) return;

    const quantityToAdd = Number(newProduct.quantity);
    const productName = newProduct.ProductName;

    const newProductItem = {
      ...newProduct,
      quantity: quantityToAdd,
      id: Date.now(),
    };

    // Optimistically update remaining quantities
    const updatedRemaining = { ...remainingQuantities };
    updatedRemaining[productName] =
      (updatedRemaining[productName] || 0) - quantityToAdd;
    setRemainingQuantities(updatedRemaining);

    const updatedProducts = [...products, newProductItem];
    setProducts(updatedProducts);
    setNewProduct({ ProductName: "", quantity: "" });
    onSave(updatedProducts);
  };

  return (
    <div className="dark:bg-accent mt-3 rounded-lg bg-gray-50 p-3">
      <h4 className="mb-2 text-sm font-medium">Add New Product</h4>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-start gap-2">
          <select
            name="ProductName"
            value={newProduct.ProductName}
            onChange={handleChange}
            className="bg-secondary flex-1 rounded border border-gray-200 p-2 text-sm dark:border-gray-600"
            required
          >
            <option value="">Select Product</option>
            {availableProducts
              .filter(
                (option) =>
                  !products.some(
                    (product) => product.ProductName === option.ProductName,
                  ),
              )
              .map((option) => {
                // Find the total supply for this specific product
                const supply = item.TotalSupply.find(
                  (s) => s.ProductName === option.ProductName,
                );
                const total = supply ? Number(supply.quantity) : 0;

                // Sum all allocated quantities from subDeliveries for this product
                const allocated = subDeliveries.reduce((sum, subDelar) => {
                  const matchedProduct = subDelar.products?.find(
                    (p) => p.ProductName === option.ProductName,
                  );
                  return (
                    sum + (matchedProduct ? Number(matchedProduct.quantity) : 0)
                  );
                }, 0);

                const remaining = total - allocated;

                return (
                  <option key={option.ProductName} value={option.ProductName}>
                    {option.ProductName} ({remaining} available)
                  </option>
                );
              })}
          </select>

          <InputField
            name="quantity"
            type="number"
            value={newProduct.quantity}
            onChange={handleChange}
            placeholder="Qty"
            min="1"
            max={
              newProduct.ProductName
                ? remainingQuantities[newProduct.ProductName]
                : undefined
            }
            className="w-24"
            required
            disabled={isCalculating}
          />
        </div>

        {/* ✅ Show remaining quantity and total supply */}
        {newProduct.ProductName &&
          remainingQuantities[newProduct.ProductName] !== undefined && (
            <p
              className={`text-xs ${
                Number(newProduct.quantity) >
                remainingQuantities[newProduct.ProductName]
                  ? "text-red-500"
                  : "text-green-500"
              }`}
            >
              {remainingQuantities[newProduct.ProductName]} available (Total
              supply:{" "}
              {
                availableProducts.find(
                  (p) => p.ProductName === newProduct.ProductName,
                )?.quantity
              }
              )
            </p>
          )}

        {/* ✅ Add and cancel buttons */}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-1 rounded border px-3 py-1 text-sm"
            disabled={isCalculating}
          >
            <XMarkIcon className="h-4 w-4" />
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-1 rounded bg-blue-500 px-3 py-1 text-sm text-white"
            disabled={
              isCalculating ||
              !newProduct.ProductName ||
              !newProduct.quantity ||
              (remainingQuantities[newProduct.ProductName] !== undefined &&
                Number(newProduct.quantity) >
                  remainingQuantities[newProduct.ProductName])
            }
          >
            {isCalculating ? (
              "Calculating..."
            ) : (
              <>
                <CheckIcon className="h-4 w-4" />
                Add
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
