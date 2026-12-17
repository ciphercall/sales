import React, { useState } from "react";
import Icon from "@/old/components/ui/Icon.jsx";
import Cleave from "cleave.js/react";
import "cleave.js/dist/addons/cleave-phone.us";
const Textinput = ({
  type,
  label,
  placeholder = "Add placeholder",
  classLabel = "form-label",
  className = "",
  classGroup = "",
  register,
  name,
  readonly,
  value,
  error,
  icon,
  disabled,
  required,
  id,
  dataIndex = 0,
  horizontal,
  validate,
  isMask,
  msgTooltip,
  description,
  hasicon,
  onChange,
  options,
  onFocus,
  defaultValue,
  min,
  max,

  ...rest
}) => {
  const [open, setOpen] = useState(false);
  const handleOpen = () => {
    setOpen(!open);
  };

  return (
    <div
      className={`fromGroup ${error ? "has-error" : ""} ${
        horizontal ? "flex" : ""
      } ${validate ? "is-valid" : ""}`}
    >
      {label && (
        <label
          htmlFor={id}
          className={`block capitalize ${classLabel} ${
            horizontal ? "flex-0 mr-6 w-[60px] break-words md:w-[100px]" : ""
          }`}
        >
          {label}
          {required ? <span className="text-danger-500">*</span> : null}
        </label>
      )}
      <div className={`relative ${horizontal ? "flex-1" : ""}`}>
        {name && !isMask && (
          <input
            type={type === "password" && open === true ? "text" : type}
            {...register(name)}
            {...rest}
            className={`${
              error ? "has-error" : " "
            } form-control py-2 ${className} `}
            placeholder={placeholder}
            value={value}
            readOnly={readonly}
            disabled={disabled}
            id={id}
            name={name}
            onChange={onChange}
            dataIndex={dataIndex}
            required={required}
          />
        )}
        {!name && !isMask && (
          <input
            type={type === "password" && open === true ? "text" : type}
            className={`form-control py-2 ${className} focus:outline-1 focus:outline-primary-500 disabled:border-red-800/50 disabled:bg-red-500/10 disabled:text-gray-900 dark:disabled:bg-red-800/10 dark:disabled:text-gray-100`}
            placeholder={placeholder}
            value={value}
            readOnly={readonly}
            disabled={disabled}
            onChange={onChange}
            id={id}
            dataIndex={dataIndex}
            required={required}
            min={min}
            max={max}
          />
        )}
        {name && isMask && (
          <Cleave
            {...register(name)}
            {...rest}
            placeholder={placeholder}
            options={options}
            className={`${
              error ? "has-error" : " "
            } form-control py-2 ${className} `}
            onFocus={onFocus}
            id={id}
            readOnly={readonly}
            dataIndex={dataIndex}
            disabled={disabled}
            onChange={onChange}
            required={required}
          />
        )}
        {!name && isMask && (
          <Cleave
            placeholder={placeholder}
            options={options}
            className={`${
              error ? "has-error" : " "
            } form-control py-2 ${className} `}
            onFocus={onFocus}
            id={id}
            readOnly={readonly}
            dataIndex={dataIndex}
            disabled={disabled}
            onChange={onChange}
            required={required}
          />
        )}
        {/* icon */}
        <div className="absolute top-1/2 flex -translate-y-1/2 space-x-1 text-xl ltr:right-[14px] rtl:left-[14px] rtl:space-x-reverse">
          {hasicon && (
            <span
              className="cursor-pointer text-secondary-500"
              onClick={handleOpen}
            >
              {open && type === "password" && (
                <Icon icon="heroicons-outline:eye" />
              )}
              {!open && type === "password" && (
                <Icon icon="heroicons-outline:eye-off" />
              )}
            </span>
          )}

          {error && (
            <span className="text-danger-500">
              <Icon icon="heroicons-outline:information-circle" />
            </span>
          )}
          {validate && (
            <span className="text-success-500">
              <Icon icon="bi:check-lg" />
            </span>
          )}
        </div>
      </div>
      {/* error and success message*/}
      {error && (
        <div
          className={`mt-2 ${
            msgTooltip
              ? "inline-block rounded bg-danger-500 px-2 py-1 text-[10px] text-white"
              : "block text-sm text-danger-500"
          }`}
        >
          {error.message}
        </div>
      )}
      {/* validated and success message*/}
      {validate && (
        <div
          className={`mt-2 ${
            msgTooltip
              ? "inline-block rounded bg-success-500 px-2 py-1 text-[10px] text-white"
              : "block text-sm text-success-500"
          }`}
        >
          {validate}
        </div>
      )}
      {/* only description */}
      {description && <span className="input-description">{description}</span>}
    </div>
  );
};

export default Textinput;
