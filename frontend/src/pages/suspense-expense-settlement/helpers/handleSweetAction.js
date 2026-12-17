import Swal from "sweetalert2";
import i18n from "@/pages/suspense-expense-settlement/labels.js";
export const handleSweetAction = async ({
  value,
  service,
  data,
  id,
  onSuccess,
}) => {
  if (value === "delete") {
    const result = await Swal.fire({
      title: i18n.t("commonConfirm.are_you_sure"),
      text: i18n.t("commonConfirm.cannot_revert"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: i18n.t("commonConfirm.confirm_delete"),
      cancelButtonText: i18n.t("commonConfirm.cancel"),
    });
    if (result.isConfirmed) {
      try {
        const targetId = id || data?.id;
        await service.delete(targetId);
        await Swal.fire(
          i18n.t("commonConfirm.deleted"),
          i18n.t("commonConfirm.deleted_message"),
          "success",
        );
        if (onSuccess)
          onSuccess({
            id: targetId,
          });
      } catch (err) {
        console.error("Failed to delete:", err);
        await Swal.fire(
          i18n.t("commonConfirm.error"),
          err?.response?.data?.message ||
            Object.values(err?.response?.data?.errors || {})
              .flat()
              .find(Boolean) ||
            i18n.t("commonConfirm.delete_error"),
          "error",
        );
      }
    }
  }
};
