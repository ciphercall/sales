import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";

export default function SettlementPermission({ permission, children }) {
  const user = useSelector((state) => state.auth.user);
  const allowed = new AuthorizationService().canRender(
    [permission],
    user?.permissions || [],
  );
  return allowed ? (
    children
  ) : (
    <p role="alert" className="p-6">
      You do not have permission to access this settlement page.
    </p>
  );
}
