import RoleService from "@/services/RoleService";
import PermissionService from "@/services/PermissionService";
import { useEffect, useState } from "react";

const PermissionsList = ({ permissions }) => {
  const [permissionMap, setPermissionMap] = useState(null);

  function init(permissions = []) {
    const svc = new PermissionService();
    const map = svc.groupByKey(permissions);
    setPermissionMap(map);
  }

  useEffect(() => {
    init(permissions);
  }, [permissions]);

  return (
    <div className="grid grid-cols-1 gap-2 px-4 md:grid-cols-3 lg:grid-cols-6">
      {permissionMap &&
        new PermissionService().mapToArray(permissionMap)?.map((item) => (
          <div className="flex w-[1/2] flex-col">
            <h6 className="my-2 capitalize" style={{ fontSize: "medium" }}>
              {item?.header}
            </h6>

            <div className="ps-2">
              {item?.actions?.map((action) => (
                <p className="capitalize" style={{ fontSize: "smaller" }}>
                  {action?.label}
                </p>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
};

export default PermissionsList;
