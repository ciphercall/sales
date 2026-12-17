import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Select from "react-select";
import Checkbox from "@/components/ui/Checkbox";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import {
  EggButton,
  EggField,
  EggPage,
  EggPanel,
  eggButtonClass,
} from "@/components/egg";
import { activeModule } from "@/constant/modules";
import permissions from "@/constant/permissions";
import EggTenderService from "@/services/EggTenderService";
import DealerMultiSelect from "./components/DealerMultiSelect";
import SmsPreviewCard from "./components/SmsPreviewCard";
import TenderItemsGrid from "./components/TenderItemsGrid";
import { buildTenderPayload } from "./tenderPayload";
import {
  filterDealersByGroup,
  normalizeDealerGroups,
  pruneDealerIdsByGroup,
} from "./dealerFilters";
// Page scoped option surfaces for the react-select menus on this form.
import "./components/eggTenderSelect.css";

const service = new EggTenderService();
const tenderPermission = permissions.eggTender;
const routes = activeModule.routes;

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "running", label: "Running" },
  { value: "closed", label: "Closed" },
];

const SECTOR_SELECT_STYLES = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({ ...base, minHeight: 38, borderRadius: 12 }),
};

// Marks the react-select menus of this form so eggTenderSelect.css can beat the
// global `.dashcode-app .select__option--is-selected` rule in light mode.
const EGG_SELECT_CLASS_NAMES = { menu: () => "egg-tender-select" };

// Shared field chrome - explicit classes (instead of `form-control`) so the
// grid keeps its rounded surface in both themes.
const FIELD_BASE =
  "w-full rounded-xl border px-3 py-2 text-sm shadow-sm transition focus:outline-none focus:ring-2";

const FIELD_INPUT_CLASS = `${FIELD_BASE} border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-primary-400 dark:focus:ring-primary-500/30 dark:disabled:bg-slate-800 dark:disabled:text-slate-400`;

const FIELD_READONLY_CLASS = `${FIELD_BASE} cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400`;

const emptyItem = () => ({ productId: "", unitOfferPrice: "", quantity: "" });

// Local (not UTC) ISO date so a tender created just after midnight keeps today.
const today = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

const emptyForm = () => ({
  tenderDate: today(),
  sectorId: "",
  bidStartDate: "",
  bidStartTime: "",
  bidEndDate: "",
  bidEndTime: "",
  replyTo: "",
  status: "running",
  smsBody: "",
  dealerIds: [],
  items: [emptyItem()],
  showUpcoming: true,
});

const splitDateTime = (value) => {
  const text = value ? String(value) : "";
  const [datePart = "", timePart = ""] = text.split(/[T ]/);
  return { date: datePart.slice(0, 10), time: timePart.slice(0, 5) };
};

const toTime = (date, time) => {
  if (!date || !time) return Number.NaN;
  return new Date(`${date}T${time}`).getTime();
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const formFromTender = (payload) => {
  const start = splitDateTime(payload?.bidStartAt);
  const end = splitDateTime(payload?.bidEndAt);
  const items = (Array.isArray(payload?.items) ? payload.items : []).map(
    (item) => ({
      productId: item.productId ?? item.product?.id ?? "",
      unitOfferPrice: item.unitOfferPrice ?? "",
      quantity: item.quantity ?? "",
    }),
  );
  const dealerIds = (Array.isArray(payload?.dealers) ? payload.dealers : [])
    .map((dealer) => dealer.dealerId ?? dealer.dealer?.id ?? dealer.id)
    .filter((value) => value !== undefined && value !== null);

  return {
    tenderDate: payload?.tenderDate
      ? String(payload.tenderDate).slice(0, 10)
      : today(),
    sectorId: payload?.sectorId ?? payload?.sector?.id ?? "",
    bidStartDate: start.date,
    bidStartTime: start.time,
    bidEndDate: end.date,
    bidEndTime: end.time,
    replyTo: payload?.replyTo ?? "",
    status: payload?.status || "running",
    smsBody: payload?.smsBody ?? "",
    dealerIds,
    items: items.length ? items : [emptyItem()],
    showUpcoming:
      payload?.showUpcoming === undefined
        ? true
        : Boolean(payload.showUpcoming),
  };
};

const validateForm = (current) => {
  const itemErrors = {};
  let message = "";

  if (!current.tenderDate) message = "Select the tender date.";
  else if (!current.sectorId) message = "Select the place.";
  else if (!current.bidStartDate || !current.bidStartTime)
    message = "Select the bid start date and time.";
  else if (!current.bidEndDate || !current.bidEndTime)
    message = "Select the bid end date and time.";
  else if (
    toTime(current.bidEndDate, current.bidEndTime) <=
    toTime(current.bidStartDate, current.bidStartTime)
  )
    message = "The bid end must be after the bid start.";
  else if (!current.dealerIds.length)
    message = "Select at least one dealer for this tender.";

  (current.items || []).forEach((item, index) => {
    const row = {};
    if (!item.productId) row.product = "Select a product.";
    if (!(Number(item.unitOfferPrice) > 0))
      row.price = "Enter the offer price.";
    if (!(Number(item.quantity) > 0)) row.quantity = "Enter the quantity.";
    if (Object.keys(row).length) itemErrors[index] = row;
  });

  if (!message && Object.keys(itemErrors).length)
    message =
      "Every tender item needs a product, an offer price and a quantity.";

  if (!message && !(current.items || []).length)
    message = "Add at least one tender item.";

  return { message, itemErrors };
};

export default function EggTenderForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const listPath = `/${routes.tenders}`;

  const [form, setForm] = useState(emptyForm);
  const [options, setOptions] = useState(null);
  const [tender, setTender] = useState(null);
  const [itemErrors, setItemErrors] = useState({});
  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [smsBodyDirty, setSmsBodyDirty] = useState(false);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  // UI-only cascade filter for the dealer picker - never part of the payload.
  const [dealerGroup, setDealerGroup] = useState("");

  const formRef = useRef(form);
  const previewRequestRef = useRef(0);
  const savingRef = useRef(false);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      service.getOptions(),
      id ? service.getOne(id) : Promise.resolve(null),
    ])
      .then(([optionPayload, tenderPayload]) => {
        if (!active) return;
        setOptions(optionPayload || null);
        if (tenderPayload) {
          setTender(tenderPayload);
          setForm(formFromTender(tenderPayload));
        } else {
          setForm((previous) => ({
            ...previous,
            replyTo: optionPayload?.replyTo || previous.replyTo,
          }));
        }
        setOptionsLoaded(true);
      })
      .catch((err) => {
        if (active)
          setError(errorMessage(err, "Failed to load the tender form."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const requestPreview = useCallback(async () => {
    const current = formRef.current;
    const rows = Array.isArray(current.items) ? current.items : [];
    const hasValidRow = rows.some(
      (item) =>
        item.productId &&
        Number(item.unitOfferPrice) > 0 &&
        Number(item.quantity) > 0,
    );

    if (!hasValidRow) {
      setPreviewLoading(false);
      return;
    }

    const request = ++previewRequestRef.current;
    setPreviewLoading(true);
    setPreviewError("");
    try {
      const result = await service.previewSms(
        buildTenderPayload(formRef.current),
      );
      if (request !== previewRequestRef.current) return;
      if (typeof result?.smsBody === "string") {
        setForm((previous) => ({ ...previous, smsBody: result.smsBody }));
      }
    } catch (err) {
      if (request === previewRequestRef.current)
        setPreviewError(
          errorMessage(err, "Could not generate the SMS preview."),
        );
    } finally {
      if (request === previewRequestRef.current) setPreviewLoading(false);
    }
  }, []);

  // Debounced auto preview - never fights with a hand edited message body.
  useEffect(() => {
    if (!optionsLoaded || smsBodyDirty) return undefined;
    const handle = setTimeout(() => {
      requestPreview();
    }, 500);
    return () => clearTimeout(handle);
  }, [
    optionsLoaded,
    smsBodyDirty,
    requestPreview,
    form.tenderDate,
    form.sectorId,
    form.bidStartDate,
    form.bidStartTime,
    form.bidEndDate,
    form.bidEndTime,
    form.replyTo,
    form.dealerIds,
    form.items,
  ]);

  const update = (name, value) =>
    setForm((previous) => ({ ...previous, [name]: value }));

  const changeSmsBody = (value) => {
    setSmsBodyDirty(true);
    setForm((previous) => ({ ...previous, smsBody: value }));
  };

  const regenerate = () => {
    setSmsBodyDirty(false);
    requestPreview();
  };

  const submit = async (intent) => {
    if (savingRef.current || loading) return;

    const validation = validateForm(formRef.current);
    setItemErrors(validation.itemErrors);
    if (validation.message) {
      setError(validation.message);
      toast.error(validation.message);
      return;
    }

    setError("");
    savingRef.current = true;
    setSaving(intent);

    try {
      const payload = buildTenderPayload(formRef.current);
      const saved = editing
        ? await service.update(id, payload)
        : await service.create(payload);
      const tenderId = saved?.id ?? id;

      if (intent === "send") {
        if (!tenderId)
          throw new Error("The tender was saved but its id is missing.");
        const summary = await service.sendSms(tenderId, false);
        toast.success(
          `Tender saved. SMS sent: ${summary?.sent ?? 0}, failed: ${
            summary?.failed ?? 0
          }, skipped: ${summary?.skipped ?? 0}${
            summary?.dry_run ? " (dry run)" : ""
          }.`,
        );
      } else {
        toast.success(editing ? "Tender updated." : "Tender created.");
      }

      navigate(listPath);
    } catch (err) {
      const message = errorMessage(err, "Failed to save the tender.");
      setError(message);
      toast.error(message);
    } finally {
      savingRef.current = false;
      setSaving("");
    }
  };

  const sectorOptions = (
    Array.isArray(options?.sectors) ? options.sectors : []
  ).map((sector) => ({ value: sector.id, label: sector.name }));

  const dealerOptions = useMemo(() => {
    const list = Array.isArray(options?.dealers) ? options.dealers : [];

    return list.map((dealer) => ({
      value: dealer.id,
      label: dealer.tradeName,
      dealerCode: dealer.dealerCode,
      phone: dealer.phone,
      alterPhone: dealer.alterPhone,
      zoneName: dealer.zoneName,
      dealerGroup: dealer.dealerGroup,
    }));
  }, [options]);

  // Cascading Dealer Group filter: both the group list and the filtered dealers
  // are derived from the memoized dealer options, so they stay referentially
  // stable between renders.
  const groupOptions = useMemo(
    () => normalizeDealerGroups(dealerOptions),
    [dealerOptions],
  );

  const groupDropdownOptions = useMemo(
    () => [{ value: "", label: "All dealers" }, ...groupOptions],
    [groupOptions],
  );

  // An options reload can drop the active group - never filter by a group that
  // no longer exists.
  const effectiveGroup =
    dealerGroup && groupOptions.some((option) => option.value === dealerGroup)
      ? dealerGroup
      : "";

  const selectedGroupOption =
    groupDropdownOptions.find((option) => option.value === effectiveGroup) ??
    groupDropdownOptions[0];

  const filteredDealerOptions = useMemo(
    () => filterDealersByGroup(dealerOptions, effectiveGroup),
    [dealerOptions, effectiveGroup],
  );

  const changeDealerGroup = (option) => {
    const next = option?.value ?? "";
    setDealerGroup(next);

    // Picking "All dealers" / clearing never prunes; narrowing the group drops
    // the dealers that are no longer visible in the picker.
    if (!next) return;

    setForm((previous) => {
      const dealerIds = pruneDealerIdsByGroup(
        previous.dealerIds,
        dealerOptions,
        next,
      );

      // Nothing dropped: keep the state object so no extra render (and no extra
      // SMS preview request) is triggered.
      return dealerIds === previous.dealerIds
        ? previous
        : { ...previous, dealerIds };
    });
  };

  const productOptions = (
    Array.isArray(options?.products) ? options.products : []
  ).map((product) => ({
    value: product.id,
    label: product.productName,
    shortName: product.shortName,
    unitName: product.unitName,
  }));

  const selectedSector =
    sectorOptions.find(
      (option) => String(option.value) === String(form.sectorId),
    ) || null;

  const tenderCode = editing
    ? tender?.tenderCode || "—"
    : options?.nextTenderCode || "—";

  const disabled = Boolean(saving) || loading;
  const savePermission = editing
    ? tenderPermission.update
    : tenderPermission.create;

  return (
    <EggPage
      eyebrow={activeModule.label}
      title={`${editing ? "Edit" : "Create"} ${activeModule.tenderLabel}`}
      actions={
        <Link to={listPath} className={eggButtonClass("subtle")}>
          <Icon icon="heroicons:arrow-left" className="h-4 w-4" />
          Back to tenders
        </Link>
      }
    >
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-primary-500 border-t-transparent"
          />
          Loading tender...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.55fr)]">
            <div className="space-y-4">
              <EggPanel
                title="Tender Details"
                subtitle="The bid window is also the contact window printed in the SMS."
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                  <EggField label="Module" htmlFor="tender-module">
                    <input
                      id="tender-module"
                      className={FIELD_READONLY_CLASS}
                      value={options?.module?.label ?? activeModule.label}
                      readOnly
                      disabled
                    />
                  </EggField>

                  <EggField label="Tender Code" htmlFor="tender-code">
                    <input
                      id="tender-code"
                      className={FIELD_READONLY_CLASS}
                      value={tenderCode}
                      readOnly
                      disabled
                    />
                  </EggField>

                  <EggField label="Tender Date" htmlFor="tender-date" required>
                    <input
                      id="tender-date"
                      type="date"
                      className={FIELD_INPUT_CLASS}
                      value={form.tenderDate}
                      disabled={disabled}
                      onChange={(event) =>
                        update("tenderDate", event.target.value)
                      }
                    />
                  </EggField>

                  <EggField label="Place" htmlFor="tender-sector" required>
                    <Select
                      inputId="tender-sector"
                      name="sectorId"
                      className="react-select"
                      classNamePrefix="select"
                      classNames={EGG_SELECT_CLASS_NAMES}
                      options={sectorOptions}
                      value={selectedSector}
                      onChange={(option) =>
                        update("sectorId", option ? option.value : "")
                      }
                      isClearable
                      isSearchable
                      isDisabled={disabled}
                      placeholder="Select place"
                      menuPortalTarget={document.body}
                      styles={SECTOR_SELECT_STYLES}
                      maxMenuHeight={240}
                    />
                  </EggField>

                  <EggField
                    label="Bid Start"
                    htmlFor="tender-bid-start-date"
                    required
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="tender-bid-start-date"
                        type="date"
                        className={FIELD_INPUT_CLASS}
                        value={form.bidStartDate}
                        disabled={disabled}
                        onChange={(event) =>
                          update("bidStartDate", event.target.value)
                        }
                      />
                      <input
                        id="tender-bid-start-time"
                        type="time"
                        aria-label="Bid start time"
                        className={FIELD_INPUT_CLASS}
                        value={form.bidStartTime}
                        disabled={disabled}
                        onChange={(event) =>
                          update("bidStartTime", event.target.value)
                        }
                      />
                    </div>
                  </EggField>

                  <EggField
                    label="Bid End"
                    htmlFor="tender-bid-end-date"
                    required
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="tender-bid-end-date"
                        type="date"
                        className={FIELD_INPUT_CLASS}
                        value={form.bidEndDate}
                        disabled={disabled}
                        onChange={(event) =>
                          update("bidEndDate", event.target.value)
                        }
                      />
                      <input
                        id="tender-bid-end-time"
                        type="time"
                        aria-label="Bid end time"
                        className={FIELD_INPUT_CLASS}
                        value={form.bidEndTime}
                        disabled={disabled}
                        onChange={(event) =>
                          update("bidEndTime", event.target.value)
                        }
                      />
                    </div>
                  </EggField>

                  <EggField label="Reply To" htmlFor="tender-reply-to">
                    <input
                      id="tender-reply-to"
                      type="text"
                      className={FIELD_INPUT_CLASS}
                      placeholder="SMS reply number"
                      value={form.replyTo}
                      disabled={disabled}
                      onChange={(event) =>
                        update("replyTo", event.target.value)
                      }
                    />
                  </EggField>

                  <EggField label="Status" htmlFor="tender-status">
                    <select
                      id="tender-status"
                      className={FIELD_INPUT_CLASS}
                      value={form.status}
                      disabled={disabled}
                      onChange={(event) => update("status", event.target.value)}
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </EggField>

                  <div className="flex items-center">
                    <div className="flex w-full items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/40">
                      <Checkbox
                        id="tender-upcoming"
                        name="showUpcoming"
                        label="Show in upcoming"
                        value={Boolean(form.showUpcoming)}
                        disabled={disabled}
                        onChange={(event) =>
                          update("showUpcoming", event.target.checked)
                        }
                      />
                    </div>
                  </div>
                </div>
              </EggPanel>

              <EggPanel
                title="Tender Items"
                subtitle="At least one product with an offer price and a quantity."
                bodyClassName="p-0"
              >
                <TenderItemsGrid
                  items={form.items}
                  productOptions={productOptions}
                  onChange={(items) => {
                    setItemErrors({});
                    update("items", items);
                  }}
                  errors={itemErrors}
                  disabled={disabled}
                />
              </EggPanel>
            </div>

            <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
              <EggPanel
                title="Dealers"
                subtitle="Only the selected dealers receive this tender."
              >
                <EggField
                  label="Dealer Group"
                  htmlFor="tender-dealer-group"
                  className="mb-3"
                >
                  <Select
                    inputId="tender-dealer-group"
                    name="dealerGroup"
                    className="react-select"
                    classNamePrefix="select"
                    classNames={EGG_SELECT_CLASS_NAMES}
                    styles={SECTOR_SELECT_STYLES}
                    isSearchable
                    isClearable
                    isDisabled={disabled}
                    placeholder="All dealers"
                    menuPortalTarget={document.body}
                    maxMenuHeight={240}
                    options={groupDropdownOptions}
                    value={selectedGroupOption}
                    onChange={changeDealerGroup}
                  />
                </EggField>

                <DealerMultiSelect
                  options={filteredDealerOptions}
                  value={form.dealerIds}
                  onChange={(dealerIds) => update("dealerIds", dealerIds)}
                  disabled={disabled}
                />
              </EggPanel>

              <EggPanel title="SMS Preview">
                {previewError ? (
                  <p
                    role="alert"
                    className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    {previewError}
                  </p>
                ) : null}
                <SmsPreviewCard
                  value={form.smsBody}
                  onChange={changeSmsBody}
                  loading={previewLoading}
                  onRegenerate={regenerate}
                  disabled={disabled}
                />
              </EggPanel>
            </div>
          </div>

          <div className="dark:shadow-black/30 sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-lg shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
            <EggButton
              variant="subtle"
              size="md"
              disabled={Boolean(saving)}
              onClick={() => navigate(listPath)}
            >
              Cancel
            </EggButton>
            <Renderer permissions={[savePermission]}>
              <EggButton
                variant="primary"
                size="md"
                disabled={Boolean(saving)}
                onClick={() => submit("save")}
              >
                {saving === "save" ? "Saving..." : "Save Tender"}
              </EggButton>
            </Renderer>
            <Renderer permissions={[savePermission, tenderPermission.sendSms]}>
              <EggButton
                variant="success"
                size="md"
                disabled={Boolean(saving)}
                onClick={() => submit("send")}
              >
                {saving === "send" ? "Sending..." : "Create & Send SMS"}
              </EggButton>
            </Renderer>
          </div>
        </>
      )}
    </EggPage>
  );
}
