import { useEffect, useState } from "react";
import ClientFrom from "@/pages/reports/from/ClientFrom.jsx";
import VendorFrom from "@/pages/reports/from/VendorFrom.jsx";
import OwnVehicleLedgerFrom from "@/pages/reports/from/OwnVehicleLedgerFrom.jsx";
import DriverBillFrom from "@/pages/reports/from/DriverBillFrom.jsx";
import ExpenseG1From from "@/pages/reports/from/ExpenseG1From.jsx";
import ExpenseG2From from "@/pages/reports/from/ExpenseG2From.jsx";
import NagadanDepositFrom from "@/pages/reports/from/NagadanDepositFrom.jsx";
import PumpBillFrom from "@/pages/reports/from/PumpBillFrom.jsx";
import DealerService from "@/services/DealerService.js";
import { toast } from "react-toastify";
import { getErrorMessage } from "@/lib/errorEnvelope";

const categories = [
  { label: "Customer", value: "client_report" },
  { label: "Supplier", value: "supplier_report" },
  { label: "Own Vehicle Ledger", value: "own_vehicle_ledger_report" },
  { label: "Driver bill", value: "driver_bill" },
  { label: "Pump Bill", value: "pump_bill" },
  { label: "Expense/G-1", value: "expense_1" },
  { label: "Expense/G-2", value: "expense_2" },
  { label: "Nagadan/Deposit", value: "nagadan_deposit" },
];

export default function ChicksReport() {
  const [customerData, setCustomerData] = useState();
  const [supplierData, setSupplierData] = useState();

  const [activeTab, setActiveTab] = useState("client_report");
  const [details] = useState(
    "Detailed dealer information will be displayed here.",
  );

  const fetchData = async () => {
    const dealerService = new DealerService();

    try {
      switch (activeTab) {
        case "client_report": {
          const res = await dealerService.getCustomerPartnerDealList();
          setCustomerData(res);
          break;
        }
        case "supplier_report": {
          const res = await dealerService.getSupplierTransporterDealList();
          setSupplierData(res);
          break;
        }

        default:
          break;
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "The request failed. Please try again."));
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  return (
    <div className="bg-slate-50 dark:bg-slate-900">
      <section className="flex-1 md:flex-[76%]">
        <div className="w-full p-3 pl-6 pr-6">
          <div className="relative right-0">
            <ul
              className="relative flex list-none flex-wrap gap-2 rounded-md bg-slate-200 px-1.5 py-1.5 dark:bg-gray-700"
              role="list"
            >
              <div className="relative flex w-full">
                {/* Tabs */}
                {categories.map((category) => (
                  <li
                    key={category.value}
                    className="relative flex-1 text-center"
                  >
                    <button
                      className={`relative z-10 mb-0 flex w-full cursor-pointer items-center justify-center rounded-md border-0 px-4 py-2.5 text-sm font-medium transition-all duration-300 ease-in-out ${
                        activeTab === category.value
                          ? "text-white dark:text-white"
                          : "text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                      }`}
                      onClick={() => setActiveTab(category.value)}
                      role="tab"
                      aria-selected={activeTab === category.value}
                    >
                      <span className="relative z-10">{category.label}</span>
                    </button>
                  </li>
                ))}
                <div
                  className="absolute bottom-0 left-0 top-0 z-0 rounded-md bg-gradient-to-r from-green-500 to-emerald-500/80 shadow-md transition-all duration-300 ease-in-out"
                  style={{
                    width: `${100 / categories.length}%`,
                    transform: `translateX(${categories.findIndex((cat) => cat.value === activeTab) * 100}%)`,
                    height: "100%",
                  }}
                />
              </div>
            </ul>
          </div>
          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === "client_report" && (
              <ClientFrom data={customerData} activeTab={activeTab} />
            )}
            {activeTab === "supplier_report" && (
              <VendorFrom activeTab={activeTab} />
            )}
            {activeTab === "own_vehicle_ledger_report" && (
              <OwnVehicleLedgerFrom />
            )}
            {activeTab === "driver_bill" && <DriverBillFrom />}
            {activeTab === "pump_bill" && <PumpBillFrom />}
            {activeTab === "expense_1" && <ExpenseG1From />}
            {activeTab === "expense_2" && <ExpenseG2From />}
            {activeTab === "nagadan_deposit" && <NagadanDepositFrom />}
          </div>
        </div>
      </section>
    </div>
  );
}
