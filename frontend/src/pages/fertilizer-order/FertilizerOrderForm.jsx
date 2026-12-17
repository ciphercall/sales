import React from "react";
import { FertilizerOrderProvider } from "./context/FertilizerOrderProvider";
import HeaderBar from "./components/HeaderBar";
import SalesPointSelectors from "./components/SalesPointSelectors";
import SaleMeta from "./components/SaleMeta";
import DealerPanel from "./components/DealerPanel";
import ItemsTableSwitch from "./components/ItemsTableSwitch";
import TotalsCard from "./components/TotalsCard";
import Modal from "@/components/ui/Modal";
import DealerCommissionDetails from "./CommissionDetails";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const FertilizerOrderForm = () => {
  return (
    <FertilizerOrderProvider>
      {({
        handleCreate,
        success,
        error,
        isModalOpen,
        closeModal,
        commissionData,
        loading,
        handleSaveAsFeedDraft,
      }) => (
        <div className="content-box">
          <form
            className="text-base text-slate-600 dark:text-slate-300"
            onSubmit={handleCreate}
          >
            <HeaderBar />

            <div className="flex min-h-screen flex-col">
              <SalesPointSelectors />

              <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
                <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
                  <SaleMeta />
                  <DealerPanel />
                </div>
              </div>

              <ItemsTableSwitch />
              <TotalsCard />

              {success ? (
                <Alert label={success} className="alert-success my-2" />
              ) : null}
              {error ? (
                <Alert label={error} className="alert-danger my-2" />
              ) : null}

              <div className="flex justify-start gap-2">
                <Button
                  text="Save as Feed Draft"
                  className="btn-warning my-2"
                  onClick={handleSaveAsFeedDraft}
                  disabled={loading}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  className="btn-primary"
                  type="submit"
                  isLoading={loading}
                >
                  Create Order
                </Button>
              </div>
            </div>
          </form>

          {isModalOpen && (
            <Modal
              centered={true}
              activeModal={true}
              disableBackdrop={false}
              onClose={closeModal}
              title="Commission Details"
            >
              <DealerCommissionDetails data={commissionData} />
            </Modal>
          )}
        </div>
      )}
    </FertilizerOrderProvider>
  );
};

export default FertilizerOrderForm;
