import Select from "react-select";

export default function IssueField({
  label,
  name,
  value,
  onChange,
  options,
  multiple = false,
  disabled = false,
  type = "text",
  children,
  ...props
}) {
  const Input = type === "textarea" ? "textarea" : "input";
  const selected =
    options &&
    (multiple
      ? options.filter((option) =>
          (Array.isArray(value) ? value : []).some(
            (item) => String(item) === String(option.value),
          ),
        )
      : options.find((option) => String(option.value) === String(value)) ||
        null);
  return (
    <div>
      <label className="form-label" htmlFor={name}>
        {label}
      </label>
      {options ? (
        <Select
          inputId={name}
          name={name}
          className="react-select"
          classNamePrefix="select"
          options={options}
          value={selected}
          isMulti={multiple}
          isDisabled={disabled}
          isClearable
          placeholder="Select Option"
          onChange={(option) =>
            onChange(
              name,
              multiple
                ? (option || []).map((item) => item.value)
                : (option?.value ?? ""),
            )
          }
          {...props}
        />
      ) : (
        <Input
          id={name}
          name={name}
          className="form-control py-2"
          type={type === "textarea" ? undefined : type}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(name, event.target.value)}
          {...props}
        />
      )}
      {children}
    </div>
  );
}
