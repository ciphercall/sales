import clsx from "clsx";
import Select, { components } from "react-select";
import { ChevronDownIcon } from "@heroicons/react/16/solid";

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

  const handleChange = (selected) => {
    if (onChange) {
      const event = {
        target: {
          name: name || "",
          value: isMultiple
            ? selected
              ? selected.map((item) => item.value)
              : []
            : selected
              ? selected.value
              : "",
        },
      };
      onChange(event, selected);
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

        multiValue: (base) => ({
          ...base,
          maxWidth: 300,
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
