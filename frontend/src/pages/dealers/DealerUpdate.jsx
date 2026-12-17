import { useEffect, useState } from "react";
import Select from "../../components/ui/Select";
import Textinput from "../../components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "../../components/ui/Textarea";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import DealerService from "@/services/DealerService";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import ZoneService from "@/services/ZoneService";
import LocationService from "@/services/LocationService";
import EmployeeService from "@/services/EmployeeService";
import Select2 from "react-select";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { getErrorMessage } from "@/lib/errorEnvelope";

const DealerUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [details, setDetails] = useState(null);

  // Supplementary form states
  const [zones, setZones] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [upazilas, setUpazilas] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  // Form state
  const [tradeName, setTradeName] = useState("");
  const [tradeNameBn, setTradeNameBn] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [address, setAddress] = useState("");
  const [addressBn, setAddressBn] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [phone, setPhone] = useState("");
  const [alterPhone, setAlterPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tradeLicenseNo, setTradeLicenseNo] = useState("");
  const [dealerType, setDealerType] = useState("");
  const [isDueable, setIsDueAble] = useState(false);
  const [dueLimit, setDueLimit] = useState("");
  const [referenceBy, setReferenceBy] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [chicksOpeningBalance, setChicksOpeningBalance] = useState("");
  const [guarantor, setGuarantor] = useState(false);
  const [guarantorPerson, setGuarantorPerson] = useState("");
  // const [guarantorByCheck, setGuarantorByCheck] = useState([]);
  const [dealerGroup, setDealerGroup] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [bankName, setBankName] = useState("");
  const [checkNumber, setCheckNumber] = useState("");

  useEffect(() => {
    if (details) {
      setTradeName(details.tradeName || "");
      setTradeNameBn(details.tradeNameBn || "");
      setContactPerson(details.contactPerson || "");
      setEmail(details.email || "");
      setPhone(details.phone || "");
      setAlterPhone(details.alterPhone || "");
      setAddress(details.address || "");
      setAddressBn(details.addressBn || "");
      setShippingAddress(details.shippingAddress || "");
      setZoneId(details.zone?.id || "");
      setDivisionId(details.division?.id);
      setDistrictId(details.district?.id);
      setUpazilaId(details.upazila?.id);
      setTradeLicenseNo(details.tradeLicenseNo || "");
      setDealerType(details.dealerType || "");
      setIsDueAble(details.isDueable);
      setDueLimit(details.dueLimit || "");
      setReferenceBy(details.referenceBy || "");
      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(details?.salesPerson),
        );
        setEmployee(matchedEmployee || null);
      }
      setOpeningBalance(details.openingBalance || "");
      setChicksOpeningBalance(details.chicksOpeningBalance || "");
      setGuarantor(details.guarantor?.toLowerCase() === "yes");
      setGuarantorPerson(details.guarantorPerson || "");
      setCheckNumber(details?.guarantorByCheck?.checkNumber || "");
      setBankName(details?.guarantorByCheck?.bankName || "");

      setDealerGroup(details.dealerGroup || "");
      setStatus(details.status || "");
    }
  }, [details, employees]);

  // UX state
  const [success, setSuccess] = useState("");
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState("");
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("tradeName", tradeName);
      payload.append("tradeNameBn", tradeNameBn);
      payload.append("contactPerson", contactPerson);
      payload.append("address", address);
      payload.append("addressBn", addressBn);
      payload.append("shippingAddress", shippingAddress);
      payload.append("zoneId", zoneId);
      payload.append("divisionId", divisionId);
      payload.append("districtId", districtId);
      payload.append("upazilaId", upazilaId);
      payload.append("phone", phone);
      payload.append("alterPhone", alterPhone);
      payload.append("email", email);
      payload.append("tradeLicenseNo", tradeLicenseNo);
      payload.append("dealerType", dealerType);
      payload.append("isDueable", isDueable ? "Yes" : "No");
      payload.append("dueLimit", dueLimit);
      payload.append("referenceBy", referenceBy);
      payload.append("salesPerson", employee?.value);
      payload.append("openingBalance", openingBalance);
      payload.append("chicksOpeningBalance", chicksOpeningBalance);
      payload.append("guarantor", guarantor ? "Yes" : "No");
      payload.append("guarantorPerson", guarantorPerson || null);

      if (bankName && checkNumber) {
        payload.append("guarantorByCheck[bankName]", bankName);
        payload.append("guarantorByCheck[checkNumber]", checkNumber);
      }
      payload.append("dealerGroup", dealerGroup);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new DealerService();
      const data = await svc.update(details?.id, payload);
      const msg = "Dealer updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/dealers");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new DealerService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const zonData = await new ZoneService().getAll();
      const divData = await new LocationService().getAllDivisions();
      const empData = await new EmployeeService().getSalesEmpList();

      const zons = zonData?.map((zon) => ({
        label: `${zon?.zoneName}  (${zon?.zonalInCharge})`,
        value: zon?.id,
      }));

      const divs = divData?.map((div) => ({
        label: div?.name,
        value: div?.id,
      }));

      // const filteredEmp = empData?.filter(
      //   (emp) => emp?.departmentName === "Sales & Marketing",
      // );

      // const emps = filteredEmp?.map((emp) => ({
      //   label: `${emp?.employeeName}`,
      //   value: emp?.employeeId,
      // }));

      const filteredEmp = (empData || []).filter((emp) => {
        const sectorName = String(emp?.sectorName || "")
          .trim()
          .toLowerCase();

        const departmentName = String(emp?.departmentName || "")
          .trim()
          .toLowerCase();

        return (
          (sectorName === "head office" &&
            departmentName === "sales & marketing") ||
          sectorName === "fertilizer plant 1"
        );
      });

      const emps = filteredEmp.map((emp) => ({
        label: `${emp?.employeeName} (${emp?.sectorName} - ${emp?.departmentName})`,
        value: emp?.employeeId,
      }));

      setZones(zons);
      setDivisions(divs);
      setEmployees(emps);
    } catch (err) {
      console.log(err);
    }
  }

  async function getDistricts(divisionId) {
    try {
      setDistricts([]);
      const disData = await new LocationService().getAllDistricts(divisionId);
      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));
      setDistricts(dis);
    } catch (err) {
      console.log(err);
    }
  }
  async function getUpazillas(districtId) {
    try {
      setUpazilas([]);
      const upzData = await new LocationService().getAllUpazilas(districtId);
      const upzs = upzData?.map((upz) => ({
        label: upz?.name,
        value: upz?.id,
      }));
      setUpazilas(upzs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
    getSupplements();
    getDistricts(details?.division?.id);
    getUpazillas(details?.district?.id);
  }, []);

  useEffect(() => {
    getDistricts(divisionId);
  }, [divisionId]);

  useEffect(() => {
    getUpazillas(districtId);
  }, [districtId]);

  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  if (readLoading) return <Loading />;

  return (
    <>
      <div className="content-box">
        <form
          className="text-base text-slate-600 dark:text-slate-300"
          onSubmit={handleUpdate}
        >
          <div className="my-2 flex justify-end gap-4">
            <Link to="/dealers">
              <Button
                text="Back"
                icon="heroicons:arrow-left"
                className="btn-sm bg-primary-500"
              />
            </Link>
          </div>
          <h4 className="">Update Dealer</h4>
          <div className="flex min-h-screen flex-col">
            <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
              <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
                <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                  <div className="grid grid-cols-3 gap-2">
                    <Textinput
                      label="Trade Name En"
                      placeholder="e.x. demo Enterprise"
                      type="text"
                      value={tradeName}
                      onChange={(e) => setTradeName(e.target.value)}
                      required
                    />
                    <Textinput
                      label="Trade Name Bn"
                      placeholder="e.x. ডেমো এন্টারপ্রাইজ"
                      type="text"
                      value={tradeNameBn}
                      onChange={(e) => setTradeNameBn(e.target.value)}
                    />
                    <Textinput
                      label="Contact Person"
                      placeholder="e.x. md..."
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <Textinput
                      label="Email"
                      placeholder="e.x. demo@gmail.com"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={
                        valMsgs?.email?.length > 0
                          ? { message: valMsgs?.email[0] }
                          : null
                      }
                    />
                    {/* <Textinput
                      label="Phone"
                      placeholder="e.x. 017..."
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      error={
                        valMsgs?.phone?.length > 0
                          ? { message: valMsgs?.phone[0] }
                          : null
                      }
                    /> */}
                    <Textinput
                      label="Phone"
                      placeholder="e.x. 01700000000"
                      type="text"
                      value={phone}
                      onChange={(e) => {
                        const input = e.target.value;

                        // only number (not alphabet or special char)
                        const numericValue = input.replace(/\D/g, "");

                        // first input 0
                        if (numericValue.length === 1 && numericValue !== "0") {
                          return;
                        }

                        // second input 1
                        if (
                          numericValue.length === 2 &&
                          numericValue !== "01"
                        ) {
                          return;
                        }

                        // 11
                        const limitedValue = numericValue.slice(0, 11);

                        setPhone(limitedValue);

                        // validation
                        let errorMsg = "";
                        if (limitedValue && !limitedValue.startsWith("01")) {
                          errorMsg = "নম্বর অবশ্যই 01 দিয়ে শুরু হতে হবে।";
                        } else if (limitedValue.length > 11) {
                          errorMsg = "নম্বর ১১ অঙ্কের বেশি হতে পারবে না।";
                        } else if (
                          limitedValue.length < 11 &&
                          limitedValue.length > 0
                        ) {
                          errorMsg = "ফোন নম্বর সম্পূর্ণ নয়।";
                        }

                        setValMsgs((prev) => ({
                          ...prev,
                          phone: errorMsg ? [errorMsg] : [],
                        }));
                      }}
                      required
                      error={
                        valMsgs?.phone?.length > 0
                          ? { message: valMsgs?.phone[0] }
                          : null
                      }
                    />
                    <Textinput
                      label="Alter Phone"
                      placeholder="e.x. 01700000000"
                      type="text"
                      value={alterPhone}
                      onChange={(e) => {
                        const input = e.target.value;

                        // only number (not alphabet or special char)
                        const numericValue = input.replace(/\D/g, "");

                        // first input 0
                        if (numericValue.length === 1 && numericValue !== "0") {
                          return;
                        }

                        // second input 1
                        if (
                          numericValue.length === 2 &&
                          numericValue !== "01"
                        ) {
                          return;
                        }

                        // 11
                        const limitedValue = numericValue.slice(0, 11);

                        setAlterPhone(limitedValue);

                        // validation
                        let errorMsg = "";
                        if (limitedValue && !limitedValue.startsWith("01")) {
                          errorMsg = "নম্বর অবশ্যই 01 দিয়ে শুরু হতে হবে।";
                        } else if (limitedValue.length > 11) {
                          errorMsg = "নম্বর ১১ অঙ্কের বেশি হতে পারবে না।";
                        } else if (
                          limitedValue.length < 11 &&
                          limitedValue.length > 0
                        ) {
                          errorMsg = "ফোন নম্বর সম্পূর্ণ নয়।";
                        }

                        setValMsgs((prev) => ({
                          ...prev,
                          alterPhone: errorMsg ? [errorMsg] : [],
                        }));
                      }}
                      error={
                        valMsgs?.alterPhone?.length > 0
                          ? { message: valMsgs?.alterPhone[0] }
                          : null
                      }
                    />
                    <Textinput
                      label="tradeLicenseNo"
                      placeholder="e.x. 0123..."
                      type="text"
                      value={tradeLicenseNo}
                      onChange={(e) => setTradeLicenseNo(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Select
                      label="Dealer Type"
                      placeholder="select dealer type"
                      options={[
                        {
                          label: "Regular",
                          value: "Regular",
                        },
                        { label: "Irregular", value: "Irregular" },
                        {
                          label: "Others",
                          value: "Others",
                        },
                      ]}
                      value={dealerType}
                      onChange={(e) => setDealerType(e.target.value)}
                    />
                    <Select
                      label="Dealer Group"
                      placeholder="select dealer group"
                      options={[
                        {
                          label: "Chicks",
                          value: "Chicks",
                        },
                        { label: "Feed", value: "Feed" },
                        { label: "Egg", value: "Egg" },
                        {
                          label: "Egg Hatching",
                          value: "Egg Hatching",
                        },
                        {
                          label: "Live Bird",
                          value: "Live Bird",
                        },
                        {
                          label: "Cull Bird",
                          value: "Cull Bird",
                        },
                        {
                          label: "Fertilizer",
                          value: "Fertilizer",
                        },
                        {
                          label: "Feed And Chicks",
                          value: "Feed And Chicks",
                        },
                        {
                          label: "Wastage",
                          value: "Wastage",
                        },
                        {
                          label: "Others",
                          value: "Others",
                        },
                      ]}
                      value={dealerGroup}
                      onChange={(e) => setDealerGroup(e.target.value)}
                      required
                    />
                    <Textinput
                      label="Reference By"
                      placeholder="reference"
                      type="text"
                      value={referenceBy}
                      onChange={(e) => setReferenceBy(e.target.value)}
                    />
                    <div className="">
                      <label className="form-label">Sales Person</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        options={employees}
                        value={employee}
                        onChange={setEmployee}
                        required
                      />
                    </div>
                    <Textinput
                      label="O Balance(Egg & Feed)"
                      placeholder="Enter Opening Balance"
                      type="text"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      // disabled
                    />
                    <Textinput
                      label="O Balance(Chicks)"
                      placeholder="Enter Opening Balance"
                      type="text"
                      value={chicksOpeningBalance}
                      onChange={(e) => setChicksOpeningBalance(e.target.value)}
                    />
                    <Textinput
                      label="Due Limit"
                      placeholder="dueLimit"
                      type="text"
                      value={dueLimit}
                      onChange={(e) => setDueLimit(e.target.value)}
                    />
                    <Checkbox
                      label="Is Due Able"
                      type="checkbox"
                      value={isDueable}
                      onChange={() => setIsDueAble(!isDueable)}
                      activeClass="outline-1 outline-primary-500 bg-primary-500"
                    />
                    <Checkbox
                      label="Guarantor"
                      type="checkbox"
                      value={guarantor}
                      onChange={() => setGuarantor(!guarantor)}
                      activeClass="outline-1 outline-primary-500 bg-primary-500"
                    />
                    {guarantor ? (
                      <>
                        <div>
                          <Textinput
                            label="GuarantorPerson"
                            placeholder="guarantor person"
                            type="text"
                            value={guarantorPerson}
                            onChange={(e) => setGuarantorPerson(e.target.value)}
                            disabled={!guarantor}
                            required={guarantor}
                          />
                          <p className="text-sm font-bold text-red-500">
                            {!guarantor
                              ? "Enable guarantor to activate gp"
                              : null}
                          </p>
                        </div>
                        <div>
                          <Textinput
                            label="Bank Name"
                            placeholder="Bank Name"
                            name="bankName"
                            register={() => {}}
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            disabled={!guarantor}
                            required={guarantor}
                          />
                        </div>
                        <div>
                          <Textinput
                            label="Check Number"
                            placeholder="ABC-012546"
                            type="text"
                            name="checkNumber"
                            register={() => {}}
                            value={checkNumber}
                            onChange={(e) => setCheckNumber(e.target.value)}
                            disabled={!guarantor}
                            required={guarantor}
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2"></div>
                </div>
                <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      label="Zone"
                      placeholder="Select Zone"
                      options={zones}
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      required
                    />
                    <Select
                      label="Division"
                      placeholder="Select division"
                      options={divisions}
                      value={divisionId}
                      onChange={(e) => setDivisionId(e.target.value)}
                      required
                    />
                    <Select
                      label="District"
                      placeholder="Select district"
                      options={districts}
                      value={districtId}
                      onChange={(e) => setDistrictId(e.target.value)}
                      disabled={districts.length === 0}
                      required
                    />
                    <Select
                      label="Upazila"
                      placeholder="Select Upazila"
                      options={upazilas}
                      value={upazilaId}
                      onChange={(e) => setUpazilaId(e.target.value)}
                      disabled={upazilas.length === 0}
                    />
                    <Textarea
                      label="Address"
                      placeholder="e.x. address..."
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                    />
                    <Textarea
                      label="Address Bn"
                      placeholder="e.x. ঠিকানা..."
                      value={addressBn}
                      onChange={(e) => setAddressBn(e.target.value)}
                    />
                    {/* <Textarea
                      label="Shipping Address"
                      placeholder="shipping address"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                    /> */}
                    <div>
                      <label className="">Shipping Address</label>
                      {!shippingAddress && (
                        <p
                          style={{
                            color: "red",
                            fontSize: "9px",
                            marginTop: "2px",
                            marginBottom: "4px",
                          }}
                        >
                          *অনুগ্রহ করে ডেলিভারি ঠিকানা বাংলায় দিন।
                        </p>
                      )}

                      <Textarea
                        placeholder="ডেলিভারি ঠিকানা"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="my-2 flex justify-end">
              <Button
                text={"update"}
                isLoading={uLoading}
                disabled={uLoading}
                className="btn-primary my-2"
                type="submit"
              />
            </div>
          </div>
        </form>
      </div>
    </>
  );
};

export default DealerUpdate;
