import clsx from "clsx";
import Icon from "@/components/ui/Icon";
import "./searchFilterCard.css";

const panelAppearance = [
  "rounded-xl border-2 border-green-600 bg-transparent",
  "[background-image:radial-gradient(ellipse_at_center,rgba(20,184,166,0.15),transparent_65%)]",
  "shadow-[0_2px_10px_rgba(34,197,94,0.12)] dark:shadow-[0_2px_12px_rgba(134,239,172,0.12)]",
];

const fieldAppearance = [
  "[&_.fromGroup]:!mb-0",
  "[&_.form-control::placeholder]:!text-slate-600 [&_.form-control]:transition-colors",
  "[&_.form-control]:shadow-sm [&_.form-control]:shadow-slate-900/10",
  "[&_.form-control:focus]:!outline-none",
  "[&_.form-control:focus]:ring-2 [&_.form-control:focus]:ring-amber-500/30",
  "dark:[&_.form-control]:!text-slate-50",
  "dark:[&_.form-control::placeholder]:!text-slate-200 dark:[&_.form-control]:shadow-black/25",
  "dark:[&_select_option]:bg-slate-900 dark:[&_select_option]:text-slate-100",
];

export default function SearchFilterCard({
  as: Element = "div",
  title,
  children,
  className,
  ...props
}) {
  return (
    <Element
      {...props}
      className={clsx("search-filter-card", panelAppearance, fieldAppearance, className)}
    >
      {title && (
        <h4 className="col-span-full flex items-center gap-2.5 !text-lg font-semibold text-slate-900 dark:text-slate-100">
          <Icon icon="heroicons:funnel" className="text-lg text-amber-700 dark:text-amber-300" />
          {title}
        </h4>
      )}
      {children}
    </Element>
  );
}
