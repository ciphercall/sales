import { useEffect, useRef, useState } from "react";
import { IoFilterOutline } from "react-icons/io5";
import { LabelField } from "@/components/ui/FromField.jsx";

// Dropdown used by Overview/Sales/Payment tabs to pick which module
// (Feed/Chicks/Egg/.../All) to filter transactions by. `options` should
// already be narrowed to modules that actually have data (see
// useModuleAvailability) plus "All".
const TypeFilterDropdown = ({ value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeLabel =
    options.find((opt) => opt.value === value)?.label || "Feed";

  return (
    <div className="relative" ref={ref}>
      <LabelField htmlFor="type-filter">Type</LabelField>
      <button
        id="type-filter"
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2 rounded border border-gray-300 px-3 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-slate-700"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <IoFilterOutline className="text-base" />
        <span>{activeLabel}</span>
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-10 mt-1 w-32 overflow-hidden rounded border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-slate-800"
        >
          {options.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                role="option"
                aria-selected={value === opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-slate-700 ${
                  value === opt.value
                    ? "bg-blue-50 font-semibold text-blue-700 dark:bg-slate-700 dark:text-blue-300"
                    : "text-gray-700 dark:text-gray-200"
                }`}
              >
                {opt.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TypeFilterDropdown;
