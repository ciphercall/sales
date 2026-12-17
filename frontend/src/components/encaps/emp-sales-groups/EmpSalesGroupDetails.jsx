import React, { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const EmpSalesGroupDetails = ({ details }) => {
  const [leaders, setLeaders] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [employeeList, setEmployeeList] = useState([]);

  useEffect(() => {
    async function fetchEmployees() {
      const empList = await new EmployeeService().getSalesEmpList();
      setLeaders(empList);
      setSupervisors(empList);
      setEmployeeList(empList);
    }
    fetchEmployees();
  }, []);

  if (!details) {
    return <div>Loading...</div>;
  }

  const leaderName =
    leaders.find((e) => e.employeeId === details.groupLeader)?.employeeName ||
    details.groupLeader;
  const supervisorName =
    supervisors.find((e) => e.employeeId === details.groupSup)?.employeeName ||
    details.groupSup;

  // Convert empIds to employee names
  const employeeNames = (details?.employeeIds || []).map((id) => {
    const emp = employeeList.find((e) => e.employeeId === id);
    return emp?.employeeName || id; // fallback to id if name not found
  });

  return (
    <div className="text-left">
      <KeyValuePair value={details?.groupName} name="Group Name" />
      <KeyValuePair value={details?.groupLocation} name="Group Location" />
      <KeyValuePair value={leaderName} name="Group Leader" />
      <KeyValuePair value={supervisorName} name="Group Supervisor" />
      {/* <KeyValuePair value={details?.employees} name='Manage Employees' /> */}
      {/* Manage Employees section */}
      <div className="grid grid-cols-2 px-4 py-2">
        <div className="font-bold">Manage Employees</div>
        <div className="">
          {employeeNames.length > 0 ? (
            <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto rounded border border-gray-200 bg-gray-50 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {employeeNames.map((name, idx) => (
                <div
                  key={idx}
                  className="break-words rounded-md bg-indigo-100 px-3 py-2 text-sm font-medium text-indigo-800 shadow-sm"
                >
                  {name}
                </div>
              ))}
            </div>
          ) : (
            <span className="italic text-gray-500">No employees assigned.</span>
          )}
        </div>
      </div>

      <KeyValuePair value={details?.note} name="Note" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default EmpSalesGroupDetails;
