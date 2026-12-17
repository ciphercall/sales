import {
  PlusIcon,
  PrinterIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid/index.js";
import clsx from "clsx";
import { Link } from "react-router-dom";

export function AddButton({
  to,
  title,
  btnClassName,
  titleClassName,
  iconClassName,
}) {
  return (
    <>
      <Link
        to={to}
        className={clsx(
          "flex gap-1 rounded-lg bg-blue-600 px-4 py-2 shadow transition-all duration-200 hover:bg-blue-500",
          btnClassName,
        )}
      >
        <PlusIcon className={clsx("h-5 w-5 text-white", iconClassName)} />
        <span className={clsx("text-sm text-white", titleClassName)}>
          {title}
        </span>
      </Link>
    </>
  );
}

// --------------------------------Print Button --------------------------------
export function PrintButton({
  title,
  btnClassName,
  titleClassName,
  iconClassName,
  onClick,
  ...props
}) {
  return (
    <>
      <button
        onClick={onClick}
        className={clsx(
          "flex gap-1 rounded-lg bg-success-600 px-4 py-2 shadow transition-all duration-200 hover:bg-success-500",
          btnClassName,
        )}
        {...props}
      >
        <PrinterIcon className={clsx("h-5 w-5 text-white", iconClassName)} />
        <span className={clsx("text-sm text-white", titleClassName)}>
          {title}
        </span>
      </button>
    </>
  );
}

// -------------------------------- Close Button ------------------------------
export function CloseButton({
  title,
  btnClassName,
  titleClassName,
  iconClassName,
  onClick,
  ...props
}) {
  return (
    <>
      <button
        onClick={onClick}
        className={clsx(
          "flex gap-1 rounded-lg bg-red-600 px-4 py-2 shadow transition-all duration-200 hover:bg-red-500",
          btnClassName,
        )}
        {...props}
      >
        <XMarkIcon className={clsx("h-5 w-5 text-white", iconClassName)} />
        <span className={clsx("text-sm text-white", titleClassName)}>
          {title}
        </span>
      </button>
    </>
  );
}
