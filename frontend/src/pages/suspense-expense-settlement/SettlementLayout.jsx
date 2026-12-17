import { Outlet } from "react-router-dom";
import { GlobalDataProvider } from "@/pages/suspense-expense-settlement/SettlementDataContext.jsx";
export default function SettlementLayout() {
  return (
    <GlobalDataProvider>
      <Outlet />
    </GlobalDataProvider>
  );
}
