import React, { useEffect, useMemo, useState } from "react";

import { createPortal } from "react-dom";

import SalesEmployeeFlatService from "@/services/SalesEmployeeFlatService";
import ZoneService from "@/services/ZoneService";
import DepartmentService from "@/services/DepartmentService";
import Select from "react-select";
import "./SalesEmployeeFlatPage.css";

const salesEmployeeFlatService = new SalesEmployeeFlatService();

const zoneService = new ZoneService();

const departmentService = new DepartmentService();

const initialForm = {
  id: null,
  employeeId: "",
  employeeName: "",
  phone_number: "",
  officeNumber: "",
  companyName: "",
  sectorName: "",
  departmentName: "",
  designationName: "",
  status: "approved",
  sGross: "",
  jDate: "",
  tLeave: "",
  zoneId: "",
};

const SalesEmployeeFlatPage = () => {
  const [employees, setEmployees] = useState([]);
  const [zones, setZones] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [formData, setFormData] = useState(initialForm);

  const [employeeFilter, setEmployeeFilter] = useState(null);
  const [zoneFilter, setZoneFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!showModal) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [showModal]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const results = await Promise.allSettled([
        salesEmployeeFlatService.getAll(),
        zoneService.getAll(),
        departmentService.getAll(),
      ]);

      const employeeData =
        results[0].status === "fulfilled" ? extractArray(results[0].value) : [];

      const zoneData =
        results[1].status === "fulfilled" ? extractArray(results[1].value) : [];

      const departmentData =
        results[2].status === "fulfilled" ? extractArray(results[2].value) : [];

      setEmployees(employeeData);
      setZones(zoneData);
      setDepartments(departmentData);

      if (results[0].status === "rejected") {
        throw results[0].reason;
      }

      if (results[1].status === "rejected") {
        console.error("Zone load error:", results[1].reason);
      }

      if (results[2].status === "rejected") {
        console.error("Department load error:", results[2].reason);
      }
    } catch (error) {
      console.error("Initial load error:", error?.response || error);

      setErrorMessage(
        error?.response?.data?.message || "Sales employee data load করা যায়নি।",
      );
    } finally {
      setLoading(false);
    }
  };

  const getEmployees = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const response = await salesEmployeeFlatService.getAll();

      setEmployees(extractArray(response));
    } catch (error) {
      console.error("Employee load error:", error?.response || error);

      setEmployees([]);

      setErrorMessage(
        error?.response?.data?.message || "Sales employee list load করা যায়নি।",
      );
    } finally {
      setLoading(false);
    }
  };

  // const employeeOptions = useMemo(() => {
  //   return [...employees]
  //     .sort((a, b) =>
  //       String(a.employeeName || "").localeCompare(
  //         String(b.employeeName || ""),
  //       ),
  //     )
  //     .map((employee) => ({
  //       value: employee.id,
  //       label:
  //         `${employee.employeeName || "Unknown"}` +
  //         `${
  //           employee.employeeId ? ` | Employee ID: ${employee.employeeId}` : ""
  //         }`,
  //       employee,
  //     }));
  // }, [employees]);


 const employeeOptions = useMemo(() => {
  return [...employees]
    .filter(
      (employee) =>
        normalizeText(employee.departmentName) ===
        normalizeText("Sales & Marketing"),
    )
    .sort((a, b) =>
      String(a.employeeName || "").localeCompare(
        String(b.employeeName || ""),
      ),
    )
    .map((employee) => ({
      value: employee.id,
      label:
        `${employee.employeeName || "Unknown"}` +
        ` | ${employee.departmentName || "No Department"}` +
        `${
          employee.employeeId ? ` | Employee ID: ${employee.employeeId}` : ""
        }`,
      employee,
    }));
}, [employees]);

  const zoneOptions = useMemo(() => {
    return zones
      .map((zone) => ({
        id: zone.id ?? zone.zoneId ?? zone.value ?? null,

        name: zone.zoneName ?? zone.name ?? zone.zone_name ?? zone.label ?? "",
      }))
      .filter((zone) => zone.id !== null && zone.name !== "")
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [zones]);

  const departmentOptions = useMemo(() => {
    return departments
      .map((department) => ({
        id:
          department.id ?? department.departmentId ?? department.value ?? null,

        name:
          department.name ??
          department.departmentName ??
          department.department_name ??
          department.label ??
          "",
      }))
      .filter((department) => department.id !== null && department.name !== "")
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [departments]);

  const filteredEmployees = useMemo(() => {
    const selectedDepartment = departmentOptions.find(
      (department) => String(department.id) === String(departmentFilter),
    );

    return employees.filter((employee) => {
      const matchesEmployee =
        !employeeFilter?.value ||
        String(employee.id) === String(employeeFilter.value);

      const matchesZone =
        !zoneFilter || String(employee.zoneId) === String(zoneFilter);

      const matchesDepartment =
        !departmentFilter ||
        normalizeText(employee.departmentName) ===
          normalizeText(selectedDepartment?.name);

      return matchesEmployee && matchesZone && matchesDepartment;
    });
  }, [
    employees,
    employeeFilter,
    zoneFilter,
    departmentFilter,
    departmentOptions,
  ]);

  const openEditModal = (employee) => {
    setSuccessMessage("");
    setErrorMessage("");
    setValidationErrors({});

    setFormData({
      id: employee.id,
      employeeId: employee.employeeId ?? "",
      employeeName: employee.employeeName ?? "",
      phone_number: employee.phone_number ?? "",
      officeNumber: employee.officeNumber ?? "",
      companyName: employee.companyName ?? "",
      sectorName: employee.sectorName ?? "",
      departmentName: employee.departmentName ?? "",
      designationName: employee.designationName ?? "",
      status: String(employee.status || "approved").toLowerCase(),
      sGross: employee.sGross ?? "",
      jDate: formatDate(employee.jDate),
      tLeave: employee.tLeave ?? "",
      zoneId: employee.zoneId ?? "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (updating) return;

    setShowModal(false);
    setFormData(initialForm);
    setValidationErrors({});
    setErrorMessage("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (validationErrors[name]) {
      setValidationErrors((previous) => ({
        ...previous,
        [name]: undefined,
      }));
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!formData.id) {
      setErrorMessage("Update করার জন্য employee পাওয়া যায়নি।");
      return;
    }

    try {
      setUpdating(true);
      setSuccessMessage("");
      setErrorMessage("");
      setValidationErrors({});

      const payload = {
        employeeName: formData.employeeName.trim(),

        phone_number: formData.phone_number.trim() || null,

        officeNumber: formData.officeNumber.trim() || null,

        companyName: formData.companyName.trim(),

        sectorName: formData.sectorName.trim() || null,

        departmentName: formData.departmentName.trim() || null,

        designationName: formData.designationName.trim() || null,

        status: formData.status,

        sGross: formData.sGross === "" ? null : Number(formData.sGross),

        jDate: formData.jDate || null,

        tLeave: formData.tLeave === "" ? null : Number(formData.tLeave),

        zoneId: formData.zoneId === "" ? null : Number(formData.zoneId),
      };

      const response = await salesEmployeeFlatService.update(
        formData.id,
        payload,
      );

      setShowModal(false);
      setFormData(initialForm);

      setSuccessMessage(response?.message || "Employee successfully updated.");

      await getEmployees();
    } catch (error) {
      console.error("Employee update error:", error?.response || error);

      if (error?.response?.status === 422) {
        setValidationErrors(error?.response?.data?.errors || {});

        setErrorMessage("অনুগ্রহ করে প্রয়োজনীয় তথ্যগুলো যাচাই করুন।");
      } else {
        setErrorMessage(
          error?.response?.data?.message || "Employee update করা যায়নি।",
        );
      }
    } finally {
      setUpdating(false);
    }
  };

  const resetFilters = () => {
    setEmployeeFilter(null);
    setZoneFilter("");
    setDepartmentFilter("");
  };

  const handlePrint = () => {
    if (filteredEmployees.length === 0) {
      setErrorMessage("Print করার জন্য কোনো employee data নেই।");
      return;
    }

    const selectedZone = zoneOptions.find(
      (zone) => String(zone.id) === String(zoneFilter),
    );

    const selectedDepartment = departmentOptions.find(
      (department) => String(department.id) === String(departmentFilter),
    );

    const printData = {
      title: "Sales Employee List",

      filters: {
        employee: employeeFilter?.label || "All Employees",

        zone: selectedZone?.name || "All Zones",

        department: selectedDepartment?.name || "All Departments",
      },

      total: filteredEmployees.length,
      employees: filteredEmployees,
      generatedAt: new Date().toISOString(),
    };

    localStorage.setItem(
      "salesEmployeeFlatPrintData",
      JSON.stringify(printData),
    );

    window.open(
      "/_print/sales-employees-flat-print",
      "_blank",
      "noopener,noreferrer",
    );
  };

  const fieldError = (fieldName) => {
    return validationErrors?.[fieldName]?.[0] || "";
  };

  return (
    <div className="sef-page">
      <div className="sef-header">
        <div>
          <h1>Sales Employee Setup</h1>

          {/* <p>Manage approved employees and zone assignments</p> */}
        </div>

        <div className="sef-header-actions">
          <div className="sef-count">
            <span>Approved Employees</span>
            <strong>{employees.length}</strong>
          </div>
          <button
            type="button"
            className="sef-button sef-button-print"
            onClick={handlePrint}
            disabled={loading || filteredEmployees.length === 0}
          >
            Print
          </button>
          <button
            type="button"
            className="sef-button sef-button-refresh"
            onClick={loadInitialData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh Data"}
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="sef-alert sef-alert-success">
          <span>{successMessage}</span>

          <button type="button" onClick={() => setSuccessMessage("")}>
            ×
          </button>
        </div>
      )}

      {!showModal && errorMessage && (
        <div className="sef-alert sef-alert-danger">
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="sef-filter-card">
        <div className="sef-filter-header">
          <div>
            <h3>Employee Filters</h3>

            {/* <p>Employee, zone অথবা department অনুযায়ী data filter করুন</p> */}
          </div>

          <button
            type="button"
            className="sef-clear-filter"
            onClick={resetFilters}
          >
            Clear Filters
          </button>
        </div>

        <div className="sef-filter-grid">
          <div className="sef-field">
            <label>Employee</label>

            <Select
              // className="sef-react-select"
              // classNamePrefix="sef-select"
              className="react-select"
              classNamePrefix="select"
              options={employeeOptions}
              value={employeeFilter}
              onChange={(selectedOption) => setEmployeeFilter(selectedOption)}
              placeholder="Search employee..."
              isSearchable
              isClearable
              isLoading={loading}
              isDisabled={loading}
              noOptionsMessage={() => "Employee পাওয়া যায়নি"}
              loadingMessage={() => "Employee loading..."}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={{
                menuPortal: (base) => ({
                  ...base,
                  zIndex: 2147483647,
                }),
              }}
            />
          </div>

          <div className="sef-field">
            <label>Zone</label>

            <select
              value={zoneFilter}
              onChange={(event) => setZoneFilter(event.target.value)}
              disabled={loading}
            >
              <option value="">All Zones</option>

              {zoneOptions.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sef-field">
            <label>Department</label>

            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              disabled={loading}
            >
              <option value="">All Departments</option>

              {departmentOptions.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="sef-table-card">
        <div className="sef-table-title">
          <div>
            <h2>Employee List</h2>

            <p>
              Showing {filteredEmployees.length} of {employees.length} employees
            </p>
          </div>
        </div>

        <div className="sef-table-wrapper">
          <table className="sef-table">
            <thead>
              <tr>
                <th>SL</th>
                <th>Employee</th>
                <th>Contact</th>
                <th>Company & Sector</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Zone</th>
                <th>Status</th>
                <th className="sef-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9">
                    <div className="sef-empty">
                      <div className="sef-loader" />

                      <h3>Loading employees...</h3>
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="9">
                    <div className="sef-empty">
                      <div className="sef-empty-icon">!</div>

                      <h3>No approved employee found</h3>

                      <p>Search এবং filters check করুন।</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee, index) => (
                  <tr key={employee.id}>
                    <td>
                      <span className="sef-sl">{index + 1}</span>
                    </td>

                    <td>
                      <div className="sef-employee">
                        <div className="sef-avatar">
                          {getInitials(employee.employeeName)}
                        </div>

                        <div>
                          <strong>{employee.employeeName || "-"}</strong>

                          <span>Employee ID: {employee.employeeId || "-"}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <strong className="sef-normal">
                        {employee.phone_number || "-"}
                      </strong>

                      <span className="sef-subtext">
                        Office: {employee.officeNumber || "-"}
                      </span>
                    </td>

                    <td>
                      <strong className="sef-normal">
                        {employee.companyName || "-"}
                      </strong>

                      <span className="sef-subtext">
                        {employee.sectorName || "-"}
                      </span>
                    </td>

                    <td>{employee.departmentName || "-"}</td>

                    <td>{employee.designationName || "-"}</td>

                    <td>
                      <span className="sef-zone-badge">
                        {employee.zoneName || "Not Assigned"}
                      </span>
                    </td>

                    <td>
                      <span className="sef-status">{employee.status}</span>
                    </td>

                    <td className="sef-center">
                      <button
                        type="button"
                        className="sef-edit-button"
                        onClick={() => openEditModal(employee)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal &&
        createPortal(
          <div className="sef-modal-overlay" onMouseDown={closeModal}>
            <div
              className="sef-modal"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="sef-modal-header">
                <div>
                  <h2>Update Employee</h2>

                  <p>Employee ID: {formData.employeeId}</p>
                </div>

                <button
                  type="button"
                  className="sef-modal-close"
                  onClick={closeModal}
                  disabled={updating}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleUpdate}>
                <div className="sef-modal-body">
                  {errorMessage && (
                    <div className="sef-alert sef-alert-danger">
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="sef-form-grid">
                    <div className="sef-field">
                      <label>Employee</label>
                      <input
                        type="text"
                        value={formData.employeeName || ""}
                        disabled
                      />
                    </div>

                    <InputField
                      label="Phone Number"
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleChange}
                      error={fieldError("phone_number")}
                    />

                    <InputField
                      label="Office Number"
                      name="officeNumber"
                      value={formData.officeNumber}
                      onChange={handleChange}
                      error={fieldError("officeNumber")}
                    />

                    <InputField
                      label="Company Name"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      error={fieldError("companyName")}
                      required
                    />

                    <InputField
                      label="Sector Name"
                      name="sectorName"
                      value={formData.sectorName}
                      onChange={handleChange}
                    />

                    <div className="sef-field">
                      <label>Department</label>

                      <select
                        name="departmentName"
                        value={formData.departmentName}
                        onChange={handleChange}
                      >
                        <option value="">Select Department</option>

                        {departmentOptions.map((department) => (
                          <option key={department.id} value={department.name}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <InputField
                      label="Designation"
                      name="designationName"
                      value={formData.designationName}
                      onChange={handleChange}
                    />

                    <div className="sef-field">
                      <label>Zone</label>

                      <select
                        name="zoneId"
                        value={formData.zoneId}
                        onChange={handleChange}
                      >
                        <option value="">Select Zone</option>

                        {zoneOptions.map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <InputField
                      label="Gross Salary"
                      name="sGross"
                      type="number"
                      value={formData.sGross}
                      onChange={handleChange}
                    />

                    <InputField
                      label="Joining Date"
                      name="jDate"
                      type="date"
                      value={formData.jDate}
                      onChange={handleChange}
                    />

                    <InputField
                      label="Total Leave"
                      name="tLeave"
                      type="number"
                      value={formData.tLeave}
                      onChange={handleChange}
                    />

                    <div className="sef-field">
                      <label>Status</label>

                      <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        required
                      >
                        <option value="approved">Approved</option>

                        <option value="pending">Pending</option>

                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="sef-modal-footer">
                  <button
                    type="button"
                    className="sef-button sef-cancel-button"
                    onClick={closeModal}
                    disabled={updating}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="sef-button sef-save-button"
                    disabled={updating}
                  >
                    {updating ? "Updating..." : "Update Employee"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

const InputField = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  error = "",
  required = false,
}) => {
  return (
    <div className="sef-field">
      <label>
        {label}

        {required && <span> *</span>}
      </label>

      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        required={required}
        className={error ? "sef-input-error" : ""}
      />

      {error && <small className="sef-error-text">{error}</small>}
    </div>
  );
};

const extractArray = (response) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  return [];
};

const normalizeText = (value) => {
  return String(value ?? "")
    .trim()
    .toLowerCase();
};

const getInitials = (name) => {
  if (!name) return "NA";

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
};

const formatDate = (date) => {
  if (!date) return "";

  return String(date).substring(0, 10);
};

export default SalesEmployeeFlatPage;
