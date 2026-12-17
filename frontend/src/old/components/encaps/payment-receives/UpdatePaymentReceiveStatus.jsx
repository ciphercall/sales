import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Select from "@/old/components/ui/Select.jsx";
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/old/components/ui/StatusUpdateDialog.jsx";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService.js";
import permissions from "@/old/constant/permissions.js";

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

const UpdatePaymentReceiveStatus = ({ details, onSuccess, onOpen, label }) => {
  const [open, setOpen] = useState(false);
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

      console.log("response for update", data);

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
  }, [open, onOpen]);

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading}
      title="Update"
      label={label}
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            const selectedStatus = Number(e.target.value);

            if (selectedStatus === 3 && !canAuthorize) {
              toast.error(
                "You do not have permission to authorize this Payment Receive.",
              );
              return;
            }

            if (selectedStatus === 1 && !canFinalApprove) {
              toast.error(
                "You do not have permission to approve this Payment Receive.",
              );
              return;
            }

            if (selectedStatus === 1 && approvedDisabled) {
              toast.error(
                "You authorized this Payment Receive, so you cannot approve it.",
              );
              return;
            }

            setStatus(selectedStatus);
          }}
          options={statusOptions}
          className="my-4"
        />

        {approvedDisabled && (
          <p className="mt-1 text-sm font-medium text-red-500">
            You authorized this Payment Receive. Another user must approve it.
          </p>
        )}

        {error && (
          <Alert type="danger" className="mt-3">
            {error}
          </Alert>
        )}
      </form>
    </StatusUpdateModal>
  );
};

export default UpdatePaymentReceiveStatus;
