import permissions from "@/constant/permissions.js";
export const actions = [
  {
    name: "edit",
    icon: "heroicons:pencil-square",
    value: "edit",
    permission: permissions.exSettle.create,
  },
  {
    name: "status",
    labelKey: "settlements.status_action",
    icon: "heroicons:pencil-square",
    value: "status",
    permission: permissions.exSettle.status,
  },
  {
    name: "view",
    labelKey: "settlements.view",
    icon: "heroicons-outline:eye",
    value: "view",
    permission: permissions.exSettle.read,
  },
  {
    name: "delete",
    labelKey: "settlements.delete",
    icon: "heroicons-outline:trash",
    value: "delete",
    permission: permissions.exSettle.delete,
  },
];
