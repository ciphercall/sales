import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import DistributionItem from "@/components/others/DistributionItem.jsx";

// services
import RouteService from "@/services/RouteService";
import ChicksDeliveryService from "@/services/ChicksDeliveryService";
import { toast } from "react-toastify";

// initialize route service
const routeService = new RouteService();
const chicksDeliveryService = new ChicksDeliveryService();

const ChicksDeliveryDetailsTable = ({
  rowData,
  isModalOpen,
  setIsModalOpen,
  loadDeliveries,
  pagination,
}) => {
  // const [isModalOpen, setIsModalOpen] = useState(false);
  const [item, setItem] = useState({});
  const [remainingProducts, setRemainingProducts] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [salesDetails] = useState(
    rowData?.saleDetails.map((sale) => {
      return {
        productId: sale.pId,
        productname: sale.invoiceName,
        batchNo: sale.batchNo,
      };
    }),
  );

  console.log("Row Data:", rowData);

  // main delivery
  const [mainDelivery, setMainDelivery] = useState({
    id: rowData?.mainDelivery?.id,
    dealerName: rowData?.mainDelivery?.recName,
    dealerAddress: rowData?.mainDelivery?.dAddress,
    phone: rowData?.mainDelivery?.recPhone,
    dealerCode: rowData?.mainDelivery?.dealer?.dealerCode,
    receiverType: rowData?.mainDelivery?.receiverType,
    route: rowData?.mainDelivery?.road?.name,
    routeId: rowData?.mainDelivery?.road?.id,
    products: [],
  });

  // keep mainDelivery.products updated
  useEffect(() => {
    setMainDelivery((prev) => ({
      ...prev,
      products: remainingProducts.map((rp) => ({
        productId: rp.productId,
        productname: rp.productname,
        quantity: rp.remainingQty,
        batchNo: rp.batchNo,
      })),
    }));
  }, [remainingProducts]);

  // sub deliveries
  const [subDeliveries, setSubDeliveries] = useState(
    Array.isArray(rowData?.subDeliveries) && rowData.subDeliveries.length >= 0
      ? rowData.subDeliveries.map((sub) => ({
          dealerId: sub.dealer?.id,
          id: sub.id,
          address: sub.dAddress,
          name: sub.recName,
          phone: sub.recPhone,
          dealerCode: sub.dealer?.dealerCode,
          receiverType: sub.receiverType,
          route: sub.road?.id,
          routeName: sub.road?.name,
          products:
            sub.delivery_details?.map((detail) => ({
              productId: detail.product?.id,
              productname: detail.product?.productName,
              quantity: detail.sQty,
              batchNo: detail.batchNo,
            })) || [],
        }))
      : [],
  );

  console.log("subDeliveries", subDeliveries);

  // const openModal = () => setIsModalOpen(true);
  // const closeModal = () => setIsModalOpen(false);

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        const data = await routeService.getAll();
        setRoutes(data);
      } catch (error) {
        console.error("Failed to fetch routes:", error);
      }
    };

    fetchRoutes();
  }, []);

  // Calculate remaining products once rowData is available
  useEffect(() => {
    if (!Array.isArray(salesDetails) || !Array.isArray(subDeliveries)) return;

    const calculated = salesDetails.map((sale) => {
      const assignedQty = subDeliveries.reduce((sum, sub) => {
        const matchedProducts = (sub.products || []).filter(
          (p) =>
            String(p.productId) === String(sale.productId) &&
            p.batchNo === sale.batchNo,
        );

        const totalForProduct = matchedProducts.reduce(
          (acc, m) => acc + parseFloat(m.quantity || 0),
          0,
        );

        return sum + totalForProduct;
      }, 0);

      // Find totalQty from rowData.saleDetails for accurate original quantity
      const totalQty =
        rowData.saleDetails.find(
          (rd) =>
            String(rd.pId) === String(sale.productId) &&
            rd.batchNo === sale.batchNo,
        )?.saleQty || 0;

      const remainingQty = totalQty - assignedQty;

      return {
        productId: sale.productId,
        productname: sale.productname,
        batchNo: sale.batchNo,
        totalQty,
        assignedQty,
        remainingQty: remainingQty > 0 ? remainingQty : 0,
      };
    });

    setRemainingProducts(calculated);
  }, [salesDetails, subDeliveries, rowData, isModalOpen === true]);

  const handleUpdate = () => {
    try {
      const payload = {
        saleId: rowData?.saleId,
        mainDelivery: {
          id: mainDelivery.id,
          dealerCode: mainDelivery.dealerCode,
          receiverType: mainDelivery.receiverType,
          route: mainDelivery.route,
          routeId: mainDelivery.routeId,
        },
        subDeliveries: subDeliveries.map((sub) => ({
          id: sub.id,
          dealerCode: sub.dealerCode,
          receiverType: sub.receiverType,
          route: sub.route,
          routeId: sub.routeId,
        })),
        isSubDeliveries: subDeliveries && subDeliveries.length > 0,
        _method: "PUT",
      };
      console.log("payload", payload);

      const response = chicksDeliveryService.updateSingleOrMulti(payload, true);

      if (response) {
        console.log("Response from updateSingleOrMulti:", response?.message);
      }

      toast.success(response?.message || "Order updated successfully!");

      setIsModalOpen(false);
      console.log("Payload before update:", payload);
      loadDeliveries(pagination.page, pagination.rows);
    } catch (error) {
      console.error("Error updating data:", error);
    }
  };

  return (
    <div className="flex justify-start">
      {/* Modal */}
      {isModalOpen && (
        <Modal
          centered
          activeModal
          disableBackdrop={false}
          onClose={() => setIsModalOpen(false)}
          className="max-w-3xl rounded-xl"
          labelClass="hidden"
        >
          <DistributionItem
            onClose={() => setIsModalOpen(false)}
            addProducts={salesDetails}
            item={item}
            setItem={setItem}
            setRoutes={setRoutes}
            setSubDeliveries={setSubDeliveries}
            subDeliveries={subDeliveries}
            distributionTable={false}
            header={false}
            isMainDelivery={true}
            delivery={{ ...mainDelivery, products: remainingProducts }}
            routes={routes}
            remainingProducts={remainingProducts}
            handleUpdate={handleUpdate}
            setMainDelivery={setMainDelivery}
          />
        </Modal>
      )}
    </div>
  );
};

export default ChicksDeliveryDetailsTable;
