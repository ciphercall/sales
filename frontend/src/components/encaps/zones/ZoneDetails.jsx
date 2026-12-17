import { StatusBadge } from "@/components/table";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { zoneColumns, zoneStatus, text } from "@/pages/zone/zoneColumns";
export const KeyValuePair = ({ name, value }) => (
  <div>
    <dt className="text-xs text-slate-500 dark:text-slate-400">{name}</dt>
    <dd className="mt-1 break-words text-sm">{text(value)}</dd>
  </div>
);
export default function ZoneDetails({ details, printTarget }) {
  if (!details) return <p role="status">Loading zone details…</p>;
  return (
    <GlobalViewPrint
      title="Zone Details"
      documentTitle={`Zone - ${details.zoneName || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(permissions.zone.print)}
    >
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800 dark:bg-teal-950/30">
        <h3 className="text-lg font-semibold">{text(details.zoneName)}</h3>
        {details.status != null && <StatusBadge status={zoneStatus(details)} />}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {zoneColumns
          .filter((column) => column.fields)
          .map((column) => (
            <section
              key={column.key}
              className="rounded-xl border border-slate-200 p-5 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <h3 className="mb-4 text-sm font-semibold">{column.label}</h3>
              <dl className="space-y-3">
                {column.fields.map((field) => (
                  <KeyValuePair
                    key={field.key}
                    name={field.label}
                    value={field.value(details)}
                  />
                ))}
              </dl>
            </section>
          ))}
      </div>
    </GlobalViewPrint>
  );
}
