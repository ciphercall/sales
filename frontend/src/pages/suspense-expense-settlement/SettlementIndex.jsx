import {
  TableCard,
  TableToolbar,
  StatusCounts,
  TablePagination as TailwindPagination,
} from "@/components/table";
import { useCallback, useEffect, useRef, useState } from "react";
import FilterSection from "@/pages/suspense-expense-settlement/components/FilterSection.jsx";
import SettlementService from "@/services/SettlementService.js";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import PrintTable from "@/pages/suspense-expense-settlement/PrintSettlements.jsx";
import permissions from "@/constant/permissions.js";
import SuspenseExpTable from "@/pages/suspense-expense-settlement/SuspenseExpTable.jsx";
import { handleSweetAction } from "@/pages/suspense-expense-settlement/helpers/handleSweetAction.js";
import { useNavigate } from "react-router-dom";
import StatusUpdateForm from "@/pages/suspense-expense-settlement/components/SettlementStatusForm.jsx";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
const settlementService = new SettlementService();
export default function SettlementIndex() {
  const { t } = useTranslation();
  const statusOptions = [
    {
      label: t("settlements.pending"),
      value: "pending",
      status: "pending",
    },
    {
      label: t("settlements.approved"),
      value: "approved",
      status: "approved",
    },
    {
      label: t("settlements.settled"),
      value: "settled",
      status: "settled",
    },
    {
      label: t("settlements.declined"),
      value: "declined",
      status: "declined",
    },
  ];
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [settlementData, setSettlementData] = useState([]);
  const [print, setPrint] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });
  const [searchFormData, setSearchFormData] = useState({
    company_id: "",
    employee_id: "",
    sector_id: "",
    status: "",
    start_date: "",
    end_date: "",
  });
  const searchFormDataRef = useRef(searchFormData);
  const [statusData, setStatusData] = useState([]);
  const [res, setRes] = useState({
    totalAdvanceAmount: 0,
    totalExpenseAmount: 0,
    totalFuelAmount: 0,
    totalUsedAmount: 0,
  });
  const [selected, setSelected] = useState({
    data: null,
    action: null,
  });
  useEffect(() => {
    searchFormDataRef.current = searchFormData;
  }, [searchFormData]);
  const fetchSettlement = useCallback(
    async (page = 1, limit = 50, filters = searchFormDataRef.current) => {
      const request = ++latestRequest.current;
      try {
        setReloading(true);
        setError("");
        const res = await settlementService.getAll(
          filters.company_id,
          filters.employee_id,
          filters.sector_id,
          filters.status,
          filters.start_date,
          filters.end_date,
          page,
          limit,
        );
        if (request !== latestRequest.current) return;
        setRes(res);
        const { data, total, current_page, per_page, totalStatus } = res;
        setSettlementData(data);
        setStatusData(totalStatus);
        const scalar = (value, fallback) =>
          Number((Array.isArray(value) ? value[0] : value) ?? fallback);
        const currentPage = scalar(current_page, page);
        const rows = scalar(per_page, limit);
        setPagination({
          first: (currentPage - 1) * rows,
          rows,
          page: currentPage - 1,
          totalRecords: scalar(total, 0),
        });
      } catch (err) {
        if (request === latestRequest.current) {
          setError(
            "Failed to load settlements. Please retry using the reload button.",
          );
        }
      } finally {
        if (request === latestRequest.current) setReloading(false);
      }
    },
    [],
  );
  useEffect(() => {
    fetchSettlement();
  }, [fetchSettlement]);
  const handleSearch = () => {
    fetchSettlement(1, pagination.rows, searchFormData);
  };
  const handleClear = () => {
    const cleared = {
      company_id: "",
      employee_id: "",
      sector_id: "",
      status: "",
      start_date: "",
      end_date: "",
    };
    setSearchFormData(cleared);
    fetchSettlement(1, pagination.rows, cleared);
  };
  const handleModalAction = async (action, id) => {
    switch (action) {
      case "status":
        setSelected({
          data: id,
          action,
        });
        break;
      case "delete":
        await handleSweetAction({
          value: "delete",
          service: settlementService,
          id: id?.id,
        });
        fetchSettlement(pagination.page + 1, pagination.rows);
        break;
      case "view":
        navigate(`/expense-settles-index/${id?.id}`);
        break;
      case "edit":
        navigate(`/update-expense-settle/${id.id}`);
        break;
      default:
        console.warn("Unknown action:", action);
    }
  };
  const handlePrint = () => setPrint(!print);
  const updateSectorStatusLocally = (id, newStatus) => {
    setSettlementData((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              status: newStatus,
            }
          : v,
      ),
    );
    fetchSettlement(pagination.page + 1, pagination.rows);
  };
  const handleReload = async () => {
    setReloading(true);
    await fetchSettlement(pagination.page + 1, pagination.rows);
    setReloading(false);
  };
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  return (
    <div>
      <h4>Search Settlement</h4>
      <FilterSection
        filters={searchFormData}
        setFilters={setSearchFormData}
        onSearch={handleSearch}
        onReset={handleClear}
        loading={reloading}
      />
      <TableToolbar
        filterActions
        compactSummary
        summaryItems={[
          {
            label: "Total Advance",
            value: res.totalAdvanceAmount,
          },
          {
            label: "Total Expense",
            value: res.totalExpenseAmount,
          },
          {
            label: "Total Used",
            value: res.totalUsedAmount,
          },
        ]}
        printing={print}
        onTogglePrint={handlePrint}
        printLabel="Print Settlement"
        printPermission={permissions.exSettle.print}
        addTo="/expense-settles"
        addLabel="Add Settlement"
        addPermission={permissions.exSettle.create}
      />
      {error && (
        <div
          role="alert"
          className="my-3 rounded border border-danger-500 p-3 text-danger-500"
        >
          {error}
        </div>
      )}
      {print ? (
        <PrintTable data={settlementData} filters={searchFormData} />
      ) : (
        <>
          <TableCard
            compactHeaderActions
            title="Settlement Information"
            loading={reloading}
            onReload={handleReload}
            reloadLabel="Reload settlements"
            headerActions={
              <StatusCounts compact options={statusOptions} data={statusData} />
            }
          >
            <SuspenseExpTable
              data={settlementData}
              handleAction={handleModalAction}
              loading={reloading}
            />
          </TableCard>
          <TailwindPagination
            pagination={pagination}
            loadDeliveries={(page, rows) =>
              fetchSettlement(page, rows, searchFormData)
            }
          />
        </>
      )}
      <StatusUpdateForm
        selected={selected}
        setSelected={setSelected}
        service={settlementService}
        statusOptions={statusOptions}
        onStatusUpdated={updateSectorStatusLocally}
        title="Update Status"
        showSettlementSummary
      />
    </div>
  );
}
