import React from "react";

import { WastageOrderProvider } from "./context/WastageOrderProvider";
import { useFeedOrder } from "./context/WastageOrderProvider";

import HeaderBar from "./components/HeaderBar";
import SalesPointSelectors from "./components/SalesPointSelectors";
import SaleMeta from "./components/SaleMeta";
import DealerPanel from "./components/DealerPanel";
import ItemsTableSwitch from "./components/ItemsTableSwitch";
import TotalsCard from "./components/TotalsCard";

import SaleTypeSelector from "./components/SaleTypeSelector";
import ServiceOrderContent from "./components/ServiceOrderContent";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// ============================================
// Main Form Content
// ============================================
const WastageOrderFormContent = ({
  handleCreate,
  success,
  error,
  loading,
  handleSaveAsFeedDraft,
}) => {
  const { saleType } = useFeedOrder();

  const isService = saleType === "Service";
  const hasSaleType = Boolean(saleType);

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={(e) => {
          e.preventDefault();

          if (!hasSaleType || loading) {
            return;
          }

          handleCreate(e);
        }}
      >
        <HeaderBar />

        <div className="flex min-h-screen flex-col gap-4">
          {/* ==================================
              STEP 1: SALE TYPE SELECTION
          ================================== */}
          <SaleTypeSelector />

          {/* ==================================
              STEP 2: SHOW FORM BY SALE TYPE
          ================================== */}
          {!hasSaleType ? (
            <div className="rounded border border-primary-500 bg-white p-6 text-center shadow dark:bg-[#0F172A]">
              <p className="text-lg font-semibold text-slate-600 dark:text-slate-300">
                Please Select Sale Type First
              </p>

              <p className="mt-2 text-sm text-slate-400">
                Select Service, Wholesale, Retail, Bulk Sale or Online Sale to
                continue.
              </p>
            </div>
          ) : isService ? (
            /* ==================================
                SERVICE ORDER FORM
                Separate Component
            ================================== */
            <ServiceOrderContent />
          ) : (
            /* ==================================
                EXISTING WASTAGE ORDER FORM
                Keep Previous Logic
            ================================== */
            <>
              <SalesPointSelectors />

              <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
                <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
                  <SaleMeta />
                  <DealerPanel />
                </div>
              </div>

              <ItemsTableSwitch />

              <TotalsCard />
            </>
          )}

          {/* ==================================
              SUCCESS / ERROR MESSAGES
          ================================== */}
          {success ? (
            <Alert label={success} className="alert-success my-2" />
          ) : null}

          {error ? <Alert label={error} className="alert-danger my-2" /> : null}

          {/* ==================================
              ACTION BUTTONS
          ================================== */}
          {hasSaleType && (
            <div className="flex flex-col gap-3">
              {/* Save Draft - Regular Sale Only */}
              {!isService && (
                <div className="flex justify-start gap-2">
                  <Button
                    text="Save as Wastage Draft"
                    className="btn-warning my-2"
                    onClick={(e) => {
                      e.preventDefault();
                      handleSaveAsFeedDraft(e);
                    }}
                    disabled={loading}
                  />
                </div>
              )}

              {/* Create Order - All Sale Types */}
              <div className="flex justify-end">
                <Button
                  className="btn-primary"
                  type="submit"
                  isLoading={loading}
                  disabled={loading}
                >
                  Create Order
                </Button>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

// ============================================
// PROVIDER WRAPPER
// ============================================
const WastageOrderForm = () => {
  return (
    <WastageOrderProvider>
      {({ handleCreate, success, error, loading, handleSaveAsFeedDraft }) => (
        <WastageOrderFormContent
          handleCreate={handleCreate}
          success={success}
          error={error}
          loading={loading}
          handleSaveAsFeedDraft={handleSaveAsFeedDraft}
        />
      )}
    </WastageOrderProvider>
  );
};

export default WastageOrderForm;
