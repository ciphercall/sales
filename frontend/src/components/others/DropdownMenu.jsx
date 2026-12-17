import React, { useState, useRef, useEffect, cloneElement } from "react";
import { EllipsisVerticalIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { CheckIcon } from "@heroicons/react/16/solid/index.js";

export default function DropdownMenu({
  children,
  className,
  disabled = false,
  label = "Actions",
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const wrappedChildren = React.Children.toArray(children)
    .filter(React.isValidElement)
    .map((child) =>
      cloneElement(child, {
        onClick: (e) => {
          e.stopPropagation();
          child.props.onClick?.(e);
          setOpen(false);
        },
      }),
    );

  return (
    <div ref={menuRef} className="relative text-center">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
        disabled={disabled}
        className={clsx(
          "rounded p-2",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {disabled ? (
          <CheckIcon className="m-2 h-6 w-6 text-green-600" />
        ) : (
          <EllipsisVerticalIcon className="h-5 w-5" />
        )}
      </button>

      <div
        aria-hidden={!open}
        className={clsx(
          "absolute top-6 mt-2 w-40 origin-top-right rounded-md bg-neutral-600 shadow-lg shadow-black-800 transition-all duration-300 ease-out dark:bg-gray-700 md:w-48",
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none hidden -translate-y-2 scale-95 opacity-0",
          className,
        )}
      >
        <div
          className="py-1 text-gray-50 dark:text-gray-200"
          onClick={() => setOpen(false)}
        >
          {wrappedChildren}
        </div>
      </div>
    </div>
  );
}
