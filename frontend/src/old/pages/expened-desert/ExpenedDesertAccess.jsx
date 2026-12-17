import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService.js";
import permissions from "@/old/constant/permissions.js";

export default function ExpenedDesertAccess({ action, children }) {
  const { user } = useSelector((state) => state.auth);
  const allowed = new AuthorizationService().canRender(
    [permissions.expenedDesert[action]],
    user?.permissions || [],
  );

  if (!allowed) {
    return (
      <p role="alert" className="p-6">
        You do not have permission to access Expenditure.
      </p>
    );
  }

  return children;
}
