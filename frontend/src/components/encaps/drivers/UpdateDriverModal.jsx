import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import dayjs from "dayjs";
import Select2 from "react-select";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import DriverService from "@/services/DriverService";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

function toBool(v) {
  if (v === true || v === 1 || v === "1") return true;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "yes" || s === "true";
  }
  return false; // "0", 0, false, null, undefined => false
}

function toYN(v) {
  return toBool(v) ? "Yes" : "No";
}

const UpdateDriverModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // driver list
  const [drivers, setDrivers] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isOurEmployee, setIsOurEmployee] = useState(false);
  const [employeeId, setEmployeeId] = useState(null);
  const [licenseNo, setLicenseNo] = useState("");
  const [licenseIssueDate, setLicenseIssueDate] = useState("");
  const [licenseExpiryDate, setLicenseExpiryDate] = useState("");
  const [address, setAddress] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [remarks, setRemarks] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setName(details.name || "");
      setPhone(details.phone || "");
      setIsOurEmployee(toBool(details.isOurEmployee));
      const empId = details.employeeId ?? null;
      setEmployeeId(
        empId !== null && empId !== undefined ? Number(empId) : null,
      );
      setLicenseNo(details.licenseNo || "");
      setLicenseIssueDate(details.licenseIssueDate || "");
      setLicenseExpiryDate(details.licenseExpiryDate || "");
      setAddress(details.address || "");
      setBloodGroup(details.bloodGroup || "");
      setRemarks(details.remarks || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [supLoading, setSupLoading] = useState(false);

  // useEffect(() => {
  //   async function fetchEmployees() {
  //     try {
  //       const data = await new EmployeeService().getSalesEmpList();
  //       setEmployees(
  //         data.map((emp) => ({
  //           value: Number(emp.id), // 🔑 number
  //           label: `${emp.employeeName}`,
  //         })),
  //       );
  //     } catch (err) {
  //       console.log(err);
  //     }
  //   }
  //   fetchEmployees();
  // }, []);

  useEffect(() => {
    async function fetchEmployees() {
      try {
        const employees = await new EmployeeService().getSalesEmpList();
        console.log("Employees fetched:", employees);
        // ✅ only "Production Farm" employee
        const prodFarmEmployees = (employees || []).filter(
          (emp) =>
            String(emp?.departmentName || "")
              .trim()
              .toLowerCase() === "production farm",
        );
        setEmployees(
          prodFarmEmployees.map((emp) => ({
            label: `${emp?.employeeName}`,
            //value: emp.id,
            value: Number(emp.id), // 🔑 number
          })),
        );
      } catch (err) {
        console.log(err);
      }
    }
    fetchEmployees();
  }, []);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("name", name);
      payload.append("phone", phone);
      payload.append("isOurEmployee", isOurEmployee ? "Yes" : "No");
      payload.append(
        "employeeId",
        isOurEmployee && employeeId ? String(employeeId) : "",
      );
      payload.append("licenseNo", licenseNo);
      payload.append("licenseIssueDate", licenseIssueDate);
      payload.append("licenseExpiryDate", licenseExpiryDate);
      payload.append("address", address);
      payload.append("bloodGroup", bloodGroup);
      payload.append("remarks", remarks);
      payload.append("status", status);

      const svc = new DriverService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Driver updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Driver"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Textinput
            label="Name"
            placeholder="Enter name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Textinput
            label="Phone"
            placeholder="Enter phone number"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          {/* <Checkbox
            label="Is Our Employee"
            type="checkbox"
            checked={isOurEmployee}
            onChange={() => setIsOurEmployee(!isOurEmployee)}
            activeClass="outline-1 outline-primary-500 bg-primary-500"
          /> */}
          <label className="mt-6 inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={isOurEmployee}
              onChange={() => setIsOurEmployee(!isOurEmployee)}
              className="h-4 w-4 accent-primary-500 dark:accent-primary-400"
            />
            <span>Is Our Employee</span>
          </label>

          {/* ✅ Employee Dropdown (only show if checked) */}
          {isOurEmployee && (
            <div>
              <label>Our Employee</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Select Emp"
                options={employees}
                value={
                  employees.find((opt) => opt.value === Number(employeeId)) ||
                  null
                }
                onChange={(sel) =>
                  setEmployeeId(sel ? Number(sel.value) : null)
                }
                isClearable
                isDisabled={supLoading}
                required
              />
            </div>
          )}

          <Textinput
            label="License No"
            placeholder="Enter license number"
            type="text"
            value={licenseNo}
            onChange={(e) => setLicenseNo(e.target.value)}
          />
          <Textinput
            label="License Issue Date"
            type="date"
            value={licenseIssueDate}
            onChange={(e) => setLicenseIssueDate(e.target.value)}
          />
          <Textinput
            label="License Expiry Date"
            type="date"
            value={licenseExpiryDate}
            onChange={(e) => setLicenseExpiryDate(e.target.value)}
          />
          <Textinput
            label="Blood Group"
            placeholder="Enter blood group (e.g. A+)"
            type="text"
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
          />
          <Textarea
            label="Address"
            placeholder="Enter address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <Textarea
            label="Remarks"
            placeholder="Remarks here"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateDriverModal;
