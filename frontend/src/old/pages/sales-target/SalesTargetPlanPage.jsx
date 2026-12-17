import React, { useCallback, useEffect, useMemo, useState } from "react";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import { FiPrinter } from "react-icons/fi";
import {
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiEdit,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiSave,
  FiMapPin,
  FiUsers,
  FiPackage,
} from "react-icons/fi";

import SalesTargetPlanService from "@/services/SalesTargetPlanService.js";
import CompanyService from "@/services/CompanyService.js";
import ZoneService from "@/services/ZoneService.js";
import ProductService from "@/services/ProductService.js";
import CategoryService from "@/services/CategoryService.js";
import UnitService from "@/services/UnitService.js";
import EmployeeService from "@/services/EmployeeService.js";

const currentDate = new Date();
const currentYear = currentDate.getFullYear();
const currentMonth = currentDate.getMonth() + 1;

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  // { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const PERIOD_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
  { value: "custom", label: "Custom" },
];

const MONTH_OPTIONS = [
  { value: "", label: "All Months" },
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const monthName = (month) =>
  MONTH_OPTIONS.find((item) => Number(item.value) === Number(month))?.label ||
  "-";

const KPI_OPTIONS = [
  { value: "sales", label: "Sales" },
  {
    value: "collection",
    label: "Collection",
  },
  {
    value: "due_recovery",
    label: "Due Recovery",
  },
];

const TARGET_TYPE_OPTIONS = [
  { value: "category", label: "Category" },
  { value: "product", label: "Product" },
];

const emptyProduct = () => ({
  targetType: "category",
  categoryId: "",
  productId: "",
  unitId: "",
  targetQty: 0,
  targetBagQty: 0,
  targetWeightKg: 0,
  targetAmount: 0,
  remarks: "",
});

const emptyEmployee = () => ({
  employeeId: "",
  products: [emptyProduct()],
});

const emptyZone = () => ({
  zoneId: "",
  employees: [emptyEmployee()],
});

const initialForm = () => ({
  companyId: "",
  targetCode: "",
  targetName: "",
  periodType: "monthly",
  year: currentYear,
  month: currentMonth,
  fromDate: "",
  toDate: "",
  status: "draft",
  kpiType: "sales",
  remarks: "",
  zones: [emptyZone()],
});

const initialFilters = () => ({
  search: "",
  companyId: "",
  year: currentYear,
  month: "",
  status: "",
  periodType: "",
  zoneId: "",
  employeeId: "",
  fromDate: "",
  toDate: "",
  page: 1,
  limit: 20,
});

const statusClasses = {
  draft: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-100",

  pending:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",

  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",

  // active: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",

  completed:
    "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",

  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
};

const numberValue = (value) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

// Supports getAll() responses shaped as: [], {data: []}, {mergedData: []},
// {data: {data: []}} or {data: {mergedData: []}}.
const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.mergedData)) return response.mergedData;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.mergedData))
    return response.data.mergedData;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
};

const itemId = (item, ...keys) => {
  for (const key of [...keys, "id"]) {
    if (item?.[key] !== undefined && item?.[key] !== null) return item[key];
  }
  return "";
};

const itemName = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key]) return item[key];
  }
  return "";
};

const findName = (list, value, idKeys, nameKeys, fallback = "-") => {
  const found = list.find((item) =>
    idKeys.some((key) => String(item?.[key] ?? "") === String(value ?? "")),
  );

  return itemName(found, ...nameKeys) || fallback;
};

const sumProducts = (products = []) => {
  return products.reduce(
    (total, product) => ({
      targetQty: total.targetQty + numberValue(product.targetQty),

      targetBagQty: total.targetBagQty + numberValue(product.targetBagQty),

      targetWeightKg:
        total.targetWeightKg + numberValue(product.targetWeightKg),

      targetAmount: total.targetAmount + numberValue(product.targetAmount),
    }),
    {
      targetQty: 0,
      targetBagQty: 0,
      targetWeightKg: 0,
      targetAmount: 0,
    },
  );
};

const sumEmployees = (employees = []) => {
  return employees.reduce(
    (total, employee) => {
      const employeeTotal = sumProducts(employee.products);

      return {
        targetQty: total.targetQty + employeeTotal.targetQty,

        targetBagQty: total.targetBagQty + employeeTotal.targetBagQty,

        targetWeightKg: total.targetWeightKg + employeeTotal.targetWeightKg,

        targetAmount: total.targetAmount + employeeTotal.targetAmount,
      };
    },
    {
      targetQty: 0,
      targetBagQty: 0,
      targetWeightKg: 0,
      targetAmount: 0,
    },
  );
};

const buildPayload = (form) => ({
  companyId: form.companyId || null,
  targetCode: form.targetCode || null,
  targetName: form.targetName || null,
  periodType: form.periodType || null,
  year: form.year || null,
  month: form.month || null,
  fromDate: form.fromDate || null,
  toDate: form.toDate || null,
  status: form.status || "draft",
  remarks: form.remarks || null,

  zones: (form.zones || []).map((zone, zoneIndex) => {
    const zoneTotal = sumEmployees(zone.employees);

    return {
      zoneId: zone.zoneId || null,
      kpiType: form.kpiType,

      targetQty: zoneTotal.targetQty,
      targetBagQty: zoneTotal.targetBagQty,
      targetWeightKg: zoneTotal.targetWeightKg,
      targetAmount: zoneTotal.targetAmount,

      weightPercent: 0,
      sortOrder: zoneIndex + 1,
      remarks: null,

      employees: (zone.employees || []).map((employee, employeeIndex) => {
        const employeeTotal = sumProducts(employee.products);

        return {
          employeeId: employee.employeeId || null,

          kpiType: form.kpiType,

          targetQty: employeeTotal.targetQty,

          targetBagQty: employeeTotal.targetBagQty,

          targetWeightKg: employeeTotal.targetWeightKg,

          targetAmount: employeeTotal.targetAmount,

          weightPercent: 0,
          sortOrder: employeeIndex + 1,

          remarks: null,

          products: (employee.products || []).map((product, productIndex) => ({
            targetLevel: product.targetType || "category",
            categoryId: product.categoryId || null,
            productId:
              product.targetType === "product"
                ? product.productId || null
                : null,

            unitId: product.unitId || null,

            kpiType: form.kpiType,

            targetQty: numberValue(product.targetQty),

            targetBagQty: numberValue(product.targetBagQty),

            targetWeightKg: numberValue(product.targetWeightKg),

            targetAmount: numberValue(product.targetAmount),

            weightPercent: 0,

            sortOrder: productIndex + 1,

            remarks: product.remarks || null,
          })),
        };
      }),
    };
  }),
});

const normalizePlan = (data) => ({
  companyId: data?.companyId ?? "",
  targetCode: data?.targetCode ?? "",
  targetName: data?.targetName ?? "",
  periodType: data?.periodType ?? "monthly",

  year: data?.year ?? currentYear,
  month: data?.month ?? currentMonth,

  fromDate: data?.fromDate ?? "",
  toDate: data?.toDate ?? "",

  status: data?.status ?? "draft",
  kpiType: data?.zones?.[0]?.kpiType ?? "sales",

  remarks: data?.remarks ?? "",

  zones:
    Array.isArray(data?.zones) && data.zones.length
      ? data.zones.map((zone) => ({
          zoneId: zone?.zoneId ?? "",

          employees:
            Array.isArray(zone?.children) && zone.children.length
              ? zone.children.map((employee) => ({
                  employeeId: employee?.employeeId ?? "",

                  products:
                    Array.isArray(employee?.children) &&
                    employee.children.length
                      ? employee.children.map((product) => ({
                          targetType:
                            product?.targetLevel ||
                            (product?.productId ? "product" : "category"),

                          categoryId: product?.categoryId ?? "",

                          productId: product?.productId ?? "",

                          unitId: product?.unitId ?? "",

                          targetQty: product?.targetQty ?? 0,

                          targetBagQty: product?.targetBagQty ?? 0,

                          targetWeightKg: product?.targetWeightKg ?? 0,

                          targetAmount: product?.targetAmount ?? 0,

                          remarks: product?.remarks ?? "",
                        }))
                      : [emptyProduct()],
                }))
              : [emptyEmployee()],
        }))
      : [emptyZone()],
});

export default function SalesTargetPlanPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const editRoute = location.pathname.match(
    /\/sales-target-plans\/(\d+)\/edit\/?$/,
  );
  const isCreatePage = /\/sales-target-plans\/new\/?$/.test(location.pathname);
  const isFormPage = isCreatePage || Boolean(editRoute);
  const routeEditId = editRoute?.[1] || null;
  const service = useMemo(() => new SalesTargetPlanService(), []);
  const lookupServices = useMemo(
    () => ({
      company: new CompanyService(),
      zone: new ZoneService(),
      employee: new EmployeeService(),
      product: new ProductService(),
      category: new CategoryService(),
      unit: new UnitService(),
    }),
    [],
  );

  const [dropdowns, setDropdowns] = useState({
    companies: [],
    zones: [],
    employees: [],
    products: [],
    categories: [],
    units: [],
  });

  const [plans, setPlans] = useState([]);

  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });

  const [filters, setFilters] = useState(initialFilters);

  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  const [form, setForm] = useState(initialForm);

  const [editingId, setEditingId] = useState(null);

  const [selectedPlan, setSelectedPlan] = useState(null);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);

  // const fetchPlans = useCallback(async () => {
  //   setLoading(true);

  //   try {
  //     const response = await service.getAll(filters);

  //     setPlans(Array.isArray(response?.data) ? response.data : []);

  //     setMeta(
  //       response?.meta || {
  //         current_page: 1,
  //         last_page: 1,
  //         per_page: filters.limit,
  //         total: 0,
  //       },
  //     );
  //   } catch (error) {
  //     setPlans([]);

  //     toast.error(
  //       error?.response?.data?.message || "Failed to load sales targets.",
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // }, [service, filters]);

  const fetchPlans = useCallback(async () => {
    setLoading(true);

    try {
      const response = await service.getAll(appliedFilters);

      setPlans(Array.isArray(response?.data) ? response.data : []);

      setMeta(
        response?.meta || {
          current_page: 1,
          last_page: 1,
          per_page: appliedFilters.limit,
          total: 0,
        },
      );
    } catch (error) {
      setPlans([]);

      toast.error(
        error?.response?.data?.message || "Failed to load sales targets.",
      );
    } finally {
      setLoading(false);
    }
  }, [service, appliedFilters]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [
          companyResponse,
          zoneResponse,
          employeeResponse,
          productResponse,
          unitResponse,
          categoryResponse,
        ] = await Promise.all([
          lookupServices.company.getAll(),
          lookupServices.zone.getAll(),
          lookupServices.employee.getSalesEmpList(),
          lookupServices.product.getAll(),
          lookupServices.unit.getAll(),
          lookupServices.category.getAll(),
        ]);

        setDropdowns({
          companies: getList(companyResponse),
          zones: getList(zoneResponse),
          employees: getList(employeeResponse),
          products: getList(productResponse),
          units: getList(unitResponse),
          categories: Array.isArray(categoryResponse)
            ? categoryResponse
            : getList(categoryResponse),
        });
      } catch (error) {
        console.error("Dropdown loading failed:", error);
        toast.error(
          error?.response?.data?.message || "Failed to load dropdown data.",
        );
      }
    };

    loadDropdowns();
  }, [lookupServices]);

  // const changeFilter = (key, value) => {
  //   setFilters((previous) => ({
  //     ...previous,
  //     [key]: value,
  //     ...(key === "zoneId" ? { employeeId: "" } : {}),
  //     page: key === "page" ? value : 1,
  //   }));
  // };

  const changeFilter = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "zoneId" ? { employeeId: "" } : {}),
      page: 1,
    }));
  };

  const handleSearch = () => {
    setAppliedFilters({
      ...filters,
      page: 1,
    });
  };

  const handleReset = () => {
    const resetFilters = initialFilters();

    setFilters(resetFilters);
    setAppliedFilters(resetFilters);
  };

  const handlePrint = () => {
    const params = new URLSearchParams();

    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (
        value !== "" &&
        value !== null &&
        value !== undefined &&
        key !== "page" &&
        key !== "limit"
      ) {
        params.set(key, value);
      }
    });

    const printUrl = `/_print/old-employee-target-plan/sales-target-plan-print?${params.toString()}`;

    window.open(printUrl, "_blank");
  };

  const handlePageChange = (page) => {
    setAppliedFilters((previous) => ({
      ...previous,
      page,
    }));
  };

  const filterEmployees = useMemo(
    () =>
      dropdowns.employees.filter(
        (employee) =>
          !filters.zoneId ||
          Number(itemId(employee, "employeeZoneId", "zoneId")) ===
            Number(filters.zoneId),
      ),
    [dropdowns.employees, filters.zoneId],
  );

  const openCreate = () => {
    navigate("/old-employee-target-plan/sales-target-plans/new");
  };

  const openEdit = (id) => {
    navigate(`/old-employee-target-plan/sales-target-plans/${id}/edit`);
  };

  // Create and Update now have their own URL, not a popup.
  useEffect(() => {
    if (!isFormPage) return;
    if (isCreatePage) {
      setEditingId(null);
      setForm(initialForm());
      return;
    }

    let active = true;
    setLoading(true);
    service
      .getById(routeEditId)
      .then((data) => {
        if (!active) return;
        setForm(normalizePlan(data));
        setEditingId(routeEditId);
      })
      .catch((error) => {
        if (!active) return;
        toast.error(error?.response?.data?.message || "Failed to load target.");
        navigate("/old-employee-target-plan/sales-target-plans", { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFormPage, isCreatePage, routeEditId, service, navigate]);

  const openDetails = async (id) => {
    setLoading(true);

    try {
      const data = await service.getById(id);

      setSelectedPlan(data);
      setDetailsOpen(true);
    } catch (error) {
      toast.error("Failed to load target details.");
    } finally {
      setLoading(false);
    }
  };

  const changeForm = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const addZone = () => {
    setForm((previous) => ({
      ...previous,
      zones: [...previous.zones, emptyZone()],
    }));
  };

  const removeZone = (zoneIndex) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.filter((_, index) => index !== zoneIndex),
    }));
  };

  const changeZone = (zoneIndex, key, value) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,
              [key]: value,
            }
          : zone,
      ),
    }));
  };

  const selectZone = (zoneIndex, zoneId) => {
    const zoneEmployees = dropdowns.employees.filter(
      (item) =>
        Number(itemId(item, "employeeZoneId", "zoneId")) === Number(zoneId),
    );

    setForm((previous) => ({
      ...previous,
      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,
              zoneId,
              employees: zoneEmployees.map((item) => ({
                employeeId: itemId(item, "employeeId"),
                products: [emptyProduct()],
              })),
            }
          : zone,
      ),
    }));
  };

  const addEmployee = (zoneIndex) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,

              employees: [...zone.employees, emptyEmployee()],
            }
          : zone,
      ),
    }));
  };

  const removeEmployee = (zoneIndex, employeeIndex) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,

              employees: zone.employees.filter(
                (_, currentEmployeeIndex) =>
                  currentEmployeeIndex !== employeeIndex,
              ),
            }
          : zone,
      ),
    }));
  };

  const changeEmployee = (zoneIndex, employeeIndex, key, value) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,

              employees: zone.employees.map((employee, currentEmployeeIndex) =>
                currentEmployeeIndex === employeeIndex
                  ? {
                      ...employee,
                      [key]: value,
                    }
                  : employee,
              ),
            }
          : zone,
      ),
    }));
  };

  const addProduct = (zoneIndex, employeeIndex) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) =>
        index === zoneIndex
          ? {
              ...zone,

              employees: zone.employees.map((employee, currentEmployeeIndex) =>
                currentEmployeeIndex === employeeIndex
                  ? {
                      ...employee,

                      products: [...employee.products, emptyProduct()],
                    }
                  : employee,
              ),
            }
          : zone,
      ),
    }));
  };

  const removeProduct = (zoneIndex, employeeIndex, productIndex) => {
    setForm((previous) => ({
      ...previous,
      zones: previous.zones.map((zone, index) => {
        if (index !== zoneIndex) return zone;

        // Deleting an employee's last target removes the employee card too.
        // Other employees and their targets in the zone remain unchanged.
        const selectedEmployee = zone.employees[employeeIndex];
        if (!selectedEmployee) return zone;

        if (selectedEmployee.products.length <= 1) {
          return {
            ...zone,
            employees: zone.employees.filter(
              (_, currentEmployeeIndex) =>
                currentEmployeeIndex !== employeeIndex,
            ),
          };
        }

        return {
          ...zone,
          employees: zone.employees.map((employee, currentEmployeeIndex) =>
            currentEmployeeIndex === employeeIndex
              ? {
                  ...employee,
                  products: employee.products.filter(
                    (_, currentProductIndex) =>
                      currentProductIndex !== productIndex,
                  ),
                }
              : employee,
          ),
        };
      }),
    }));
  };

  const changeProduct = (
    zoneIndex,
    employeeIndex,
    productIndex,
    key,
    value,
  ) => {
    setForm((previous) => ({
      ...previous,

      zones: previous.zones.map((zone, index) => {
        if (index !== zoneIndex) {
          return zone;
        }

        // First employee থেকে Category / Unit change হলে
        // same zone-এর সব employee-তে same value যাবে
        const shouldApplyToAllEmployees =
          employeeIndex === 0 && (key === "categoryId" || key === "unitId");

        return {
          ...zone,

          employees: zone.employees.map((employee, currentEmployeeIndex) => {
            const shouldUpdateEmployee =
              shouldApplyToAllEmployees ||
              currentEmployeeIndex === employeeIndex;

            if (!shouldUpdateEmployee) {
              return employee;
            }

            return {
              ...employee,

              products: employee.products.map(
                (product, currentProductIndex) => {
                  if (currentProductIndex !== productIndex) {
                    return product;
                  }

                  // Category change হলে previous product clear হবে
                  if (key === "categoryId") {
                    return {
                      ...product,
                      categoryId: value,
                      productId: "",
                    };
                  }

                  return {
                    ...product,
                    [key]: value,
                  };
                },
              ),
            };
          }),
        };
      }),
    }));
  };

  const savePlan = async () => {
    setSaving(true);

    try {
      const payload = buildPayload(form);

      if (editingId) {
        await service.update(editingId, payload);

        toast.success("Sales target updated.");
      } else {
        await service.store(payload);

        toast.success("Sales target created.");
      }

      setEditingId(null);
      setForm(initialForm());
      navigate("/old-employee-target-plan/sales-target-plans");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to save target.",
      );
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await service.updateStatus(id, status);

      toast.success("Status updated successfully.");

      await fetchPlans();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update status.");
    }
  };

  const deletePlan = async (id) => {
    if (!window.confirm("Delete this target plan?")) {
      return;
    }

    try {
      await service.destroy(id);

      toast.success("Target deleted successfully.");

      await fetchPlans();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete target.");
    }
  };

  // Render the existing form on its own full page. All form state,
  // API payloads, zone/employee/product operations remain unchanged.
  if (isFormPage) {
    return (
      <div className="min-h-screen bg-slate-50 p-3 dark:bg-slate-950 md:p-6">
        {loading && routeEditId && !editingId ? (
          <div className="rounded-2xl border bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            Loading sales target...
          </div>
        ) : (
          <TargetFormPage
            form={form}
            editingId={editingId}
            saving={saving}
            changeForm={changeForm}
            addZone={addZone}
            removeZone={removeZone}
            changeZone={changeZone}
            selectZone={selectZone}
            addEmployee={addEmployee}
            removeEmployee={removeEmployee}
            changeEmployee={changeEmployee}
            addProduct={addProduct}
            removeProduct={removeProduct}
            changeProduct={changeProduct}
            dropdowns={dropdowns}
            onClose={() => navigate("/old-employee-target-plan/sales-target-plans")}
            onSave={savePlan}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 dark:bg-slate-950 md:p-6">
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-700 to-purple-700 p-5 text-white shadow-lg md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold">Sales Target Management</h1>

            <p className="mt-1 text-sm text-white/80">
              Zone → Employee → Category / Product
            </p>
          </div>
          <Renderer permissions={[permissions.salesTargetPlans.create]}>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 font-semibold text-indigo-700"
            >
              <FiPlus />
              New Target
            </button>
          </Renderer>
        </div>

        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
            <Field
              label="Search"
              value={filters.search}
              placeholder="Code or name"
              onChange={(value) => changeFilter("search", value)}
            />

            <SelectField
              label="Company"
              value={filters.companyId}
              options={[
                { value: "", label: "All Companies" },
                ...dropdowns.companies.map((item) => ({
                  value: itemId(item, "companyId"),
                  label:
                    itemName(item, "nameEn", "companyName", "name") ||
                    `Company #${itemId(item, "companyId")}`,
                })),
              ]}
              onChange={(value) => changeFilter("companyId", value)}
            />

            <Field
              label="Year"
              type="number"
              value={filters.year}
              onChange={(value) => changeFilter("year", value)}
            />

            <SelectField
              label="Month"
              value={filters.month}
              options={MONTH_OPTIONS}
              onChange={(value) => changeFilter("month", value)}
            />

            <SelectField
              label="Status"
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(value) => changeFilter("status", value)}
            />

            <SelectField
              label="Zone"
              value={filters.zoneId}
              options={[
                { value: "", label: "All Zones" },
                ...dropdowns.zones.map((item) => ({
                  value: itemId(item, "zoneId"),
                  label:
                    itemName(item, "zoneName", "name") ||
                    `Zone #${itemId(item, "zoneId")}`,
                })),
              ]}
              onChange={(value) => changeFilter("zoneId", value)}
            />

            <SelectField
              label="Employee"
              value={filters.employeeId}
              options={[
                { value: "", label: "All Employees" },
                ...filterEmployees.map((item) => ({
                  value: itemId(item, "employeeId"),
                  label:
                    itemName(item, "employeeName", "name") ||
                    `Employee #${itemId(item, "employeeId")}`,
                })),
              ]}
              onChange={(value) => changeFilter("employeeId", value)}
            />

            <Field
              label="Start Date"
              type="date"
              value={filters.fromDate}
              onChange={(value) => changeFilter("fromDate", value)}
            />

            <Field
              label="End Date"
              type="date"
              value={filters.toDate}
              onChange={(value) => changeFilter("toDate", value)}
            />
          </div>
          <br></br>
          <div className="flex justify-start gap-2 md:col-span-2 xl:col-span-5">
            <button
              type="button"
              //onClick={fetchPlans}
              onClick={handleSearch}
              className="flex h-9 w-28 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FiSearch />
              Search
            </button>

            <button
              type="button"
              // onClick={() => setFilters(initialFilters())}
              onClick={handleReset}
              className="flex h-9 w-28 items-center justify-center gap-2 rounded-lg bg-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
            >
              <FiRefreshCw />
              Reset
            </button>
          </div>

          <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-5">
            <Renderer permissions={[permissions.salesTargetPlans.print]}>
              <button
                type="button"
                onClick={handlePrint}
                className="flex h-9 w-28 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <FiPrinter />
                Print
              </button>
            </Renderer>
          </div>
        </div>

        <PlanTable
          plans={plans}
          loading={loading}
          meta={meta}
          changeStatus={changeStatus}
          openDetails={openDetails}
          openEdit={openEdit}
          deletePlan={deletePlan}
          // changePage={(page) => changeFilter("page", page)}
          changePage={handlePageChange}
          dropdowns={dropdowns}
        />
      </div>

      {detailsOpen && selectedPlan && (
        <DetailsModal
          plan={selectedPlan}
          dropdowns={dropdowns}
          onClose={() => {
            setDetailsOpen(false);
            setSelectedPlan(null);
          }}
        />
      )}
    </div>
  );
}

function PlanTable({
  plans,
  loading,
  meta,
  changeStatus,
  openDetails,
  openEdit,
  deletePlan,
  changePage,
  dropdowns,
}) {
  return (
    // <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      {/* <div className="overflow-x-auto"> */}
      <div className="max-h-[calc(100vh-180px)] overflow-auto">
        <table className="min-w-full">
          {/* <thead className="bg-slate-100 dark:bg-slate-800"> */}
        <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-800">

            <tr>
              {[
                "Code",
                "Name",
                "Company",
                "Zones",
                "Employees",
                "Total Target",
                "Period",
                "Duration",
                "Status",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-4 py-3 text-left text-xs font-bold uppercase"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={10} className="p-10 text-center">
                  Loading...
                </td>
              </tr>
            ) : !plans.length ? (
              <tr>
                <td colSpan={10} className="p-10 text-center text-slate-500">
                  No target found.
                </td>
              </tr>
            ) : (
              plans.map((plan) => {
                const zones = Array.isArray(plan.zones) ? plan.zones : [];
                const employees = zones.flatMap((zone) => zone.children || []);
                const uniqueEmployeeIds = [
                  ...new Set(
                    employees
                      .map((employee) => employee.employeeId)
                      .filter(Boolean),
                  ),
                ];
                const planTotal = zones.reduce(
                  (total, zone) => ({
                    targetQty: total.targetQty + numberValue(zone.targetQty),
                    targetBagQty:
                      total.targetBagQty + numberValue(zone.targetBagQty),
                    targetWeightKg:
                      total.targetWeightKg + numberValue(zone.targetWeightKg),
                    targetAmount:
                      total.targetAmount + numberValue(zone.targetAmount),
                  }),
                  {
                    targetQty: 0,
                    targetBagQty: 0,
                    targetWeightKg: 0,
                    targetAmount: 0,
                  },
                );

                return (
                  <tr key={plan.id} className="align-top">
                    <td className="px-4 py-3 font-semibold text-indigo-600">
                      {plan.targetCode || "-"}
                    </td>

                    <td className="px-4 py-3">{plan.targetName || "-"}</td>

                    <td className="px-4 py-3">
                      {findName(
                        dropdowns.companies,
                        plan.companyId,
                        ["companyId", "id"],
                        ["nameEn", "companyName", "name"],
                        `Company #${plan.companyId || "-"}`,
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex max-w-[220px] flex-wrap gap-1.5">
                        {zones.length ? (
                          zones.map((zone) => (
                            <span
                              key={zone.id || zone.zoneId}
                              className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                            >
                              {findName(
                                dropdowns.zones,
                                zone.zoneId,
                                ["zoneId", "id"],
                                ["zoneName", "name"],
                                `Zone #${zone.zoneId || "-"}`,
                              )}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="max-w-[280px] space-y-1">
                        {uniqueEmployeeIds.length ? (
                          uniqueEmployeeIds.map((employeeId) => (
                            <div
                              key={employeeId}
                              className="truncate text-xs font-medium text-slate-700 dark:text-slate-200"
                            >
                              •{" "}
                              {findName(
                                dropdowns.employees,
                                employeeId,
                                ["employeeId"],
                                ["employeeName", "name"],
                                `Employee #${employeeId}`,
                              )}
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="min-w-[150px] space-y-1 rounded-lg bg-slate-100 p-2 text-xs dark:bg-slate-800">
                        <div className="flex justify-between gap-3">
                          <span>Qty</span>
                          <strong>
                            {numberValue(planTotal.targetQty).toLocaleString()}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span>Bags</span>
                          <strong>
                            {numberValue(
                              planTotal.targetBagQty,
                            ).toLocaleString()}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span>Weight</span>
                          <strong>
                            {numberValue(
                              planTotal.targetWeightKg,
                            ).toLocaleString()}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-3 text-emerald-600">
                          <span>Amount</span>
                          <strong>
                            {numberValue(
                              planTotal.targetAmount,
                            ).toLocaleString()}
                          </strong>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 capitalize">
                      {plan.periodType || "-"}
                      <div className="text-xs text-slate-500">
                        {monthName(plan.month)} / {plan.year || "-"}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {plan.fromDate || "-"}
                      <div className="text-xs">to {plan.toDate || "-"}</div>
                    </td>

                    <td className="px-4 py-3">
                      <Renderer
                        permissions={[permissions.salesTargetPlans.approved]}
                        fallback={
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                              statusClasses[plan.status] || statusClasses.draft
                            }`}
                          >
                            {plan.status || "draft"}
                          </span>
                        }
                      >
                        <select
                          value={plan.status || "draft"}
                          onChange={(event) =>
                            changeStatus(plan.id, event.target.value)
                          }
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            statusClasses[plan.status] || statusClasses.draft
                          }`}
                        >
                          {STATUS_OPTIONS.filter((item) => item.value).map(
                            (item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ),
                          )}
                        </select>
                      </Renderer>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Renderer
                          permissions={[permissions.salesTargetPlans.read]}
                        >
                          <ActionButton
                            icon={<FiEye />}
                            color="blue"
                            onClick={() => openDetails(plan.id)}
                          />
                        </Renderer>

                        <Renderer
                          permissions={[permissions.salesTargetPlans.update]}
                        >
                          <ActionButton
                            icon={<FiEdit />}
                            color="amber"
                            onClick={() => openEdit(plan.id)}
                          />
                        </Renderer>

                        <Renderer
                          permissions={[permissions.salesTargetPlans.delete]}
                        >
                          <ActionButton
                            icon={<FiTrash2 />}
                            color="red"
                            onClick={() => deletePlan(plan.id)}
                          />
                        </Renderer>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t p-4 dark:border-slate-700">
        <span className="text-sm">Total: {meta.total || 0}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={meta.current_page <= 1}
            onClick={() => changePage(meta.current_page - 1)}
            className="rounded-lg border p-2 disabled:opacity-40"
          >
            <FiChevronLeft />
          </button>

          <span className="text-sm">
            {meta.current_page || 1} / {meta.last_page || 1}
          </span>

          <button
            type="button"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => changePage(meta.current_page + 1)}
            className="rounded-lg border p-2 disabled:opacity-40"
          >
            <FiChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}

function TargetFormPage({
  form,
  editingId,
  saving,
  changeForm,
  addZone,
  removeZone,
  changeZone,
  selectZone,
  addEmployee,
  removeEmployee,
  changeEmployee,
  addProduct,
  removeProduct,
  changeProduct,
  dropdowns,
  onClose,
  onSave,
}) {
  return (
    <div className="mx-auto max-w-[1750px]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-700 to-purple-700 px-5 py-4 text-white">
          <div>
            <h2 className="text-xl font-bold">
              {editingId ? "Update Sales Target" : "Create Sales Target"}
            </h2>

            <p className="text-xs text-white/75">
              Zone → Employee → Category / Product
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/15 p-2"
          >
            {/* <FiChevronLeft /> */}
            <span className="ml-2 text-sm font-semibold">Back</span>
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 p-4 xl:grid-cols-4 xl:p-5">
          <div className="min-w-0 space-y-5 xl:col-span-3">
            <div className="rounded-xl border p-4 dark:border-slate-700">
              <h3 className="mb-4 text-lg font-bold">
                Target Plan Information
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Target Code
                  </span>
                  <div className="flex h-10 items-center rounded-lg border border-dashed border-indigo-300 bg-indigo-50 px-3 text-sm font-semibold text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300">
                    {form.targetCode || "Auto-generated after save"}
                  </div>
                </div>
                <SelectField
                  label="Company"
                  value={form.companyId}
                  options={[
                    { value: "", label: "Select company" },
                    ...dropdowns.companies.map((item) => ({
                      value: itemId(item, "companyId"),
                      label:
                        itemName(item, "nameEn", "companyName", "name") ||
                        `Company #${itemId(item, "companyId")}`,
                    })),
                  ]}
                  onChange={(value) => changeForm("companyId", value)}
                />

                <Field
                  label="Target Name"
                  value={form.targetName}
                  onChange={(value) => changeForm("targetName", value)}
                />

                <SelectField
                  label="KPI Type"
                  value={form.kpiType}
                  options={KPI_OPTIONS}
                  onChange={(value) => changeForm("kpiType", value)}
                />

                <SelectField
                  label="Period"
                  value={form.periodType}
                  options={PERIOD_OPTIONS}
                  onChange={(value) => changeForm("periodType", value)}
                />

                <Field
                  label="Year"
                  type="number"
                  value={form.year}
                  onChange={(value) => changeForm("year", value)}
                />

                <SelectField
                  label="Month"
                  value={form.month}
                  options={MONTH_OPTIONS.filter((item) => item.value !== "")}
                  onChange={(value) => changeForm("month", value)}
                />

                <SelectField
                  label="Status"
                  value={form.status}
                  options={STATUS_OPTIONS.filter((item) => item.value)}
                  onChange={(value) => changeForm("status", value)}
                />

                <Field
                  label="From Date"
                  type="date"
                  value={form.fromDate}
                  onChange={(value) => changeForm("fromDate", value)}
                />

                <Field
                  label="To Date"
                  type="date"
                  value={form.toDate}
                  onChange={(value) => changeForm("toDate", value)}
                />

                <div className="sm:col-span-2">
                  <Field
                    label="Remarks"
                    value={form.remarks}
                    onChange={(value) => changeForm("remarks", value)}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <FiMapPin className="text-indigo-600" />
                Zone Targets
              </h3>

              <button
                type="button"
                onClick={addZone}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <FiPlus />
                Add Zone
              </button>
            </div>

            {form.zones.map((zone, zoneIndex) => (
              <ZoneCard
                key={zoneIndex}
                zone={zone}
                zoneIndex={zoneIndex}
                removeZone={removeZone}
                changeZone={changeZone}
                selectZone={selectZone}
                addEmployee={addEmployee}
                removeEmployee={removeEmployee}
                changeEmployee={changeEmployee}
                addProduct={addProduct}
                removeProduct={removeProduct}
                changeProduct={changeProduct}
                dropdowns={dropdowns}
              />
            ))}
          </div>

          <aside className="min-h-[560px] rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40 xl:sticky xl:top-5 xl:col-span-1">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-700">
              <FiUsers className="text-indigo-500" />
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                Target History
              </h3>
            </div>
            <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-4 text-sm leading-relaxed text-slate-500 dark:border-slate-600 dark:text-slate-400">
              History panel reserved for previous targets and activity. No
              history API is connected yet.
            </div>
          </aside>
        </div>

        <div className="flex justify-end gap-3 border-t bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-5 py-2.5"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            <FiSave />

            {saving ? "Saving..." : editingId ? "Update" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ZoneCard({
  zone,
  zoneIndex,
  removeZone,
  changeZone,
  selectZone,
  addEmployee,
  removeEmployee,
  changeEmployee,
  addProduct,
  removeProduct,
  changeProduct,
  dropdowns,
}) {
  const total = sumEmployees(zone.employees);

  return (
    <div className="overflow-hidden rounded-xl border-2 border-indigo-300 dark:border-indigo-800">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 bg-indigo-100 p-4 dark:bg-indigo-950/40">
        <div className="min-w-[120px]">
          <h4 className="font-bold text-indigo-700 dark:text-indigo-300">
            Zone #{zoneIndex + 1}
          </h4>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-base font-bold text-slate-800 dark:text-slate-100 md:text-lg">
          <span>Qty: {numberValue(total.targetQty).toLocaleString()}</span>
          <span>Bags: {numberValue(total.targetBagQty).toLocaleString()}</span>
          <span>
            Weight: {numberValue(total.targetWeightKg).toLocaleString()}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">
            Amount: {numberValue(total.targetAmount).toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => removeZone(zoneIndex)}
          className="rounded-lg bg-red-500/10 p-2 text-red-600"
        >
          <FiTrash2 />
        </button>
      </div>

      <div className="p-4">
        <SelectField
          label="Zone"
          value={zone.zoneId}
          options={[
            { value: "", label: "Select zone" },
            ...dropdowns.zones.map((item) => ({
              value: itemId(item, "zoneId"),
              label:
                itemName(item, "zoneName", "name") ||
                `Zone #${itemId(item, "zoneId")}`,
            })),
          ]}
          onChange={(value) => selectZone(zoneIndex, value)}
        />
      </div>

      <div className="border-t p-4 dark:border-indigo-800">
        <div className="mb-3 flex items-center justify-between">
          <h5 className="flex items-center gap-2 font-bold">
            <FiUsers className="text-emerald-600" />
            Employees
          </h5>

          <span className="text-xs text-slate-500">
            {zone.zoneId
              ? `${zone.employees.length} employee(s) loaded`
              : "Select a zone to load employees"}
          </span>
        </div>

        <div className="space-y-4">
          {zone.employees.map((employee, employeeIndex) => (
            <EmployeeCard
              key={employeeIndex}
              employee={employee}
              zoneIndex={zoneIndex}
              employeeIndex={employeeIndex}
              removeEmployee={removeEmployee}
              changeEmployee={changeEmployee}
              addProduct={addProduct}
              removeProduct={removeProduct}
              changeProduct={changeProduct}
              zoneId={zone.zoneId}
              dropdowns={dropdowns}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmployeeCard({
  employee,
  zoneIndex,
  employeeIndex,
  removeEmployee,
  changeEmployee,
  addProduct,
  removeProduct,
  changeProduct,
  zoneId,
  dropdowns,
}) {
  const total = sumProducts(employee.products);
  const zoneEmployees = dropdowns.employees.filter((item) => {
    if (!zoneId) return true;
    return Number(itemId(item, "employeeZoneId", "zoneId")) === Number(zoneId);
  });
  const selectedEmployee = zoneEmployees.find(
    (item) =>
      String(itemId(item, "employeeId")) === String(employee.employeeId),
  );
  const employeeName =
    itemName(selectedEmployee, "employeeName", "name") ||
    `Employee #${employee.employeeId || employeeIndex + 1}`;

  return (
    <div className="rounded-xl border border-emerald-300 dark:border-emerald-800">
      <div className="flex items-center justify-between bg-emerald-50 p-3 dark:bg-emerald-950/30">
        <div>
          <h5 className="font-bold text-emerald-700">{employeeName}</h5>

          <Summary total={total} />
        </div>
        <button
          type="button"
          onClick={() => removeEmployee(zoneIndex, employeeIndex)}
          title={`Remove ${employeeName} from this target plan`}
          aria-label={`Remove ${employeeName} from this target plan`}
          className="ml-3 shrink-0 rounded-lg bg-red-500/10 p-2 text-red-600 hover:bg-red-500/20"
        >
          <FiTrash2 />
        </button>
      </div>

      <div className="border-t p-4 dark:border-emerald-800">
        <div className="mb-3 flex items-center justify-between">
          <h6 className="flex items-center gap-2 font-bold">
            <FiPackage className="text-purple-600" />
            Set Target Category-wise or Product-wise
          </h6>

          <button
            type="button"
            onClick={() => addProduct(zoneIndex, employeeIndex)}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-3 py-2 text-sm text-white"
          >
            <FiPlus />
            Add Target
          </button>
        </div>

        <div className="space-y-3">
          {employee.products.map((product, productIndex) => (
            <ProductRow
              key={productIndex}
              product={product}
              zoneIndex={zoneIndex}
              employeeIndex={employeeIndex}
              productIndex={productIndex}
              removeProduct={removeProduct}
              changeProduct={changeProduct}
              products={dropdowns.products}
              categories={dropdowns.categories}
              units={dropdowns.units}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductRow({
  product,
  zoneIndex,
  employeeIndex,
  productIndex,
  removeProduct,
  changeProduct,
  products,
  categories,
  units,
}) {
  const update = (key, value) => {
    changeProduct(zoneIndex, employeeIndex, productIndex, key, value);
  };

  const filteredProducts = products.filter((item) => {
    if (!product.categoryId) return false;

    return String(item?.category?.id ?? "") === String(product.categoryId);
  });

  const isTonUnit = (unitId) => {
    const unit = units.find(
      (item) => String(itemId(item, "unitId")) === String(unitId),
    );
    const name = itemName(
      unit,
      "unitName",
      "nameEn",
      "name",
      "shortName",
      "unitCode",
    ).toLowerCase();
    return name === "ton" || name === "mt" || name.includes("metric ton");
  };

  const updateQty = (value) => {
    update("targetQty", value);
    if (isTonUnit(product.unitId)) {
      update("targetWeightKg", numberValue(value) * 1000);
    }
  };

  const updateUnit = (value) => {
    update("unitId", value);
    if (isTonUnit(value)) {
      update("targetWeightKg", numberValue(product.targetQty) * 1000);
    }
  };

  return (
    <div className="rounded-xl border border-purple-300 bg-purple-50/30 p-4 dark:border-purple-800 dark:bg-purple-950/20">
      <div className="mb-3 flex items-center justify-between">
        <h6 className="font-bold text-purple-700 dark:text-purple-300">
          Target #{productIndex + 1}
        </h6>

        <button
          type="button"
          onClick={() => removeProduct(zoneIndex, employeeIndex, productIndex)}
          className="rounded-lg bg-red-500/10 p-2 text-red-600"
        >
          <FiTrash2 />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label="Target Type"
          value={product.targetType}
          options={TARGET_TYPE_OPTIONS}
          onChange={(value) => {
            update("targetType", value);
            update("categoryId", "");
            update("productId", "");
          }}
        />

        <SelectField
          label="Category"
          value={product.categoryId}
          options={[
            { value: "", label: "Select category" },
            ...categories.map((item) => ({
              value: itemId(item, "categoryId"),
              label:
                itemName(
                  item,
                  "categoryName",
                  "categoryNameEn",
                  "nameEn",
                  "name",
                ) || `Category #${itemId(item, "categoryId")}`,
            })),
          ]}
          onChange={(value) => {
            update("categoryId", value);
            update("productId", "");
          }}
        />

        {product.targetType === "product" && (
          <SelectField
            label="Product"
            value={product.productId}
            options={[
              { value: "", label: "Select product" },
              ...filteredProducts.map((item) => ({
                value: item.id,
                label:
                  itemName(item, "productName", "nameEn", "name") ||
                  `Product #${item.id}`,
              })),
            ]}
            onChange={(value) => {
              update("productId", value);
              const selectedProduct = filteredProducts.find(
                (item) => Number(item.id) === Number(value),
              );
              const selectedUnitId = selectedProduct?.unit?.id ?? "";

              if (selectedUnitId) updateUnit(selectedUnitId);
            }}
          />
        )}

        <SelectField
          label="Unit"
          value={product.unitId}
          options={[
            { value: "", label: "Select unit" },
            ...units.map((item) => ({
              value: itemId(item, "unitId"),
              label:
                itemName(item, "unitName", "nameEn", "name", "shortName") ||
                `Unit #${itemId(item, "unitId")}`,
            })),
          ]}
          onChange={updateUnit}
        />

        <Field
          label="Target Qty"
          type="number"
          value={product.targetQty}
          onChange={updateQty}
        />
        {product.targetType === "product" && (
          <Field
            label="Target Bags"
            type="number"
            value={product.targetBagQty}
            onChange={(value) => update("targetBagQty", value)}
          />
        )}
        <Field
          label="Weight KG"
          type="number"
          value={product.targetWeightKg}
          onChange={(value) => update("targetWeightKg", value)}
        />

        <Field
          label="Target Amount"
          type="number"
          value={product.targetAmount}
          onChange={(value) => update("targetAmount", value)}
        />

        <div className="sm:col-span-2">
          <Field
            label="Remarks"
            value={product.remarks}
            onChange={(value) => update("remarks", value)}
          />
        </div>
      </div>
    </div>
  );
}

function DetailsModal({ plan, dropdowns, onClose }) {
  const findName = (list, value, idKeys, nameKeys, fallback) => {
    const found = list.find((item) =>
      idKeys.some((key) => Number(item?.[key]) === Number(value)),
    );
    return itemName(found, ...nameKeys) || fallback;
  };

  const companyName = findName(
    dropdowns.companies,
    plan.companyId,
    ["companyId", "id"],
    ["nameEn", "companyName", "name"],
    `Company #${plan.companyId || "-"}`,
  );

  const planTotal = (plan.zones || []).reduce(
    (total, zone) => ({
      targetQty: total.targetQty + numberValue(zone.targetQty),
      targetBagQty: total.targetBagQty + numberValue(zone.targetBagQty),
      targetWeightKg: total.targetWeightKg + numberValue(zone.targetWeightKg),
      targetAmount: total.targetAmount + numberValue(zone.targetAmount),
    }),
    {
      targetQty: 0,
      targetBagQty: 0,
      targetWeightKg: 0,
      targetAmount: 0,
    },
  );

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/85 p-3 backdrop-blur-sm md:p-6">
      <div className="mx-auto flex h-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-50 shadow-2xl dark:bg-slate-950">
        <div className="relative overflow-hidden bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-700 px-5 py-5 text-white md:px-7">
          <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-white/10" />
          <div className="absolute right-28 top-12 h-24 w-24 rounded-full bg-white/5" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                  Sales Target Details
                </span>
                <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold capitalize text-emerald-100">
                  {plan.status || "draft"}
                </span>
              </div>

              <h2 className="text-2xl font-bold md:text-3xl">
                {plan.targetName || "-"}
              </h2>

              <p className="mt-1 text-sm text-white/80">
                {plan.targetCode || "-"} <span className="mx-2">•</span>
                {companyName}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 transition hover:bg-white/25"
            >
              <FiX size={22} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:px-7">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Target Qty", planTotal.targetQty, "text-blue-600"],
                ["Target Bags", planTotal.targetBagQty, "text-amber-600"],
                ["Weight KG", planTotal.targetWeightKg, "text-violet-600"],
                ["Target Amount", planTotal.targetAmount, "text-emerald-600"],
              ].map(([label, value, color]) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                  </p>
                  <p className={`mt-1 text-xl font-bold ${color}`}>
                    {numberValue(value).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5 p-5 md:p-7">
            {(plan.zones || []).map((zone) => (
              <div
                key={zone.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-purple-50 px-5 py-4 dark:border-slate-800 dark:from-indigo-950/40 dark:to-purple-950/30 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                      <FiMapPin size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
                        Zone
                      </p>
                      <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                        {findName(
                          dropdowns.zones,
                          zone.zoneId,
                          ["zoneId", "id"],
                          ["zoneName", "name"],
                          `Zone #${zone.zoneId || "-"}`,
                        )}
                      </h3>
                    </div>
                  </div>

                  <Summary total={zone} />
                </div>

                <div className="space-y-4 p-4 md:p-5">
                  {(zone.children || []).map((employee) => (
                    <div
                      key={employee.id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40"
                    >
                      <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-700 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                            <FiUsers size={17} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">
                              Sales Employee
                            </p>
                            <h4 className="font-bold text-slate-800 dark:text-slate-100">
                              {findName(
                                dropdowns.employees,
                                employee.employeeId,
                                ["employeeId"],
                                ["employeeName", "name"],
                                `Employee #${employee.employeeId || "-"}`,
                              )}
                            </h4>
                          </div>
                        </div>

                        <Summary total={employee} />
                      </div>

                      <div className="overflow-x-auto p-3">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr>
                              <th className="rounded-l-lg bg-slate-200 p-3 text-left text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Product
                              </th>
                              <th className="bg-slate-200 p-3 text-right text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Qty
                              </th>
                              <th className="bg-slate-200 p-3 text-right text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Bags
                              </th>
                              <th className="bg-slate-200 p-3 text-right text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Weight KG
                              </th>
                              <th className="rounded-r-lg bg-slate-200 p-3 text-right text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Amount
                              </th>
                            </tr>
                          </thead>

                          <tbody>
                            {(employee.children || []).map((product) => (
                              <tr
                                key={product.id}
                                className="border-b border-slate-200 last:border-0 dark:border-slate-700"
                              >
                                <td className="p-3 font-semibold text-slate-800 dark:text-slate-100">
                                  <span className="flex items-center gap-2">
                                    <FiPackage className="shrink-0 text-purple-500" />
                                    {findName(
                                      dropdowns.products,
                                      product.productId,
                                      ["productId", "id"],
                                      ["productName", "nameEn", "name"],
                                      `Product #${product.productId || "-"}`,
                                    )}
                                  </span>
                                </td>

                                <td className="p-3 text-right">
                                  {numberValue(
                                    product.targetQty,
                                  ).toLocaleString()}
                                </td>

                                <td className="p-3 text-right">
                                  {numberValue(
                                    product.targetBagQty,
                                  ).toLocaleString()}
                                </td>

                                <td className="p-3 text-right">
                                  {numberValue(
                                    product.targetWeightKg,
                                  ).toLocaleString()}
                                </td>

                                <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                  {numberValue(
                                    product.targetAmount,
                                  ).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Summary({ total }) {
  return (
    <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
      <span>Qty: {numberValue(total.targetQty)}</span>

      <span>Bags: {numberValue(total.targetBagQty)}</span>

      <span>Weight: {numberValue(total.targetWeightKg)}</span>

      <span>Amount: {numberValue(total.targetAmount).toLocaleString()}</span>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder = "" }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>

      <input
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
      />
    </label>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>

      <select
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ActionButton({ icon, color, onClick }) {
  const colors = {
    blue: "bg-blue-500/10 text-blue-600",
    amber: "bg-amber-500/10 text-amber-600",
    red: "bg-red-500/10 text-red-600",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors[color]}`}
    >
      {icon}
    </button>
  );
}
