import { StatusBadge } from "@/components/table";
import Icon from "@/components/ui/Icon";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";

const value = (item) => (item == null || item === "" ? "—" : String(item));
const yes = (item) =>
  item === true ||
  item === 1 ||
  ["yes", "true", "1"].includes(String(item).toLowerCase());
const Field = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
      {label}
    </dt>
    <dd className="break-words text-sm font-medium text-slate-800 dark:text-slate-100">
      {value(children)}
    </dd>
  </div>
);
const Section = ({ title, icon, children }) => (
  <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/50">
    <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
      <Icon icon={icon} className="text-lg text-teal-600 dark:text-teal-400" />
      {title}
    </h3>
    <dl className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
      {children}
    </dl>
  </section>
);

export default function BankListDetails({ details, printTarget }) {
  if (!details) return <p role="status">Loading bank details…</p>;
  const company =
    typeof details.company === "string"
      ? details.company
      : details.company?.nameEn || details.company?.name || details.companyName;
  return (
    <GlobalViewPrint
      printTarget={printTarget}
      title="Bank List Details"
      documentTitle={`Bank Details - ${details.shortName || details.accountNo || "Account"}`}
      printStyles=".bank-details-sections { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 16px !important; } .bank-details-print { font-size: 12px; } .bank-details-print dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; } .bank-details-print section { padding: 16px; } .bank-details-print h3 { margin-bottom: 12px; }"
    >
      <div className="bank-details-print space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800/60 dark:bg-teal-950/30">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-2xl text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
              <Icon icon="heroicons-outline:library" />
            </span>
            <div className="min-w-0">
              <h3 className="break-words text-lg font-semibold text-slate-900 dark:text-white">
                {value(details.shortName || details.bankName)}
              </h3>
              <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
                {value(company)}
              </p>
            </div>
          </div>
          <StatusBadge status={details.status} />
        </div>
        <div className="bank-details-sections grid grid-cols-1 gap-5 md:grid-cols-2">
          <Section
            title="Account Information"
            icon="heroicons-outline:credit-card"
          >
            <Field label="Bank Name">{details.bankName}</Field>
            <Field label="Account Number">{details.accountNo}</Field>
            <Field label="Account Holder">{details.accountHolder}</Field>
            <Field label="Account Type">{details.bankaAccountType}</Field>
            <Field label="Routing Number">{details.routingNo}</Field>
            <Field label="Opening Balance">
              {details.openingBalance == null
                ? "—"
                : Number(details.openingBalance).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
            </Field>
          </Section>
          <Section
            title="Branch & Contact"
            icon="heroicons-outline:location-marker"
          >
            <Field label="Branch">{details.bankBranch}</Field>
            <Field label="Contact Number">{details.contactNo}</Field>
            <div className="sm:col-span-2">
              <Field label="Bank Address">{details.bankAddress}</Field>
            </div>
            <Field label="Cash">{yes(details.isCash) ? "Yes" : "No"}</Field>
            <Field label="Mobile Banking">
              {yes(details.isMobileBanking) ? "Yes" : "No"}
            </Field>
          </Section>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/50">
          <dl>
            <Field label="Note">{details.note}</Field>
          </dl>
        </div>
      </div>
    </GlobalViewPrint>
  );
}
