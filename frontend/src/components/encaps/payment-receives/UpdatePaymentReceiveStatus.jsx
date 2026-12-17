import "@/pages/pay-receive-info/PaymentReceiveGlow.css";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";
import permissions from "@/constant/permissions";

const getPermissionNames = (permissionSource) => {
  if (Array.isArray(permissionSource)) {
    return permissionSource
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        return item?.name || item?.permission || item?.slug || item?.key;
      })
      .filter(Boolean);
  }

  if (permissionSource && typeof permissionSource === "object") {
    return Object.entries(permissionSource)
      .filter(([, value]) => Boolean(value))
      .map(([key]) => key);
  }

  return [];
};

const UpdatePaymentReceiveStatus = ({
  details,
  onSuccess,
  onOpen,
  label,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;
  const [status, setStatus] = useState("");

  const auth = useSelector((state) => state.auth);
  const { user } = auth;

  const currentUserId = user?.id;
  const isSuperAdmin = Number(user?.isSuperAdmin ?? 0) === 1;

  const permissionSource =
    auth?.permissions || user?.permissions || user?.role?.permissions || [];

  const permissionNames = getPermissionNames(permissionSource);

  const hasPermission = (permissionName) => {
    if (!permissionName) {
      return false;
    }

    return permissionNames.includes(permissionName);
  };

  /*
  |--------------------------------------------------------------------------
  | Super Admin access
  |--------------------------------------------------------------------------
  | Super Admin all option show
  */
  const hasFullStatusAccess = isSuperAdmin;
  /*
  |--------------------------------------------------------------------------
  | Dropdown option permissions
  |--------------------------------------------------------------------------
  */
  // Authorized option-এর permission
  const canAuthorize =
    hasFullStatusAccess || hasPermission(permissions.prInfo.authorized);

  // Approved option-এর জন্য আলাদা permission
  const canFinalApprove =
    hasFullStatusAccess || hasPermission(permissions.prInfo.finalApproved);

  /*
  |--------------------------------------------------------------------------
  | Self-approval protection
  |--------------------------------------------------------------------------
  */
  const approvedDisabled =
    canFinalApprove &&
    !hasFullStatusAccess &&
    details?.authBy !== null &&
    details?.authBy !== undefined &&
    currentUserId !== null &&
    currentUserId !== undefined &&
    Number(details.authBy) === Number(currentUserId);

  /*
  |--------------------------------------------------------------------------
  | Permission-based status options
  |--------------------------------------------------------------------------
  */
  const statusOptions = [
    {
      label: "Pending",
      value: 0,
    },

    ...(canAuthorize
      ? [
          {
            label: "Authorized",
            value: 3,
          },
        ]
      : []),

    ...(canFinalApprove
      ? [
          {
            label: approvedDisabled
              ? "Approved — Not allowed for authorizer"
              : "Approved",
            value: 1,
            disabled: approvedDisabled,
          },
        ]
      : []),

    {
      label: "Rejected",
      value: 2,
    },
  ];

  useEffect(() => {
    if (details) {
      setStatus(details.status ?? "");
    }
  }, [details]);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    if (loading || !details?.id || status === "") return;
    const selectedStatus = Number(status);

    /*
    |--------------------------------------------------------------------------
    | Authorized permission check
    |--------------------------------------------------------------------------
    */
    if (selectedStatus === 3 && !canAuthorize) {
      const message =
        "You do not have permission to authorize this Payment Receive.";

      setError(message);
      toast.error(message);
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Final Approved permission check
    |--------------------------------------------------------------------------
    */
    if (selectedStatus === 1 && !canFinalApprove) {
      const message =
        "You do not have permission to approve this Payment Receive.";

      setError(message);
      toast.error(message);
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Self-approval protection
    |--------------------------------------------------------------------------
    */
    if (selectedStatus === 1 && approvedDisabled) {
      const message =
        "You authorized this Payment Receive, so you cannot approve it.";

      setError(message);
      toast.error(message);
      return;
    }

    setLoading(true);

    try {
      setError("");
      setValMsgs({});

      const svc = new PaymentReceiveInfoService();

      const data = await svc.updateStatus(details?.id, selectedStatus);

      setOpen(false);

      const message = data?.message || "Status updated successfully";

      if (onSuccess) {
        await onSuccess();
      }

      toast.success(message);
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Something went wrong!";

      setError(message);
      setValMsgs(err?.response?.data?.errors || {});

      toast.error(message);
      console.log(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open && onOpen) {
      onOpen();
    }
  }, [open]);

  const close = () => {
    if (!loading) setOpen(false);
  };
  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          aria-label="Change payment receive status"
          onClick={() => setOpen(true)}
        >
          <StatusBadge status={label} />
        </button>
      )}
      <Modal
        activeModal={open}
        onClose={close}
        centered
        title="Update Payment Receive Status"
        className="payment-receive-glow-modal max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
        themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        labelClass="hidden"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm();
          }}
        >
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-600">
            <div>
              <p className="font-semibold">
                {details?.voucherNo || `Payment Receive #${details?.id || ""}`}
              </p>
              <p className="mt-2 text-sm">Amount: {details?.amount ?? "—"}</p>
            </div>
            <StatusBadge status={label} />
          </div>
          <fieldset
            disabled={loading || !details}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
          >
            <legend className="px-2 text-sm font-semibold">
              Select Status
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {statusOptions.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-center gap-3 rounded-lg border p-3 ${Number(status) === option.value ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30" : "border-slate-200 dark:border-slate-600"} ${option.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="radio"
                    name="payment_receive_status"
                    value={option.value}
                    checked={status !== "" && Number(status) === option.value}
                    disabled={option.disabled}
                    onChange={() => setStatus(option.value)}
                  />
                  <StatusBadge
                    status={option.value === 1 ? "Approved" : option.label}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          {approvedDisabled && (
            <p className="mt-3 text-sm text-red-500">
              You authorized this Payment Receive. Another user must approve it.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-danger-500">
              {error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              disabled={loading}
              onClick={close}
              className="btn btn-sm border border-slate-300 dark:border-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !details?.id || status === ""}
              className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
export default UpdatePaymentReceiveStatus;
