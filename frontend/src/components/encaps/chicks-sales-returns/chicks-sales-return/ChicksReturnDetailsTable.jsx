// DailyPriceHistoryTable.js
import React, { useState } from "react";
import ChicksSalesReturnData from "./ChicksSalesReturnData";
import Modal from "@/components/ui/Modal";
import { FaEye } from "react-icons/fa";

const ChicksReturnDetailsTable = ({ rowData }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <div className="flex justify-start">
      <button
        onClick={openModal}
        className="btn-sm rounded bg-purple-800 px-1 py-1 text-white"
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
          title="Chicks Sales Return Details"
          className="max-w-3xl"
        >
          <ChicksSalesReturnData data={rowData || {}} />
        </Modal>
      )}
    </div>
  );
};

export default ChicksReturnDetailsTable;
