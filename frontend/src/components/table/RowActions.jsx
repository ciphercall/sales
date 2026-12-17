import DropdownMenu from "@/components/others/DropdownMenu";
import AuthorizationService from "@/services/AuthorizationService";
import Icon from "@/components/ui/Icon";
import clsx from "clsx";

export default function RowActions({
  row,
  actions = [],
  onAction,
  className = "left-0 z-[60]",
}) {
  const authorization = new AuthorizationService();
  const visible = actions.filter(
    (action) =>
      (!action.permission || authorization.canShow(action.permission)) &&
      (!action.isVisible || action.isVisible(row)),
  );
  if (!visible.length) return null;
  return (
    <DropdownMenu label="Row actions" className={className}>
      {visible.map((action) => (
        <button
          key={action.value}
          type="button"
          disabled={
            typeof action.disabled === "function"
              ? action.disabled(row)
              : action.disabled
          }
          onClick={() =>
            action.onClick ? action.onClick(row) : onAction?.(action.value, row)
          }
          className={clsx(
            "flex w-full items-center gap-2 px-4 py-2 text-left text-sm capitalize hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50",
            (action.danger || action.value === "delete") && "text-red-300",
          )}
        >
          {action.icon && <Icon icon={action.icon} className="h-5 w-5" />}
          {action.label ?? action.name ?? action.value}
        </button>
      ))}
    </DropdownMenu>
  );
}
