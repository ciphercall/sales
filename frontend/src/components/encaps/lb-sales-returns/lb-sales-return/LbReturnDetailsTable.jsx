// DailyPriceHistoryTable.js
import React, { useState } from "react";
import LbSalesReturnData from "./LbSalesReturnData";
import Modal from "@/components/ui/Modal";
import { FaEye } from "react-icons/fa";

const LbReturnDetailsTable = ({ rowData }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <div className="flex justify-start">
      <button
        onClick={openModal}
        className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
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
          title="Live & Cull Bird Sales Return Details"
          className="max-w-3xl"
        >
          <LbSalesReturnData data={rowData || {}} />
        </Modal>
      )}
    </div>
  );
};

export default LbReturnDetailsTable;
