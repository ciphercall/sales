import React, { useEffect, useState } from "react";
import dayjs from "dayjs";
import EmployeeService from "@/services/EmployeeService";

// helpers
function toBool(v) {
  if (v === true || v === 1 || v === "1") return true;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "yes" || s === "true";
  }
  return false;
}
const toYN = (v) => (toBool(v) ? "Yes" : "No");
const fmt = (d) => (d ? dayjs(d).format("MMMM D, YYYY") : "—");

// presentational
const KeyValuePair = ({ name, value }) => (
  <div className="flex justify-between py-2">
    <div className="font-semibold text-gray-600 dark:text-gray-300">{name}</div>
    <div className="text-gray-900 dark:text-gray-100">{value ?? "—"}</div>
  </div>
);

const StatusBadge = ({ status }) => {
  const s = (status || "").toString().toLowerCase();
  const colors = {
    active: "bg-green-500 text-white",
    approved: "bg-green-500 text-white",
    pending: "bg-amber-500 text-white",
    suspended: "bg-orange-500 text-white",
    resigned: "bg-red-500 text-white",
  };
  return (
    <span
      className={`rounded-full px-3 py-1 text-sm font-semibold ${colors[s] || "bg-slate-600 text-white"}`}
    >
      {status || "—"}
    </span>
  );
};

const DriverDetails = ({ details }) => {
  const [employeeName, setEmployeeName] = useState("—");

  // derive values (details না থাকলেও undefined-safe)
  const isEmp = toBool(details?.isOurEmployee);
  const employeeId = details?.employeeId ?? details?.EmployeeId ?? null;

  // ✔️ hooks must run every render; guard inside the effect
  useEffect(() => {
    let alive = true;

    (async () => {
      if (!details) return; // details না থাকলে কিছু করবেন না
      if (!isEmp || !employeeId) {
        if (alive) setEmployeeName("—");
        return;
      }
      if (details.employeeName) {
        // API যদি নাম দিয়ে থাকে
        if (alive) setEmployeeName(details.employeeName);
        return;
      }
      try {
        const list = await new EmployeeService().getSalesEmpList();
        const name =
          list?.find((e) => Number(e.id) === Number(employeeId))
            ?.employeeName || "—";
        if (alive) setEmployeeName(name);
      } catch {
        if (alive) setEmployeeName("—");
      }
    })();

    return () => {
      alive = false;
    };
  }, [details, isEmp, employeeId]);

  // এখন safe — সব hooks কল হয়ে গেছে
  if (!details) return <div>Loading...</div>;

  return (
    <div className="mx-auto max-w-3xl rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
      <h2 className="mb-4 text-center text-2xl font-bold text-gray-800 dark:text-white">
        Driver Details
      </h2>

      <div className="flex gap-6">
        {/* Left */}
        <div className="w-1/2">
          <KeyValuePair name="Name" value={details?.name} />
          <KeyValuePair
            name="Is Our Emp"
            value={toYN(details?.isOurEmployee)}
          />
          <KeyValuePair
            name="L Issue Date"
            value={fmt(details?.licenseIssueDate)}
          />
          <KeyValuePair name="LicenseNo" value={details?.licenseNo} />
          <KeyValuePair name="BloodGroup" value={details?.bloodGroup} />
        </div>

        <div className="border-l-2 border-blue-500" />

        {/* Right */}
        <div className="w-1/2">
          <KeyValuePair name="Phone" value={details?.phone} />
          <KeyValuePair name="Employee" value={isEmp ? employeeName : "—"} />
          <KeyValuePair
            name="L Exp Date"
            value={fmt(details?.licenseExpiryDate)}
          />
          <KeyValuePair name="Address" value={details?.address} />
          <KeyValuePair name="Remarks" value={details?.remarks} />
        </div>
      </div>

      <div className="mt-4 text-center">
        <span>Status :</span> <StatusBadge status={details?.status} />
      </div>
    </div>
  );
};

export default DriverDetails;
