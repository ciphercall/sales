import React from "react";
import SalesPointSelectors from "./SalesPointSelectors";
import SaleMeta from "./SaleMeta";
import DealerPanel from "./DealerPanel";
import ServiceItemsTable from "./ServiceItemsTable";
import TotalsCard from "./TotalsCard";

const ServiceOrderContent = () => {
  return (
    <>
      <SalesPointSelectors />

      <div className="flex flex-col gap-4 p-4 md:flex-row">
        <SaleMeta />
        <DealerPanel />
      </div>

      <ServiceItemsTable />

      <TotalsCard />
    </>
  );
};

export default ServiceOrderContent;
