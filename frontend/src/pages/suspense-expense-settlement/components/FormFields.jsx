import Select from "@/components/ui/LayeredSelect";
export { UiSwitch } from "@/components/ui/FromField";

export function LabelField({ children, className = "", ...props }) {
  return (
    <label className={`form-label ${className}`} {...props}>
      {children}
    </label>
  );
}

export function InputField({ className = "", isDisabled, name, id, ...props }) {
  return (
    <input
      className={`form-control py-2 ${className}`}
      disabled={isDisabled}
      name={name}
      id={id || name}
      {...props}
    />
  );
}

export function TextareaField({ className = "", name, id, ...props }) {
  return (
    <textarea
      className={`form-control py-2 ${className}`}
      name={name}
      id={id || name}
      {...props}
    />
  );
}

export function SelectField({
  options = [],
  value,
  name,
  id,
  onChange,
  isMultiple = false,
  disabled,
  className = "",
  ...props
}) {
  const selected = isMultiple
    ? options.filter((option) =>
        (Array.isArray(value) ? value : []).some(
          (item) => String(item?.value ?? item) === String(option.value),
        ),
      )
    : options.find(
        (option) => String(option.value) === String(value?.value ?? value),
      ) || null;
  return (
    <Select
      className={`react-select ${className}`}
      classNamePrefix="select"
      inputId={id || name}
      options={options}
      value={selected}
      isMulti={isMultiple}
      isDisabled={disabled}
      isClearable
      onChange={(option) =>
        onChange?.({
          target: {
            name,
            value: isMultiple
              ? (option || []).map((item) => item.value)
              : (option?.value ?? ""),
          },
        })
      }
      {...props}
    />
  );
}

export function DatePickerField({ value, onChange, ...props }) {
  return (
    <InputField
      type="date"
      value={value ? String(value).slice(0, 10) : ""}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}
