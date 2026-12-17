// DailyPriceHistoryTable.js
import React, { useState } from "react";
import SalesOrderData from "./SalesOrderData";
import Modal from "@/old/components/ui/Modal.jsx";
import { FaEye } from "react-icons/fa";

const OrderDetailsTable = ({ rowData }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <div className="flex justify-start">
      {/* Trigger button to open the modal */}
      {/* <button
        onClick={openModal}
        className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-all"
      >
        View Order Details
      </button> */}

      <button
        onClick={openModal}
        className="bg-success-600 btn-sm text-white px-1 py-1 rounded"
      >
        <FaEye size={15} />
      </button>

      {/* Modal section */}
      {isModalOpen && (
        <Modal
          centered={true}
          activeModal={true}
          disableBackdrop={false}
          onClose={closeModal}
          title="Sales Order Details"
          className="max-w-3xl"
        >
          <SalesOrderData data={rowData || {}} />
        </Modal>
        // <div
        //   className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'
        //   role='dialog'
        //   aria-modal='true'
        // >
        //   <div className='bg-white rounded-xl shadow-lg max-w-4xl w-full p-8 relative'>
        //     <button
        //       onClick={closeModal}
        //       className='absolute top-4 right-4 text-gray-600 hover:text-gray-800 focus:outline-none text-xl'
        //       aria-label='Close modal'
        //     >
        //       ✕
        //     </button>

        //     <SalesOrderData data={rowData || {}} />
        //   </div>
        // </div>
      )}
    </div>
  );
};

export default OrderDetailsTable;
