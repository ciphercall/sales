import React from "react";
import CheckImage from "@/assets/images/icon/ck-white.svg";
const Checkbox = ({
  id,
  dataIndex = 0,
  disabled,
  label,
  value,
  name,
  onChange,
  activeClass = "ring-black-500  bg-slate-900 dark:bg-slate-700 dark:ring-slate-700 ",
}) => {
  return (
    <label
      className={`flex items-center ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      }`}
      id={id}
    >
      <input
        type="checkbox"
        className="hidden"
        dataIndex={dataIndex}
        name={name}
        checked={value}
        onChange={onChange}
        htmlFor={id}
        disabled={disabled}
      />
      <span
        className={`border-slate-1000 relative inline-flex h-4 w-4 flex-none rounded border transition-all duration-150 dark:border-slate-800 ltr:mr-3 rtl:ml-3 ${
          value
            ? activeClass + " ring-2 ring-offset-2 dark:ring-offset-slate-800"
            : "bg-sky-300 dark:border-slate-100 dark:bg-sky-300"
        } `}
      >
        {value && (
          <img
            src={CheckImage}
            alt=""
            className="m-auto block h-[10px] w-[10px]"
          />
        )}
      </span>
      <span className="text-slate-1000 text-sm capitalize leading-6 dark:text-white">
        {label}
      </span>
    </label>
  );
};

export default Checkbox;
