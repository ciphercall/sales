// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";
import { Link } from "react-router-dom";
import dayjs from "dayjs";

// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";

// Services
import CompanyService from "@/services/CompanyService";
import defaultVector from "../../assets/images/avatar/no-image.svg";

//Company specific components
import UpdateCompanyModal from "@/components/encaps/companies/UpdateCompanyModal";
import DeleteCompanyDialog from "@/components/encaps/companies/DeleteCompanyDialog";
import CompanyDetails from "@/components/encaps/companies/CompanyDetails";
import UpdateCompanyStatus from "@/components/encaps/companies/UpdateCompanyStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const CompanyImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="h-8 w-8 flex-none rounded bg-slate-600 ltr:mr-3 rtl:ml-3"
        alt="Company"
        onError={handleImageError}
      />
    </div>
  );
};

const CompanyIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Image",
      selector: (row) => <CompanyImage imageUrl={row?.company?.image} />,
    },
    {
      name: "Name Eng",
      selector: (row) => row?.nameEn,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Name Bang",
      selector: (row) => row?.nameBn,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Slogan Eng",
      selector: (row) => row?.sloganEn,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Slogan Bang",
      selector: (row) => row?.sloganBn,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Mobile",
      selector: (row) => row?.mobile,
      sortable: true,
      wrap: true,
    },
    {
      name: "Phone",
      selector: (row) => row?.phone,
      sortable: true,
      wrap: true,
    },
    {
      name: "Email",
      selector: (row) => row?.email,
      sortable: true,
      wrap: true,
    },
    {
      name: "Website",
      selector: (row) => row?.website,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "TIN",
      selector: (row) => row?.tin,
      sortable: true,
      wrap: true,
    },
    {
      name: "BIN",
      selector: (row) => row?.bin,
      sortable: true,
      wrap: true,
    },
    {
      name: "Address Eng",
      selector: (row) => row?.addressEn,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Address Bang",
      selector: (row) => row?.addressBn,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Others",
      selector: (row) => row?.comEx,
      sortable: true,
      wrap: true,
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  company details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new CompanyService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.company.approved]}
            status={row?.status?.status}
          >
            <UpdateCompanyStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new CompanyService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.company.read]}>
              <EffectModal
                title="Company Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <CompanyDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.company.update]}>
              <UpdateCompanyModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.company.delete]}>
              <DeleteCompanyDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Company list
  const [companies, setCompanies] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new CompanyService().getAll();
      setCompanies(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
  }, []);

  // Expensive calculation, runs only when company state changes
  const data = useMemo(
    () =>
      companies?.map((com) => ({
        ...com,
        company: {
          image: com?.image,
        },
        action: com?.id,
        status: { id: com?.id, status: com?.status },
      })),
    [companies],
  );

  // Form state
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [sloganEn, setSloganEn] = useState("");
  const [sloganBn, setSloganBn] = useState("");
  const [mobile, setMobile] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [image, setImage] = useState(null);
  const [tin, setTin] = useState("");
  const [bin, setBin] = useState("");
  const [addressEn, setAddressEn] = useState("");
  const [addressBn, setAddressBn] = useState("");
  const [comEx, setComEx] = useState("");
  const [status, setStatus] = useState("");

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("nameEn", nameEn);
      payload.append("nameBn", nameBn);
      payload.append("sloganEn", sloganEn);
      payload.append("sloganBn", sloganBn);
      payload.append("mobile", mobile);
      payload.append("phone", phone);
      payload.append("email", email);
      payload.append("website", website);
      payload.append("tin", tin);
      payload.append("bin", bin);
      payload.append("addressEn", addressEn);
      payload.append("addressBn", addressBn);
      payload.append("comEx", comEx);
      payload.append("status", status);
      payload.append("image", image);

      const data = await new CompanyService().create(payload);

      const msg = "Company added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setNameEn("");
      setNameBn("");
      setSloganEn("");
      setSloganBn("");
      setMobile("");
      setPhone("");
      setEmail("");
      setWebsite("");
      setTin("");
      setBin("");
      setAddressEn("");
      setAddressBn("");
      setComEx("");
      setImage("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  return (
    <div>
      <h4>Company</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.company.create]}>
          <Modal
            title="Add Company"
            label="Add"
            className="max-w-5xl"
            themeClass="bg-primary-500"
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className="text-base text-slate-600 dark:text-slate-300"
              onSubmit={handleCreate}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="">
                  <Textinput
                    label="Name English"
                    placeholder="Enter Name English here"
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Slogan English"
                    placeholder="Enter Slogan in English"
                    type="text"
                    value={sloganEn}
                    onChange={(e) => setSloganEn(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Mobile"
                    placeholder="Enter Mobile No"
                    type="text"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Email"
                    placeholder="Enter Email ID here"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Textinput
                    label="TIN"
                    placeholder="Enter TIN No"
                    type="text"
                    value={tin}
                    onChange={(e) => setTin(e.target.value)}
                    required
                  />
                  <Textarea
                    label="Address in English"
                    placeholder="Enter Address in English"
                    type="text"
                    value={addressEn}
                    onChange={(e) => setAddressEn(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Company Ex"
                    placeholder="Enter Company Others"
                    type="text"
                    value={comEx}
                    onChange={(e) => setComEx(e.target.value)}
                  />
                </div>
                <div className="">
                  <Textinput
                    label="Name Bangla"
                    placeholder="Enter Name Bangla here"
                    type="text"
                    value={nameBn}
                    onChange={(e) => setNameBn(e.target.value)}
                  />
                  <Textinput
                    label="Slogan Bangla"
                    placeholder="Enter Slogan in Bangla"
                    type="text"
                    value={sloganBn}
                    onChange={(e) => setSloganBn(e.target.value)}
                  />
                  <Textinput
                    label="Phone"
                    placeholder="Enter Phone No"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Website URL"
                    placeholder="http://example.com"
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    required
                  />
                  <Textinput
                    label="BIN"
                    placeholder="Enter BIN No"
                    type="text"
                    value={bin}
                    onChange={(e) => setBin(e.target.value)}
                    required
                  />
                  <Textarea
                    label="Address in Bangla"
                    placeholder="Enter Address in Bangla"
                    type="text"
                    value={addressBn}
                    onChange={(e) => setAddressBn(e.target.value)}
                  />
                  <Fileinput
                    preview
                    selectedFile={image}
                    label={image?.name || "Image"}
                    className="my-4"
                    onChange={(e) => setImage(e?.target?.files[0])}
                  />
                </div>
              </div>
              {success ? (
                <Alert label={success} className="alert-success my-2" />
              ) : null}
              {error ? (
                <Alert label={error} className="alert-danger my-2" />
              ) : null}

              <div className="flex justify-end">
                <Button
                  className="btn-primary my-2"
                  type="submit"
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </form>
          </Modal>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={companies} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Company"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};

export default CompanyIndex;
