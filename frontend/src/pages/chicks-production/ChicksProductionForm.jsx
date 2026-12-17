import React, { useState, useEffect } from "react";
import dayjs from "dayjs";
import ChicksProductionService from "@/services/ChicksProductionService";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";
// import Select from '@/components/ui/Select';
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Card from "@/components/ui/Card";
import Select2 from "react-select";
import ProductService from "@/services/ProductService";
import FlockService from "@/services/FlockService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import BreedService from "@/services/BreedService";
import Select from "react-select";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const service = new ChicksProductionService();

export default function ChicksProductionForm() {
  const [syncLoading, setSyncLoading] = useState(false);

  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [hatchDate, setHatchDate] = useState("");
  //const [hatchery, setHatchery] = useState('');
  const [hatcheries, setHatcheries] = useState([]);
  const [formRows, setFormRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [getLoading, setGetLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [hatchery, setHatchery] = useState(null);

  const [searchHatchery, setSearchHatchery] = useState(null); // 🔍 for search
  const [formHatchery, setFormHatchery] = useState(null); // 📝 for form
  const [createdSettings, setCreatedSettings] = useState([]);

  const navigate = useNavigate();

  // ✅ settingID DB
  async function refreshCreatedFlags(rows) {
    try {
      const ids = rows.map((r) => r.settingID);
      const checks = await Promise.all(
        ids.map((id) => service.checkSettingId(id)),
      );
      const created = ids.filter((id, idx) => checks[idx] === true);
      setCreatedSettings(created);
    } catch (e) {
      console.error("created flags refresh failed", e);
    }
  }

  useEffect(() => {
    const fetchHatcheries = async () => {
      try {
        const res = await service.getEggSettingFinalApi({
          hatchery: "",
          hatchDate: "",
          settingID: "",
          settingDate: "",
        });
        const data = res?.data || [];
        const uniqueHatcheries = [
          ...new Set(data.map((i) => i.hatchery).filter(Boolean)),
        ];
        // setHatcheries(uniqueHatcheries);
      } catch (err) {
        console.error("❌ Error fetching hatcheries:", err);
      }
    };
    fetchHatcheries();
  }, []);

  const handleSearch = async () => {
    console.log("Selected Hatcheryyyyyyyyyyy:", hatchery);
    console.log("Selected Hatch Date:", hatchDate);

    // if (!hatchDate || !hatchery?.value) {
    //   alert('Please select both hatchery and hatch date');
    //   return;
    // }
    if (!hatchDate || !searchHatchery?.value) {
      alert("Please select both hatchery and hatch date");
      return;
    }

    setLoading(true);
    try {
      const res = await service.getEggSettingFinalApi({
        //hatchery,
        //hatchery: hatchery?.value || '', // send name for search
        hatchery: searchHatchery?.value || "",
        hatchDate,
        settingID: "",
        settingDate: "",
      });

      const data = res?.data || [];

      if (data.length) {
        setFormRows(data);

        // ✅ Map settings from returned data
        const uniqueSettings = data.map((item) => ({
          label: item.settingID,
          value: item.settingID,
          settingDate: item.settingDate, // keep full row so we can use settingDate later
        }));
        setSettings(uniqueSettings);
        await refreshCreatedFlags(data); //settingId db
      } else {
        alert("No data found");
        setFormRows([]);
        setSettings([]);
      }
    } catch (err) {
      alert("❌ Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (formRows.length) refreshCreatedFlags(formRows);
  }, [formRows]);

  // hatchery change in search form
  const handleSearchHatcheryChange = (option) => {
    setSearchHatchery(option);

    // ✅ match with sector list and auto set form sector
    const matchedSector = hatcheries.find(
      (sec) => sec.label === option.label || sec.value === option.value,
    );
    if (matchedSector) {
      setFormHatchery(matchedSector);
    }
  };
  //first time sector select...
  useEffect(() => {
    if (!searchHatchery || !hatcheries?.length) return;

    const matchedSector = hatcheries.find(
      (sec) =>
        sec.label === searchHatchery.label ||
        String(sec.value) === String(searchHatchery.value),
    );

    if (
      matchedSector &&
      (!formHatchery || matchedSector.value !== formHatchery.value)
    ) {
      setFormHatchery(matchedSector);
    }
  }, [hatcheries, searchHatchery]);

  // sync button handler hatchery&hatchDate
  // const handleSync = async () => {
  //   if (!searchHatchery?.value || !hatchDate) {
  //     toast.info("Please select Hatchery & Hatch Date before syncing.");
  //     return;
  //   }
  //   setSyncLoading(true);
  //   try {
  //     const res = await service.settingSync({
  //       hatchery: searchHatchery.value,
  //       hatchDate,
  //       // settingID: setting?.value,
  //       // settingDate,
  //     });

  //     toast.success(
  //       res?.message ||
  //         `Sync done. New: ${res?.new ?? 0}, Updated: ${res?.updated ?? 0}`,
  //     );

  //     await handleSearch();
  //   } catch (e) {
  //     toast.error(e?.message || "Sync failed");
  //   } finally {
  //     setSyncLoading(false);
  //   }
  // };

  //full sync
  const handleSync = async () => {
    setSyncLoading(true);
    try {
      const res = await service.settingSync();
      toast.success(
        res?.message ||
          `Sync done. New: ${res?.new ?? 0}, Updated: ${res?.updated ?? 0}`,
      );

      //await handleSearch();
    } catch (e) {
      toast.error(e?.message || "Sync failed");
    } finally {
      setSyncLoading(false);
    }
  };

  const [valMsgs, setValMsgs] = useState({});
  const [setting, setSetting] = useState("");
  const [settingDate, setSettingDate] = useState("");
  const [flock, setFlock] = useState("");
  const [breed, setBreed] = useState("");
  const [eggSource, setEggSource] = useState("");
  const [color, setColor] = useState("");
  const [totalEggSetting, setTotalEggSetting] = useState(0);
  const [note, setNote] = useState("");
  const [rows, setRows] = useState([]);

  const [totalApproxQty, setTotalApproxQty] = useState(0);
  const [totalFinalQty, setTotalFinalQty] = useState(0);

  const [settings, setSettings] = useState([]);

  const [flocks, setFlocks] = useState([]);

  const [products, setProducts] = useState([]);

  const [breeds, setBreeds] = useState([]);

  useEffect(() => {
    const totalApprox = rows.reduce(
      (sum, row) => sum + Number(row.approxQty || 0),
      0,
    );
    const totalFinal = rows.reduce(
      (sum, row) => sum + Number(row.finalQty || 0),
      0,
    );
    setTotalApproxQty(totalApprox);
    setTotalFinalQty(totalFinal);
  }, [rows]);

  // 👉 keep sector, reset everything else
  const resetFormKeepSector = () => {
    // form reset
    setSetting(null);
    setSettingDate("");
    setFlock(null);
    setBreed(null);
    setEggSource(null);
    setColor(null);

    setTotalEggSetting(0);
    setNote("");

    setRows([]);
    setTotalApproxQty(0);
    setTotalFinalQty(0);

    setValMsgs({});
    // setHatchDate(dayjs().format("YYYY-MM-DD"));
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    // Reset validation messages
    setValMsgs({});
    setLoading(true);

    // Basic validation
    const errors = {};
    if (!hatchDate) errors.hatchDate = "Production date is required";
    //if (!hatchery) errors.hatchery = 'Hatchery is required';
    if (!formHatchery) errors.hatchery = "Hatchery is required";
    if (!setting) errors.setting = "Setting is required";
    if (!settingDate) errors.settingDate = "Setting date is required";
    if (!flock) errors.flock = "Flock is required";
    if (!breed) errors.breed = "Breed is required";
    if (!eggSource) errors.eggSource = "Egg source is required";
    if (!color) errors.color = "Color is required";

    rows.forEach((row, index) => {
      // if (!row.productId) errors[`product-${index}`] = 'Product is required';
      if (!row.product?.value && !row.productId)
        errors[`product-${index}`] = "Product is required";
      if (!row.approxQty)
        errors[`approxQty-${index}`] = "Approx Qty is required";
      // if (!row.finalQty) errors[`finalQty-${index}`] = 'Final Qty is nullable';
      // if (!row.approxQty || Number(row.approxQty) <= 0) {
      //   errors[`approxQty-${index}`] = 'Approx Qty must be greater than 0';
      // }

      // if (!row.finalQty || Number(row.finalQty) <= 0) {
      //   errors[`finalQty-${index}`] = 'Final Qty must be greater than 0';
      // }
    });

    if (Object.keys(errors).length > 0) {
      setValMsgs(errors);
      toast.error("Please fix the validation errors");
      setLoading(false);
      return;
    }

    // ✅ Qty validation
    if (totalApproxQty > totalEggSetting) {
      toast.error("Total Approx Qty cannot be greater than Total Egg Setting");
      setLoading(false);
      return;
    }

    if (totalFinalQty > totalEggSetting) {
      toast.error("Total Final Qty cannot be greater than Total Egg Setting");
      setLoading(false);
      return;
    }

    const payload = {
      hatchDate,
      //hatcheryId: hatchery?.value || hatchery,
      hatcheryId: formHatchery?.value || formHatchery,
      settingId: setting?.value || setting,
      settingDate,
      flockId: flock?.value || flock,
      breedId: breed?.value || breed,
      eggSource: eggSource?.value || eggSource, // ✅ send plain value
      color: color?.value || color, // ✅ send plain value
      totalEggSetting,
      // eggSource,
      // color,
      note,
      details: rows.map((row) => ({
        productId: row.product?.value || row.productId,
        approxQty: row.approxQty,
        finalQty: row.finalQty,
        batchNo: row.batchNo,
        chicksType: row.chicksType?.value || row.chicksType,
        grade: row.grade?.value || row.grade,
        settingId: setting?.value || setting, // optional if needed per row
        breedId: breed?.value || breed, // optional if needed per row
      })),
    };
    console.log("Payload being sent:", payload);
    try {
      const res = await service.create(payload);
      console.log("API Response:", res);
      if (res && res.productionId) {
        toast.success("Chicks production created successfully");
        //navigate("/chicks-productions");
        setCreatedSettings((prev) => [...prev, setting?.value || setting]);
        resetFormKeepSector();
      } else {
        toast.error(res?.message || "Something went wrong");
      }
    } catch (error) {
      console.error("Error during create:", error);
      if (
        error?.response?.status === 422 &&
        error?.response?.data?.message?.includes("setting ID")
      ) {
        toast.error("This Setting ID is already used. Please choose another.");
      } else {
        toast.error("Failed to create Chicks production");
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const getSupplements = async () => {
      try {
        const secData = await new SectorService().getSectorTypeFilterList();
        const flockData = await new FlockService().getAll();
        const proData = await new ProductService().getApproveChicksProducts();
        const breedData = await new BreedService().getAll();

        setFlocks(
          flockData?.map((flc) => ({
            label: flc?.flockName,
            value: flc?.id,
          })),
        );

        setHatcheries(
          secData?.map((sec) => ({
            label: sectorLabel(sec),
            value: sec?.id,
          })),
        );

        setProducts(
          proData?.map((pro) => ({
            label: pro?.shortName,
            value: pro?.id,
          })),
        );

        setBreeds(
          breedData?.map((brd) => ({
            label: brd?.breedName,
            value: brd?.id,
          })),
        );
      } catch (err) {
        console.log(err);
      }
    };

    getSupplements();
  }, []);

  const handleRowChange = (index, field, value) => {
    const updatedRows = [...rows];
    updatedRows[index][field] = value;

    // Auto-generate batchNo when product is selected
    if (field === "product") {
      const settingIdValue = setting?.value || setting;
      const sectorId = formHatchery?.value || formHatchery;

      updatedRows[index].batchNo = `${sectorId}-${settingIdValue}`;
    }

    setRows(updatedRows);
  };

  const handleRemoveRow = (index) => {
    const updatedRows = [...rows];
    updatedRows.splice(index, 1);
    setRows(updatedRows);
  };

  useEffect(() => {
    const today = dayjs().format("YYYY-MM-DD");
    setHatchDate(today);
  }, []);

  const handleSettingChange = (selected) => {
    //
    if (!formHatchery) {
      setValMsgs((prev) => ({
        ...prev,
        hatchery: "Please select sector first",
      }));
      return;
    }
    // selection save + pre error clear
    setSetting(selected);
    if (valMsgs.setting) {
      setValMsgs((prev) => ({ ...prev, setting: "" }));
    }
    // duplicate check
    service
      .checkSettingId(selected.value)
      .then((exists) => {
        if (exists) {
          setValMsgs((prev) => ({
            ...prev,
            setting: "Setting ID is already used.",
          }));
          toast.error("This Setting ID is already used.");
          setRows([]);
          setTotalEggSetting(0); // reset if duplicate
          return; // bail out
        }

        // ৩. SettingDate set
        const match = settings.find((s) => s.value === selected.value);
        setSettingDate(match ? match.settingDate : "");

        // ৪. Broiler/Color/Layer/Sonali rows logic
        const matchedRow = formRows.find((r) => r.settingID === selected.value);

        if (matchedRow) {
          // ✅ Set totalEggSetting from matchedRow
          setTotalEggSetting(matchedRow.totalEgg || 0);
          const baseBatch = `${formHatchery?.value || formHatchery}-${
            selected.value
          }`;
          const type = matchedRow.chicksType;
          const makeRow = (grade, qty) => ({
            product: null,
            approxQty: qty,
            finalQty: "",
            batchNo: baseBatch,
            chicksType: { label: type, value: type },
            grade: { label: grade, value: grade },
          });

          const newRows = [];
          // Broiler - A & B
          if (type === "Broiler") {
            newRows.push(makeRow("A Grade", matchedRow.GradeA));
            newRows.push(makeRow("B Grade", matchedRow.GradeB));
            newRows.push(makeRow("N Flock", matchedRow.NewFlock));
          }
          // Color or Layer - A, B & Cock A
          else if (type === "Color" || type === "Layer") {
            newRows.push(makeRow("A Grade", matchedRow.GradeA));
            newRows.push(makeRow("B Grade", matchedRow.GradeB));
            newRows.push(makeRow("Cock A", matchedRow.cockChicksA));
          }
          // ✅ Sonali - A, B & Cock A
          else if (type === "Sonali") {
            newRows.push(makeRow("A Grade", matchedRow.GradeA));
            newRows.push(makeRow("B Grade", matchedRow.GradeB));
            newRows.push(makeRow("Cock A", matchedRow.cockChicksA));
          }
          setRows(newRows);
        } else {
          setRows([]);
          setTotalEggSetting(0); // reset if not matched
        }
      })
      .catch((err) => {
        console.error("Setting ID validation error:", err);
        toast.error("Failed to validate Setting ID");
      });
  };

  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div>
      <div className="my-2 flex justify-start gap-4">
        <Button
          text=""
          icon="heroicons:magnifying-glass-circle"
          className="btn-sm bg-purple-700 text-white"
          onClick={handleSync}
          isLoading={syncLoading}
          disabled={syncLoading}
        />
      </div>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/chicks-productions">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <div className="relative mb-4 flex items-center">
        <h5 className="text-md absolute left-0 font-semibold">Setting Info</h5>
        <h4 className="w-full text-center text-lg font-semibold">
          Chicks Production Farm
        </h4>
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        {/* Left: Search Form */}
        <div className="rounded-xl border border-primary-500 p-4 shadow-sm md:w-[300px]">
          <div className="mb-3">
            <label className="form-label mb-1 block">Hatchery</label>

            <Select
              className="react-select"
              classNamePrefix="select"
              placeholder="Hatchery Name"
              options={[
                { label: "Sanabandha Hatchery", value: "Sanabandha" },
                { label: "Comilla Hatchery", value: "Comilla" },
              ]}
              value={searchHatchery}
              onChange={handleSearchHatcheryChange}
            />
          </div>

          <div className="mb-3">
            <label className="form-label mb-1 block">Hatch Date</label>
            <Flatpickr
              value={hatchDate}
              className="form-control w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              onChange={(date) =>
                setHatchDate(dayjs(date[0]).format("YYYY-MM-DD"))
              }
            />
          </div>

          <Button
            className="w-full rounded bg-primary-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-600 focus:ring-2 focus:ring-primary-300"
            isLoading={getLoading}
            disabled={getLoading}
            onClick={handleSearch}
          >
            Search
          </Button>
        </div>

        {/* Right: Table */}
        <div className="flex-1">
          {formRows.length > 0 ? (
            <div className="max-h-[280px] overflow-auto rounded border">
              <div className="overflow-x-auto">
                <table className="min-w-[900px] border-collapse border border-gray-300 text-left text-[11px]">
                  <thead className="sticky top-0 z-10 bg-primary-500 text-white">
                    <tr>
                      {[
                        "SN",
                        "Set ID",
                        "Set Date",
                        "Hatchery",
                        "Hatch Date",
                        "Flock No",
                        "Breed",
                        "Chicks Type",
                        "Total Egg",
                        "Color",
                        "Cock A",
                        "Cock B",
                        "Grade A",
                        "Grade B",
                      ].map((title, i) => (
                        <th
                          key={i}
                          className="whitespace-nowrap border border-gray-300 px-1 py-[6px] font-semibold"
                        >
                          {title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {/* <tbody>
                    {formRows.map((row, index) => (
                      <tr key={index}>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {index + 1}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.settingID}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.settingDate}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.hatchery}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.hatchDate}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.flockNo}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.breed}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.chicksType}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.totalEgg}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.chicksColor}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.cockChicksA}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.cockChicksB}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.GradeA}
                        </td>
                        <td className="whitespace-nowrap border border-gray-300 px-1 py-[6px]">
                          {row.GradeB}
                        </td>
                      </tr>
                    ))}
                  </tbody> */}
                  <tbody>
                    {formRows.map((row, index) => {
                      const isCreated = createdSettings.includes(row.settingID);
                      return (
                        <tr key={index}>
                          <td className="border px-1 py-[6px]">
                            {isCreated ? (
                              <span className="font-bold text-green-600">
                                ✔
                              </span>
                            ) : (
                              index + 1
                            )}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.settingID}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.settingDate}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.hatchery}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.hatchDate}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.flockNo}
                          </td>
                          <td className="border px-1 py-[6px]">{row.breed}</td>
                          <td className="border px-1 py-[6px]">
                            {row.chicksType}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.totalEgg}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.chicksColor}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.cockChicksA}
                          </td>
                          <td className="border px-1 py-[6px]">
                            {row.cockChicksB}
                          </td>
                          <td className="border px-1 py-[6px]">{row.GradeA}</td>
                          <td className="border px-1 py-[6px]">{row.GradeB}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="mt-4 text-sm text-gray-500">No data to display</div>
          )}
        </div>
      </div>
      <Card title="Create Chicks Production">
        <div className="content-box">
          {/* <form> */}
          <form onSubmit={handleCreate}>
            <div className="flex min-h-screen flex-col">
              <div className="flex items-center justify-between bg-white p-2 shadow dark:bg-[#0F172A]">
                <div className="flex w-full flex-col gap-x-3 gap-y-2 md:flex-row">
                  {/* Left Box */}
                  <div className="flex flex-col gap-1 rounded border border-primary-500 p-2 md:w-[30%]">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="w-full">
                        <label className="form-label">Sector</label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={hatcheries} // ✅ sector data
                          value={formHatchery}
                          onChange={(selectedOption) =>
                            setFormHatchery(selectedOption)
                          }
                          isDisabled
                        />

                        {valMsgs.hatchery && (
                          <span className="error-text text-xs text-red-500">
                            {valMsgs.hatchery}
                          </span>
                        )}
                      </div>

                      {/* <div className='w-full'>
                        <label className='form-label'>Setting</label>
                        <Select2
                          className='react-select'
                          classNamePrefix='select'
                          options={settings}
                          value={setting}
                          onChange={(selected) => {
                            setSetting(selected);
                            // ✅ Set matching settingDate from selected setting
                            const match = settings.find(
                              (s) => s.value === selected.value
                            );
                            setSettingDate(match ? match.settingDate : '');

                            // ✅ Find matched row from formRows
                            const matchedRow = formRows.find(
                              (row) => row.settingID === selected.value
                            );
                            if (matchedRow) {
                              const rowsToCreate = [];
                              const baseBatch = `${
                                formHatchery?.value || formHatchery
                              }-${selected.value}`;
                              const type = matchedRow.chicksType;

                              // helper to build row
                              const baseRow = (gradeLabel, qty) => ({
                                product: null,
                                approxQty: qty,
                                finalQty: '',
                                batchNo: baseBatch,
                                chicksType: { label: type, value: type },
                                grade: { label: gradeLabel, value: gradeLabel },
                              });

                              if (type === 'Broiler') {
                                rowsToCreate.push(
                                  baseRow('A Grade', matchedRow.GradeA),
                                  baseRow('B Grade', matchedRow.GradeB)
                                );
                              } else if (type === 'Color' || type === 'Layer') {
                                rowsToCreate.push(
                                  baseRow('A Grade', matchedRow.GradeA),
                                  baseRow('B Grade', matchedRow.GradeB),
                                  baseRow('Cock A', matchedRow.cockChicksA)
                                );
                              }

                              setRows(rowsToCreate);
                            } else {
                              setRows([]);
                            }
                          }}
                        />
                        {valMsgs.setting && (
                          <span className='text-red-500 error-text'>
                            {valMsgs.setting}
                          </span>
                        )}
                      </div> */}

                      <div className="w-full">
                        <label className="form-label">Setting</label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={settings}
                          value={setting}
                          onChange={handleSettingChange}
                        />
                        {valMsgs.setting && (
                          <span className="error-text text-xs text-red-500">
                            {valMsgs.setting}
                          </span>
                        )}
                      </div>

                      <div className="w-full">
                        <label className="form-label">Setting Date</label>
                        <Textinput
                          placeholder="mm/dd/yyyy"
                          type="date"
                          value={settingDate}
                          required
                          readonly
                        />
                        {valMsgs.settingDate && (
                          <span className="error-text text-red-500">
                            {valMsgs.settingDate}
                          </span>
                        )}
                      </div>
                      <div className="w-full">
                        <label className="form-label">Hatch Date</label>
                        <Textinput
                          placeholder="mm/dd/yyyy"
                          type="date"
                          //value={dayjs().format('YYYY-MM-DD')} // Set current date
                          value={hatchDate}
                          readOnly
                          required
                          disabled
                        />
                        {valMsgs.hatchDate && (
                          <span className="error-text text-red-500">
                            {valMsgs.hatchDate}
                          </span>
                        )}
                      </div>
                      <div className="w-full">
                        <label className="form-label">Flock</label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={flocks}
                          value={flock}
                          required
                          onChange={setFlock}
                        />
                        {valMsgs.flock && (
                          <span className="error-text text-red-500">
                            {valMsgs.flock}
                          </span>
                        )}
                      </div>

                      <div className="w-full">
                        <label className="form-label">Breed</label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={breeds}
                          required
                          value={breed}
                          onChange={setBreed}
                        />
                        {valMsgs.breed && (
                          <span className="error-text text-red-500">
                            {valMsgs.breed}
                          </span>
                        )}
                      </div>
                      <div className="w-full">
                        <label className="form-label">Egg Source</label>
                        <Select
                          className="react-select"
                          classNamePrefix="select"
                          label="Egg Source"
                          placeholder="Egg Src"
                          options={[
                            { label: "Internal", value: "Internal" },
                            { label: "External", value: "External" }, // added variety
                          ]}
                          value={eggSource}
                          onChange={(selectedOption) =>
                            setEggSource(selectedOption)
                          }
                        />
                      </div>

                      <div className="w-full">
                        <label className="form-label">Color</label>
                        <Select
                          className="react-select"
                          classNamePrefix="select"
                          label="Color"
                          placeholder="Color"
                          options={[
                            { label: "White", value: "White" },
                            { label: "Brown", value: "Brown" },
                            { label: "Color", value: "Color" },
                          ]}
                          value={color}
                          onChange={(selectedOption) =>
                            setColor(selectedOption)
                          }
                        />
                      </div>
                      <div className="w-full">
                        <label className="form-label">Total Egg</label>
                        <Textinput
                          type="number"
                          value={totalEggSetting}
                          readOnly
                          className="text-sm"
                        />
                      </div>
                      <div className="w-full">
                        <label className="form-label mb-0">Note</label>
                        <Textarea
                          placeholder="Note Details here"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded border border-primary-500 p-2 md:w-[70%]">
                    {/* Header */}
                    <div
                      className="sticky top-0 z-10 mb-2 hidden text-center font-semibold text-blue-500 md:grid"
                      style={{
                        gridTemplateColumns:
                          "2fr 1fr 1.2fr 1fr 1fr 1.5fr 0.5fr",
                      }}
                    >
                      <div>Product</div>
                      <div>Grade</div>
                      <div>Chicks Type</div>
                      <div>Approx Qty</div>
                      <div>Final Qty</div>
                      <div>Batch No</div>
                      <div>Action</div>
                    </div>

                    {/* Rows */}
                    <ul>
                      {rows.map((row, index) => (
                        <li
                          key={index}
                          className="border-b border-gray-600 py-3"
                        >
                          {/* Responsive grid: md:grid for desktop, flex-col for mobile */}
                          <div className="grid gap-1 md:grid md:grid-cols-[2fr_1fr_1.2fr_1fr_1fr_1.5fr_0.5fr] md:gap-2">
                            {/* Product */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Product
                              </label>
                              {/* <Select2
                                className='react-select'
                                classNamePrefix='select'
                                options={products}
                                value={row.product}
                                onChange={(selected) =>
                                  handleRowChange(index, 'product', selected)
                                }
                              /> */}
                              <Select2
                                className="react-select"
                                classNamePrefix="select"
                                options={products.filter(
                                  (p) =>
                                    !rows.some(
                                      (row, i) =>
                                        i !== index &&
                                        row.product?.value === p.value,
                                    ),
                                )}
                                value={row.product}
                                onChange={(selected) =>
                                  handleRowChange(index, "product", selected)
                                }
                              />
                            </div>

                            {/* Grade */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Grade
                              </label>
                              <Select2
                                className="react-select"
                                classNamePrefix="select"
                                options={[
                                  { label: "A Grade", value: "A Grade" },
                                  { label: "B Grade", value: "B Grade" },
                                  { label: "N Flock", value: "N Flock" },
                                  { label: "Cock A", value: "Cock A" },
                                ]}
                                value={row.grade}
                                onChange={(selected) =>
                                  handleRowChange(index, "grade", selected)
                                }
                              />
                            </div>

                            {/* Chicks Type */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Chicks Type
                              </label>
                              <Select2
                                className="react-select"
                                classNamePrefix="select"
                                options={[
                                  { label: "Broiler", value: "Broiler" },
                                  { label: "Color", value: "Color" },
                                  { label: "Layer", value: "Layer" },
                                  { label: "Sonali", value: "Sonali" },
                                ]}
                                value={row.chicksType}
                                onChange={(selected) =>
                                  handleRowChange(index, "chicksType", selected)
                                }
                              />
                            </div>

                            {/* Approx Qty */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Approx Qty
                              </label>
                              <Textinput
                                className="h-8 text-sm"
                                placeholder="App Qty"
                                type="text"
                                value={row.approxQty}
                                onChange={(e) =>
                                  handleRowChange(
                                    index,
                                    "approxQty",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>

                            {/* Final Qty */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Final Qty
                              </label>
                              <Textinput
                                className="h-8 text-sm"
                                placeholder="F Qty"
                                type="text"
                                value={row.finalQty}
                                onChange={(e) =>
                                  handleRowChange(
                                    index,
                                    "finalQty",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>

                            {/* Batch No */}
                            <div className="flex flex-col">
                              <label className="text-xs font-semibold text-gray-500 md:hidden">
                                Batch No
                              </label>
                              <Textinput
                                className="h-8 text-sm"
                                placeholder="Batch No"
                                type="text"
                                value={row.batchNo}
                                disabled
                              />
                            </div>

                            {/* Action */}
                            <div className="flex items-center justify-start md:justify-center">
                              <Button
                                className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                                icon="heroicons-outline:trash"
                                onClick={() => handleRemoveRow(index)}
                                type="button"
                              />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {/* Totals Display */}
                    {/* <div className='flex justify-end mt-4 gap-4 text-sm font-semibold'>
                      <div className='flex items-center gap-2'>
                        <label>Total Approx Qty:</label>
                        <input
                          type='number'
                          value={totalApproxQty}
                          readOnly
                          className='border px-2 py-1 rounded w-[100px]'
                        />
                      </div>
                      <div className='flex items-center gap-2'>
                        <label>Total Final Qty:</label>
                        <input
                          type='number'
                          value={totalFinalQty}
                          readOnly
                          className='border px-2 py-1 rounded w-[100px]'
                        />
                      </div>
                    </div> */}
                  </div>
                </div>
              </div>
              <div className="my-2 flex justify-end">
                <Button
                  onClick={handleCreate}
                  text="Submit"
                  isLoading={loading}
                  disabled={loading}
                  className="btn-dark btn-sm"
                  type="submit"
                />
              </div>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
