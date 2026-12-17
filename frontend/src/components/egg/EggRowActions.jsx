import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EllipsisHorizontalIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import Icon from "@/components/ui/Icon";
import AuthorizationService from "@/services/AuthorizationService";

const MENU_WIDTH = 208;

export default function EggRowActions({
  row,
  actions = [],
  onAction,
  className,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const authorization = new AuthorizationService();
  const visible = actions.filter(
    (action) =>
      (!action.permission || authorization.canShow(action.permission)) &&
      (!action.isVisible || action.isVisible(row)),
  );

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (menuRef.current?.contains(event.target)) return;
      if (buttonRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const handleReflow = () => setOpen(false);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReflow);
    window.addEventListener("scroll", handleReflow, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReflow);
      window.removeEventListener("scroll", handleReflow, true);
    };
  }, [open]);

  if (!visible.length) return null;

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }

    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const estimatedHeight = visible.length * 38 + 16;
    const openUp = rect.bottom + estimatedHeight > window.innerHeight - 8;

    setPosition({
      top: openUp
        ? Math.max(8, rect.top - estimatedHeight - 6)
        : rect.bottom + 6,
      left: Math.min(
        Math.max(8, rect.right - MENU_WIDTH),
        window.innerWidth - MENU_WIDTH - 8,
      ),
    });
    setOpen(true);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Row actions"
        onClick={toggle}
        className={clsx(
          "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200",
          open &&
            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200",
          className,
        )}
      >
        <EllipsisHorizontalIcon className="h-5 w-5" />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={{
                position: "fixed",
                top: position.top,
                left: position.left,
                width: MENU_WIDTH,
              }}
              className="z-[70] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-800"
            >
              {visible.map((action) => {
                const disabled =
                  typeof action.disabled === "function"
                    ? action.disabled(row)
                    : action.disabled;
                const danger = action.danger || action.value === "delete";

                return (
                  <button
                    key={action.value}
                    type="button"
                    role="menuitem"
                    disabled={disabled}
                    onClick={() => {
                      setOpen(false);
                      if (action.onClick) action.onClick(row);
                      else onAction?.(action.value, row);
                    }}
                    className={clsx(
                      "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition",
                      danger
                        ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700/70",
                      disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {action.icon ? (
                      <Icon icon={action.icon} className="h-4 w-4 flex-none" />
                    ) : null}
                    <span className="capitalize">
                      {action.label ?? action.name ?? action.value}
                    </span>
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
