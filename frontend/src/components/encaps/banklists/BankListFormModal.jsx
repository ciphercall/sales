import { createFilterButtonClass } from "@/components/filters/searchFilterStyles";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function BankListFormModal({
  title,
  actionLabel,
  open,
  setOpen,
  hideTrigger,
  onSubmit,
  onConfirm,
  loading,
  success,
  error,
  companies,
  companyId,
  isMobileBanking,
  isCash,
  bankName,
  accountHolder,
  bankaAccountType,
  openingBalance,
  accountNo,
  contactNo,
  shortName,
  bankBranch,
  bankAddress,
  routingNo,
  note,
  setCompanyId,
  setIsMobileBanking,
  setIsCash,
  setBankName,
  setAccountHolder,
  setBankaAccountType,
  setOpeningBalance,
  setAccountNo,
  setContactNo,
  setShortName,
  setBankBranch,
  setBankAddress,
  setRoutingNo,
  setNote,
}) {
  return (
    <Modal
      title={title}
      label={title}
      labelClass={hideTrigger ? "!hidden" : createFilterButtonClass}
      className="max-w-5xl rounded-2xl !bg-slate-50 [background-image:radial-gradient(ellipse_at_center,rgba(20,184,166,0.15),transparent_65%),linear-gradient(to_bottom_right,var(--tw-gradient-stops))] from-teal-50 via-slate-50 to-slate-100 [&>div:nth-child(2)]:!p-5 dark:!bg-slate-900 dark:from-teal-950/50 dark:via-slate-900 dark:to-slate-950"
      themeClass="border-b border-teal-700/40 bg-teal-800 !text-white dark:bg-teal-950 dark:!text-teal-50 [&_h2]:border-l-4 [&_h2]:border-teal-400 [&_h2]:pl-3 [&_h2]:!font-semibold [&_h2]:!text-white dark:[&_h2]:!text-teal-50"
      centered
      activeModal={open}
      setActiveModal={() => setOpen(true)}
      onClose={() => setOpen(false)}
    >
      <form
        className="space-y-4 text-base text-slate-600 [&_.fromGroup]:!mb-0 [&_.form-control:required:focus]:!border-teal-500 [&_.form-control:required:focus]:!outline-teal-500 dark:text-slate-300 dark:[&_.form-control:required:focus]:!border-teal-400 dark:[&_.form-control:required:focus]:!outline-teal-400"
        onSubmit={onSubmit}
      >
        <div className="grid items-start gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
          <section
            aria-label="Company and banking options"
            className="grid content-start gap-4 rounded-xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-800/60 dark:bg-teal-950/30"
          >
            <Select
              classNamePrefix="select"
              label="Company"
              placeholder="Company"
              options={companies}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
            />
            <div className="grid gap-2 border-t border-teal-200 pt-3 dark:border-teal-800/60">
              <Checkbox
                label="Is Mobile Banking"
                type="checkbox"
                value={isMobileBanking}
                onChange={() => setIsMobileBanking(!isMobileBanking)}
                activeClass="outline-1 outline-teal-600 bg-teal-600"
              />
              <Checkbox
                label="Is Cash"
                type="checkbox"
                value={isCash}
                onChange={() => setIsCash(!isCash)}
                activeClass="outline-1 outline-teal-600 bg-teal-600"
              />
            </div>
          </section>
          <div className="grid min-w-0 gap-4">
            <section className="rounded-xl border border-slate-200 bg-transparent p-4 dark:border-slate-700">
              <h3 className="mb-3 text-sm font-semibold text-teal-800 dark:text-teal-300">
                Account details
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Textinput
                  label="Bank/MBank Name"
                  placeholder="Enter Bank/MBank Name"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  required
                />
                <Textinput
                  label="Account Holder"
                  placeholder="Enter Account Holder"
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  required
                />
                <Select
                  label="Account Type"
                  placeholder="Account Type"
                  options={[
                    {
                      label: "Cash",
                      value: "Cash",
                    },
                    {
                      label: "Savings Account",
                      value: "Savings Account",
                    },
                    {
                      label: "Current Account",
                      value: "Current Account",
                    },
                    { label: "Loan Account", value: "Loan Account" },
                  ]}
                  value={bankaAccountType}
                  onChange={(e) => setBankaAccountType(e.target.value)}
                />
                <Textinput
                  label="Opening Balance"
                  placeholder="Enter Opening Balance"
                  type="text"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                />
                <Textinput
                  label="Account/Mobile No"
                  placeholder="Enter Account No"
                  type="text"
                  value={accountNo}
                  onChange={(e) => setAccountNo(e.target.value)}
                  required
                />
                <Textinput
                  label="Contact No"
                  placeholder="Enter Contact No"
                  type="text"
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  required
                />
              </div>
            </section>
            {!isMobileBanking && (
              <section className="rounded-xl border border-slate-200 bg-transparent p-4 dark:border-slate-700">
                <h3 className="mb-3 text-sm font-semibold text-teal-800 dark:text-teal-300">
                  Branch details
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Textinput
                    label="Bank Short Name "
                    placeholder="Enter Bank Short Name"
                    type="text"
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                  />
                  <Textinput
                    label="Bank Branch"
                    placeholder="Enter Bank Branch"
                    type="text"
                    value={bankBranch}
                    onChange={(e) => setBankBranch(e.target.value)}
                  />
                  <Textinput
                    label="Bank Address"
                    placeholder="Enter Bank Address"
                    type="text"
                    value={bankAddress}
                    onChange={(e) => setBankAddress(e.target.value)}
                  />
                  <Textinput
                    label="Routing No"
                    placeholder="Enter Routing No"
                    type="text"
                    value={routingNo}
                    onChange={(e) => setRoutingNo(e.target.value)}
                  />
                </div>
              </section>
            )}
            <div className="rounded-xl border border-slate-200 bg-transparent p-4 dark:border-slate-700">
              <Textarea
                label="Note"
                placeholder="Note Details here"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </div>
        {success ? (
          <Alert label={success} className="alert-success my-2" />
        ) : null}
        {error ? (
          <Alert label={error} className="alert-danger my-2" />
        ) : null}

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          {onConfirm && (
            <Button
              className="border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          )}
          <Button
            className="rounded-lg bg-amber-500 font-semibold text-slate-950 hover:bg-amber-400 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800"
            type={onConfirm ? "button" : "submit"}
            onClick={onConfirm}
            isLoading={loading}
            disabled={Boolean(onConfirm) && loading}
          >
            {actionLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
