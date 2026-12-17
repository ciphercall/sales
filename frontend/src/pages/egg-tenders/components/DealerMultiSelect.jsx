import { useId, useMemo } from "react";
import { useSelector } from "react-redux";
import Select, { components } from "react-select";

/**
 * Searchable multi dealer picker used by the Egg Tender form.
 *
 * The closed control only renders "N dealers selected" (+ the first dealer
 * name), so the field height never grows no matter how many dealers are picked.
 * The real react-select input stays mounted (invisible) so typing/focusing keeps
 * working exactly like a normal select.
 *
 * `value` is an array of dealer ids, `onChange` receives an array of ids.
 */

const asList = (value) => (Array.isArray(value) ? value : []);

const text = (value) =>
  value === null || value === undefined ? "" : String(value).trim();

// react-select styles are plain inline objects, so the Tailwind slate/emerald
// palette is mirrored here - the only place in this file that needs raw values.
const SLATE = {
  50: "#f8fafc",
  100: "#f1f5f9",
  200: "#e2e8f0",
  300: "#cbd5e1",
  400: "#94a3b8",
  500: "#64748b",
  600: "#475569",
  700: "#334155",
  800: "#1e293b",
  900: "#0f172a",
};

const WHITE = "#ffffff";
const EMERALD_400 = "#34d399";
const EMERALD_500 = "#10b981";
const EMERALD_50 = "#ecfdf5";
const EMERALD_TINT = "rgba(16, 185, 129, 0.14)";
const FOCUS_RING_LIGHT = "rgba(16, 185, 129, 0.18)";
const FOCUS_RING_DARK = "rgba(16, 185, 129, 0.26)";
const MENU_SHADOW_LIGHT = "0 12px 30px -12px rgba(15, 23, 42, 0.28)";
const MENU_SHADOW_DARK = "0 18px 40px -12px rgba(2, 6, 23, 0.75)";
const HOVER_ROW_DARK = "rgba(51, 65, 85, 0.6)";

// Small secondary line rendered under the dealer trade name.
const optionMeta = (data) =>
  [text(data?.dealerCode), text(data?.phone), text(data?.zoneName)]
    .filter(Boolean)
    .join(" · ");

const searchableText = (data) =>
  [
    text(data?.label),
    text(data?.dealerCode),
    text(data?.phone),
    text(data?.alterPhone),
    text(data?.zoneName),
    text(data?.value),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

// The default react-select filter only looks at `label`; dealers must also be
// findable by code / phone, so the same predicate is used for the menu and for
// the "select all (filtered)" action.
const filterDealerOption = (candidate, inputValue) => {
  const needle = text(inputValue).toLowerCase();
  if (!needle) return true;

  return searchableText(candidate?.data || candidate).includes(needle);
};

const CheckIcon = () => (
  <svg
    viewBox="0 0 20 20"
    fill="currentColor"
    className="h-3 w-3"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M16.7 5.29a1 1 0 0 1 0 1.42l-7.5 7.5a1 1 0 0 1-1.41 0l-4-4a1 1 0 1 1 1.41-1.42l3.3 3.3 6.79-6.8a1 1 0 0 1 1.41 0Z"
      clipRule="evenodd"
    />
  </svg>
);

// React-select must never render one chip per dealer - that is what used to
// blow the control height up with 50+ selections.
const HiddenMultiValue = () => null;

// The summary container is ALWAYS rendered, focused or not, so focusing the
// field never blanks "N dealers selected".
const DealerValueContainer = (props) => {
  const { children, selectProps, getValue } = props;
  const selected = asList(getValue?.());
  const selectedCount = selected.length;
  const firstName = text(selected[0]?.label);

  return (
    <components.ValueContainer {...props}>
      <div className="flex min-h-[22px] w-full min-w-0 items-center gap-1.5">
        {selectedCount > 0 ? (
          <>
            <span className="flex-none text-sm font-medium text-slate-800 dark:text-slate-100">
              {selectedCount} dealer{selectedCount === 1 ? "" : "s"} selected
            </span>
            {firstName ? (
              <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                · {firstName}
                {selectedCount > 1 ? ` +${selectedCount - 1}` : ""}
              </span>
            ) : null}
          </>
        ) : (
          <span className="truncate text-sm text-slate-400 dark:text-slate-400">
            {selectProps?.placeholder}
          </span>
        )}
      </div>
      {/* the real input stays mounted (focus + typing keep working) but is
          made invisible so it cannot affect the control height */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center overflow-hidden opacity-0"
      >
        {children}
      </div>
    </components.ValueContainer>
  );
};

const DealerOption = (props) => {
  const { data, isSelected, isDisabled } = props;
  const meta = optionMeta(data);

  return (
    <components.Option {...props}>
      <div className="flex items-start gap-2">
        {/* purely visual - the option click itself toggles the selection */}
        <span
          role="checkbox"
          aria-checked={Boolean(isSelected)}
          className={`mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded border transition ${
            isSelected
              ? "border-primary-500 bg-primary-500 text-white dark:border-primary-400 dark:bg-primary-500"
              : "border-slate-300 bg-white text-transparent dark:border-slate-500 dark:bg-slate-800"
          } ${isDisabled ? "opacity-50" : ""}`}
        >
          <CheckIcon />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">
            {data?.label}
          </span>
          {meta ? (
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              {meta}
            </span>
          ) : null}
        </span>
      </div>
    </components.Option>
  );
};

const DealerMenuList = (props) => {
  const { children, selectProps, options, getValue, setValue } = props;
  const selected = asList(getValue?.());
  const selectedValues = new Set(
    selected.map((option) => String(option?.value)),
  );

  const visibleOptions = asList(options).filter((option) =>
    filterDealerOption(option, selectProps?.inputValue),
  );

  const selectAllFiltered = () => {
    const next = [...selected];

    visibleOptions.forEach((option) => {
      if (!selectedValues.has(String(option?.value))) next.push(option);
    });

    setValue?.(next, "select-option");
  };

  const clearAll = () => setValue?.([], "clear");

  // keeps the search input focused while pressing the header buttons
  const keepFocus = (event) => event.preventDefault();

  return (
    <components.MenuList {...props}>
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {visibleOptions.length} dealer{visibleOptions.length === 1 ? "" : "s"}
        </span>
        <span className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={selectAllFiltered}
            disabled={visibleOptions.length === 0}
            className="rounded-md border border-primary-500 px-2 py-1 text-xs font-semibold text-primary-500 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-primary-400/50 dark:text-primary-300 dark:hover:bg-primary-500/20"
          >
            Select all (filtered)
          </button>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={clearAll}
            disabled={selected.length === 0}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Clear all
          </button>
        </span>
      </div>
      {children}
    </components.MenuList>
  );
};

// The menu is portaled into <body> (`.dashcode-app`), where the global
// `.dashcode-app .select__option--is-selected` rule outranks react-select's own
// emotion class. This extra class lets eggTenderSelect.css win in both themes.
const EGG_SELECT_CLASS_NAMES = { menu: () => "egg-tender-select" };

// Module level so react-select never remounts (and never loses focus) on render.
const DEALER_SELECT_COMPONENTS = {
  ValueContainer: DealerValueContainer,
  Option: DealerOption,
  MenuList: DealerMenuList,
  MultiValue: HiddenMultiValue,
};

const buildDealerSelectStyles = (dark) => {
  const controlSurface = dark ? SLATE[900] : WHITE;
  const menuSurface = dark ? SLATE[800] : WHITE;
  const borderColor = dark ? SLATE[700] : SLATE[200];
  const hoverBorder = dark ? SLATE[600] : SLATE[300];
  const focusBorder = dark ? EMERALD_400 : EMERALD_500;
  const textColor = dark ? SLATE[100] : SLATE[900];
  const mutedColor = dark ? SLATE[400] : SLATE[500];

  return {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    control: (base, state) => ({
      ...base,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: state.isFocused ? focusBorder : borderColor,
      backgroundColor: controlSurface,
      boxShadow: state.isFocused
        ? `0 0 0 3px ${dark ? FOCUS_RING_DARK : FOCUS_RING_LIGHT}`
        : "none",
      cursor: state.isDisabled ? "not-allowed" : "pointer",
      opacity: state.isDisabled ? 0.65 : 1,
      transition: "border-color 150ms ease, box-shadow 150ms ease",
      "&:hover": {
        borderColor: state.isFocused ? focusBorder : hoverBorder,
      },
    }),
    menu: (base) => ({
      ...base,
      borderRadius: 12,
      border: `1px solid ${borderColor}`,
      backgroundColor: menuSurface,
      boxShadow: dark ? MENU_SHADOW_DARK : MENU_SHADOW_LIGHT,
      overflow: "hidden",
      zIndex: 30,
    }),
    menuList: (base) => ({
      ...base,
      padding: 0,
    }),
    option: (base, state) => ({
      ...base,
      padding: "8px 12px",
      cursor: state.isDisabled ? "not-allowed" : "pointer",
      backgroundColor: state.isSelected
        ? dark
          ? EMERALD_TINT
          : EMERALD_50
        : state.isFocused
          ? dark
            ? HOVER_ROW_DARK
            : SLATE[50]
          : "transparent",
      color: state.isSelected ? (dark ? SLATE[50] : SLATE[900]) : textColor,
      opacity: state.isDisabled ? 0.5 : 1,
      "&:active": {
        backgroundColor: dark ? SLATE[700] : SLATE[100],
      },
    }),
    input: (base) => ({
      ...base,
      color: textColor,
    }),
    placeholder: (base) => ({
      ...base,
      color: mutedColor,
    }),
    singleValue: (base) => ({
      ...base,
      color: textColor,
    }),
    indicatorsContainer: (base) => ({
      ...base,
      color: mutedColor,
    }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? focusBorder : mutedColor,
      "&:hover": { color: state.isFocused ? focusBorder : hoverBorder },
    }),
    clearIndicator: (base) => ({
      ...base,
      color: mutedColor,
      "&:hover": { color: dark ? SLATE[200] : SLATE[600] },
    }),
    indicatorSeparator: (base) => ({
      ...base,
      backgroundColor: borderColor,
    }),
  };
};

export default function DealerMultiSelect({
  label = "Dealers",
  options = [],
  value = [],
  onChange,
  disabled = false,
  error = null,
  placeholder = "Search dealer name, code or phone",
}) {
  const inputId = useId();
  const dark = useSelector((state) => state.layout.darkMode);

  const dealerOptions = useMemo(() => asList(options), [options]);
  const selectStyles = useMemo(
    () => buildDealerSelectStyles(Boolean(dark)),
    [dark],
  );

  const selectedOptions = useMemo(() => {
    const byValue = new Map(
      dealerOptions.map((option) => [String(option?.value), option]),
    );

    return asList(value).map((item) => {
      const isObject = item !== null && typeof item === "object";
      const rawValue = isObject ? item.value : item;
      const known = byValue.get(String(rawValue));

      if (known) return known;
      if (isObject) return item;

      // options may still be loading - keep the id visible instead of losing it
      return { value: rawValue, label: `#${text(rawValue)}` };
    });
  }, [dealerOptions, value]);

  const selectedCount = selectedOptions.length;
  const errorMessage = typeof error === "string" ? error : error?.message || "";

  const handleChange = (selectedOptionsNext) => {
    onChange?.(asList(selectedOptionsNext).map((option) => option?.value));
  };

  return (
    <div className="w-full">
      <label
        className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        htmlFor={inputId}
      >
        {label}
      </label>

      <div className="min-h-[44px]">
        <Select
          inputId={inputId}
          name="dealerIds"
          className="react-select"
          classNamePrefix="select"
          classNames={EGG_SELECT_CLASS_NAMES}
          options={dealerOptions}
          value={selectedOptions}
          onChange={handleChange}
          isMulti
          isSearchable
          isClearable
          isDisabled={disabled}
          closeMenuOnSelect={false}
          hideSelectedOptions={false}
          menuPortalTarget={document.body}
          menuPlacement="auto"
          maxMenuHeight={260}
          placeholder={placeholder}
          filterOption={filterDealerOption}
          components={DEALER_SELECT_COMPONENTS}
          styles={selectStyles}
          aria-invalid={Boolean(errorMessage)}
        />
      </div>

      {errorMessage ? (
        <span className="mt-1 block text-xs font-medium text-rose-500 dark:text-rose-400">
          {errorMessage}
        </span>
      ) : null}

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {selectedCount > 0
          ? `${selectedCount} dealer${selectedCount === 1 ? "" : "s"} selected`
          : "No dealer selected yet"}
      </p>
    </div>
  );
}
