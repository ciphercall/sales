import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import Fileinput from "@/components/ui/Fileinput";
import UserService from "@/services/UserService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import RoleService from "@/services/RoleService";
import EmployeeService from "@/services/EmployeeService";
import CategoryService from "@/services/CategoryService";
import EmpSalesGroupService from "@/services/EmpSalesGroupService";
import Select2 from "react-select";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateUser = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [user, setUser] = useState(null);

  // Form states
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [image, setImage] = useState(null);
  const [ipAddress, setIpAddress] = useState("");
  const [signature, setSignature] = useState(null);
  const [groupId, setGroupId] = useState("");
  const [groupRole, setGroupRole] = useState("");
  const [note, setNote] = useState("");

  // Options states
  const [roles, setRoles] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedSectors, setSelectedSectors] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);

  const [salesGroups, setSalesGroups] = useState([]);
  const [salesGroup, setSalesGroup] = useState(null);

  // UX states
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  async function getSupplements() {
    try {
      const sectorsList = await new SectorService().options();
      const rolesList = await new RoleService().options();
      const empData = await new EmployeeService().getSalesEmpList();
      const categoryList = await new CategoryService().options();
      const saleGroupData = await new EmpSalesGroupService().getAll();

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const groups = saleGroupData?.map((esg) => ({
        label: esg?.groupName,
        value: esg?.id,
      }));
      setRoles(rolesList);
      setSectors(sectorsList);
      setEmployees(emps);
      setCategories(categoryList);
      setSalesGroups(groups);
    } catch (err) {
      console.log(err);
    }
  }

  async function getOne(id) {
    try {
      const user = await new UserService().getOne(id);
      console.log({ user });
      setUser(user);
    } catch (err) {
      throw err;
    }
  }

  async function init() {
    try {
      if (user && employees.length > 0) {
        setName(user?.name);
        setUsername(user?.username);
        setEmail(user?.email);
        setIsAdmin(!!Number(user?.isAdmin));
        setIsSuperAdmin(!!Number(user?.isSuperAdmin));
        setIsBanned(!!Number(user?.isBanned));
        setIpAddress(user?.ipAddress);
        // setGroupId(user.empSalesGroup?.id || '');
        setGroupRole(user?.groupRole);
        setNote(user?.note);

        // Automatically select the employee
        const matchedEmployee = employees.find(
          (emp) => emp.value === user?.employeeId,
        );
        setSelectedEmployee(matchedEmployee || null);

        const matchedGroup = salesGroups.find(
          (grp) => grp.value === user?.empSalesGroup?.id,
        );
        setSalesGroup(matchedGroup || null);

        setSelectedRoles(() => {
          const tempRoles = user?.roles?.map((role) => ({
            label: role?.roleName,
            value: parseInt(role?.roleId),
          }));
          return tempRoles;
        });

        setSelectedSectors(() => {
          const tempSecs = user?.sectors?.map((sec) => ({
            label: sectorLabel(sec),
            value: parseInt(sec?.sectorId),
          }));
          return tempSecs;
        });

        setSelectedCategories(() => {
          const tempCates = user?.categories?.map((cate) => ({
            label: cate?.name,
            value: parseInt(cate?.productCategoryId),
          }));
          return tempCates;
        });
      }
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
    getOne(id);
  }, []);

  useEffect(() => {
    init();
  }, [user, employees]); // Update when user and employees data are loaded

  async function handleUpdate(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    setLoading(true);
    try {
      const payload = {
        name,
        username,
        email,
        password,
        isAdmin: isAdmin ? "1" : "0",
        isSuperAdmin: isSuperAdmin ? "1" : "0",
        isBanned: isBanned ? "1" : "0",
        employeeId: selectedEmployee?.value || null,
        roleIds: selectedRoles?.map((role) => role?.value),
        sectorIds: selectedSectors?.map((sec) => sec?.value),
        productCategoryIds: selectedCategories?.map((cate) => cate?.value),
        image,
        ipAddress,
        signature,
        groupId: salesGroup?.value,
        groupRole,
        note,
        _method: "PUT",
      };

      await new UserService().update(id, payload);
      const msg = "User updated successfully!";
      setSuccess(msg);

      toast.success(msg);
      navigate("/users");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      toast.error("Something went wrong!");
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="my-4 flex justify-end">
        <Link to="/users">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4>Update User</h4>

      <form onSubmit={handleUpdate}>
        <div className="my-2 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <Textinput
            label="Name"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Textinput
            label="Username"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />

          <Textinput
            label="Email"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Textinput
            label="IP Address"
            placeholder="IP Address"
            type="text"
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
          />
          <div>
            <Textinput
              label="Password"
              placeholder="Password"
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Checkbox
              value={showPass}
              onChange={() => setShowPass(!showPass)}
              label="Show password"
            />
          </div>

          <Checkbox
            value={isAdmin}
            label="Admin"
            onChange={() => setIsAdmin(!isAdmin)}
          />

          <Checkbox
            value={isSuperAdmin}
            label="Super Admin"
            onChange={() => setIsSuperAdmin(!isSuperAdmin)}
          />

          <Checkbox
            value={isBanned}
            label="Banned"
            onChange={() => setIsBanned(!isBanned)}
          />
        </div>

        <div className="my-2 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div>
            <label className="form-label" htmlFor="roles">
              Roles
            </label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              isClearable={false}
              defaultValue={[]}
              isMulti
              options={roles}
              value={selectedRoles}
              onChange={setSelectedRoles}
              id="roles"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="sectors">
              Sectors
            </label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              isClearable={false}
              defaultValue={[]}
              isMulti
              options={sectors}
              value={selectedSectors}
              onChange={setSelectedSectors}
              id="sectors"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="categories">
              Product Categories
            </label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              isClearable={false}
              defaultValue={[]}
              isMulti
              options={categories}
              value={selectedCategories}
              onChange={setSelectedCategories}
              id="categories"
            />
          </div>
        </div>
        <br />
        <div className="my-2 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="">
            <label className="form-label">
              <span className="text-white-500 text-base">Sales Group</span>
            </label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              placeholder="Sales Group"
              options={salesGroups}
              value={salesGroup}
              onChange={(selected) => {
                setSalesGroup(selected);
                setGroupId(selected?.value);
              }}
              isDisabled={supLoading}
              required
            />
          </div>
          <Select
            label="Group Role"
            placeholder="Group Role"
            options={[
              {
                label: "Zonal Head",
                value: "Zonal Head",
              },
              { label: "Area manager", value: "Area manager" },
              { label: "Area Sales Person", value: "Area Sales Person" },
            ]}
            value={groupRole}
            onChange={(e) => setGroupRole(e.target.value)}
          />
        </div>
        <div className="my-2 grid grid-cols-2 gap-4">
          <div>
            <label className="form-label" htmlFor="employees">
              Employees
            </label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              isClearable={false}
              defaultValue={[]}
              options={employees}
              value={selectedEmployee}
              onChange={setSelectedEmployee}
              id="employees"
            />
          </div>
          <Textarea
            label="Note"
            placeholder="Note Details here"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Fileinput
            label={image?.name || "Image"}
            selectedFile={image}
            preview
            className="my-4"
            onChange={(e) => setImage(e?.target?.files[0])}
          />
          {!image ? (
            <div className="flex justify-center">
              <img
                className="mx-4 mb-4 h-[150px] w-[150px] object-cover"
                src={user?.image}
              />
            </div>
          ) : null}
          <Fileinput
            label={signature?.name || "Signature"}
            selectedFile={signature}
            preview
            className="my-4"
            onChange={(e) => setSignature(e?.target?.files[0])}
          />
          {!signature ? (
            <div className="flex justify-center">
              <img
                className="mx-4 mb-4 h-[150px] w-[150px] object-cover"
                src={user?.signature}
              />
            </div>
          ) : null}
        </div>
        <div className="my-2 flex justify-end">
          <Button
            className="btn-primary my-2"
            type="submit"
            isLoading={loading}
          >
            Update
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UpdateUser;
