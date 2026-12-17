import clsx from "clsx";
import { useEffect, useState } from "react";
import Select from "react-select";
import { Switch } from "@headlessui/react";
import { components } from "react-select";
import { ChevronDownIcon } from "@heroicons/react/16/solid";
import Datepicker from "react-tailwindcss-datepicker";

export const InputField = ({
  type,
  placeholder,
  value,
  onChange,
  className,
  name,
  ...props
}) => {
  return (
    <input
      type={type}
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      {...props}
      className={clsx(
        "w-full border bg-transparent px-2 py-2 text-sm text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 " +
          "rounded border-gray-400 shadow-sm transition-all duration-300 dark:border-gray-800" +
          "focus:border-green-500 focus:outline-none focus:ring focus:ring-green-200",
        className,
      )}
    />
  );
};

export const TextareaField = ({
  placeholder,
  value,
  onChange,
  className,
  name,
  ...props
}) => {
  return (
    <textarea
      placeholder={placeholder}
      value={value}
      name={name}
      {...props}
      onChange={onChange}
      className={clsx(
        "w-full border border-gray-200 bg-transparent text-sm text-gray-700 dark:text-gray-100" +
          " rounded p-2 focus:outline-none dark:border-gray-600",
        className,
      )}
    />
  );
};

export const LabelField = ({ htmlFor, className, children, ...props }) => {
  return (
    <label
      htmlFor={htmlFor}
      {...props}
      className={clsx(
        "block pb-2 text-sm font-medium text-gray-700 dark:text-gray-100",
        className,
      )}
    >
      {children}
    </label>
  );
};

// export const SelectField = ({
//   options = [],
//   value,
//   onChange,
//   className,
//   placeholder = "Select...",
//   searchPlaceholder = "Search...", // New prop for search input
//   isSearchable = false,
//   isClearable = true,
//   isMultiple = false,
//   ...props
// }) => {
//   const selectedOption = options.find(
//     (option) => option.value === value?.value || option.value === value,
//   );
//
//   return (
//     <ReactTailwindSelect
//       options={options}
//       value={selectedOption}
//       onChange={(selected) => onChange(selected || null)}
//       isSearchable={isSearchable}
//       isClearable={isClearable}
//       isMultiple={isMultiple}
//       placeholder={placeholder}
//       classNames={{
//         menuButton: ({ isDisabled }) =>
//           clsx(
//             "flex overflow-hidden text-wrap px-2 text-sm text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 rounded shadow-sm transition-all duration-300",
//             "focus:outline-none focus:border-green-500 focus:ring focus:ring-green-200",
//             isDisabled ? "bg-gray-200" : "bg-white dark:bg-gray-800",
//             className,
//           ),
//         menu: "absolute z-10 w-full max-h-60 overflow-y-auto bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-600 rounded py-1 mt-1 text-sm text-gray-700 dark:text-gray-200",
//         listItem: ({ isSelected }) =>
//           clsx(
//             "block transition duration-200 px-2 py-2 cursor-pointer select-none rounded",
//             isSelected
//               ? "bg-green-500 text-white"
//               : "hover:bg-gray-100 dark:hover:bg-gray-700",
//           ),
//         searchBox:
//           "border-b w-full border-gray-200 dark:border-gray-600 pl-8 pt-2.5 pb-2 outline-none text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800",
//       }}
//       primaryColor="green"
//       {...props}
//     />
//   );
// };

const DropdownIndicator = (props) => {
  const { selectProps, isFocused, isDisabled } = props;
  const menuIsOpen = selectProps.menuIsOpen;

  return (
    <components.DropdownIndicator {...props}>
      <ChevronDownIcon
        className={`h-5 w-5 text-gray-400 transition-transform duration-300 dark:text-gray-400 ${
          menuIsOpen ? "rotate-180" : "rotate-0"
        }`}
      />
    </components.DropdownIndicator>
  );
};

export const SelectField = ({
  options = [],
  value,
  onChange,
  className,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  isSearchable = true,
  isClearable = true,
  isMultiple = false,
  disabled,
  name,
  ...props
}) => {
  const getSelectedOption = () => {
    if (!value) return isMultiple ? [] : null;

    if (isMultiple) {
      if (Array.isArray(value)) {
        return value.map((v) =>
          typeof v === "object" ? v : options.find((o) => o.value === v),
        );
      }
      return [];
    } else {
      if (typeof value === "object" && value !== null) return value;
      return options.find((option) => option.value === value) || null;
    }
  };

  // FIX: pass the selected option (or array of options, if isMultiple)
  // straight through to the consumer's onChange, instead of wrapping it
  // in a synthetic event. All existing call sites use
  // onChange={(selectedOption) => ...}, so this matches that contract.
  const handleChange = (selected) => {
    if (onChange) {
      onChange(selected);
    }
  };

  return (
    <Select
      options={options}
      value={getSelectedOption()}
      onChange={handleChange}
      isSearchable={isSearchable}
      isClearable={isClearable}
      isMulti={isMultiple}
      placeholder={placeholder}
      isDisabled={disabled}
      components={{
        DropdownIndicator,
      }}
      className={clsx("text-sm", className)}
      classNames={{
        control: (state) =>
          clsx(
            "w-full min-h-[40px] rounded-md border px-0.5 py-[2px]",
            "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50",
            "border-gray-300 dark:border-gray-700",
            state.isFocused && "border-green-500 ring-1 ring-green-400",
            "hover:border-green-500",
          ),
        menu: () =>
          clsx(
            "absolute mt-1 w-full rounded-md shadow-lg",
            "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700",
          ),
        option: (state) =>
          clsx(
            "cursor-pointer px-2 py-2 rounded",
            state.isSelected
              ? "bg-green-500 text-white"
              : state.isFocused
                ? "bg-green-100 dark:bg-gray-700 text-gray-900 dark:text-gray-50"
                : "text-gray-900 dark:text-gray-50",
          ),
        singleValue: () => clsx("text-gray-900 dark:text-gray-50"),
        placeholder: () => clsx("text-gray-400 dark:text-gray-400"),
        input: () => clsx("text-gray-900 dark:text-gray-50"),
      }}
      styles={{
        control: (base, state) => ({
          ...base,
          borderColor: state.isFocused ? "#22c55e" : base.borderColor, // green-500
          boxShadow: state.isFocused ? "0 0 0 1px #22c55e" : base.boxShadow,
          "&:hover": {
            borderColor: "#22c55e",
          },
        }),

        menu: (base) => ({
          ...base,
          zIndex: 9999,
          backgroundColor: "#fff",
        }),

        menuPortal: (base) => ({
          ...base,
          zIndex: 9999,
        }),
      }}
      {...props}
    />
  );
};

export const SearchableSelect = (props) => {
  return <SelectField {...props} isSearchable={true} />;
};

export const OptionField = ({ htmlFor, className, children, ...props }) => {
  return (
    <label
      htmlFor={htmlFor}
      {...props}
      className={clsx(
        "block pb-2 text-sm font-medium text-gray-700 dark:text-gray-100",
        className,
      )}
    >
      {children}
    </label>
  );
};

export const AnimatedInputField = ({
  type,
  value,
  onChange,
  label,
  className,
  name,
  ...props
}) => {
  return (
    <div className="relative h-12">
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        {...props}
        className={clsx(
          "peer absolute left-0 top-0 h-full w-full border px-2 py-4 text-sm text-gray-700 dark:text-gray-200 " +
            "z-[1] rounded border-gray-500 bg-transparent outline-none focus:border-[1.5px]" +
            "focus:border-green-500",
          className,
        )}
        placeholder=" "
      />
      <label
        className={clsx(
          "absolute left-2 top-4 bg-white px-1 text-sm text-[#80868b] transition-all dark:bg-gray-900" +
            " pointer-events-none duration-300 ease-in-out peer-focus:left-[0.8rem] peer-focus:top-[-0.5rem]" +
            " peer-focus:z-10 peer-focus:text-[0.75rem] peer-focus:font-medium peer-focus:text-green-500" +
            " peer-placeholder-shown:left-2 peer-placeholder-shown:top-1.5 peer-placeholder-shown:text-sm" +
            " peer-not-placeholder-shown:top-[-0.5rem] peer-not-placeholder-shown:left-[0.8rem]" +
            " peer-not-placeholder-shown:text-[0.75rem] peer-not-placeholder-shown:font-medium" +
            " peer-not-placeholder-shown:z-10",
        )}
      >
        {label}
      </label>
    </div>
  );
};
export const UiSwitch = ({ enabled, setEnabled }) => {
  return (
    <Switch
      checked={enabled}
      onChange={setEnabled}
      className={clsx(
        "relative inline-flex h-[30px] w-[55px] flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
        enabled ? "bg-green-500" : "bg-gray-200 dark:bg-gray-700",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "inline-block h-[26px] w-[26px] translate-x-0 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
          enabled ? "translate-x-6" : "translate-x-0",
        )}
      />
    </Switch>
  );
};

export const TailwindDatePicker = ({
  value,
  onChange,
  className = "",
  ...props
}) => {
  const COLORS = [
    "blue",
    "orange",
    "yellow",
    "red",
    "purple",
    "amber",
    "lime",
    "green",
    "emerald",
    "teal",
    "cyan",
    "sky",
    "indigo",
    "violet",
    "fuchsia",
    "pink",
    "rose",
  ];

  const [primaryColor, setPrimaryColor] = useState("emerald");

  useEffect(() => {
    const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    setPrimaryColor(randomColor);
  }, []);

  return (
    <div className="w-full">
      <Datepicker
        {...props}
        value={value}
        onChange={onChange}
        showShortcuts
        primaryColor={primaryColor}
        displayFormat="DD/MM/YYYY"
        inputClassName={clsx(
          "w-full h-11 rounded border px-3 pr-10 text-sm outline-none",
          "border-gray-300 bg-white text-gray-900 hover:border-green-500",
          "focus:border-green-500 focus:ring-1 focus:ring-green-400",
          "dark:border-gray-700 dark:bg-gray-800 dark:text-gray-50",
          className,
        )}
      />
    </div>
  );
};
