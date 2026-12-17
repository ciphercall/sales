import React, { useCallback } from "react";
import { Link, Route, useLocation, useNavigate } from "react-router-dom";

const legacyPrefix = "/old-accounts/";
const oldPaymentList = "/old-pr-infos";
const printPrefix = "/_print/";

export function accountsRoutes(
  path,
  element,
  legacyElement,
  includeOldPaymentList = false,
) {
  const routes = [
    <Route key={path} path={path} element={element} />,
    <Route
      key={`old-accounts/${path}`}
      path={`old-accounts/${path}`}
      element={legacyElement}
    />,
  ];
  if (includeOldPaymentList) {
    const paymentPath = `old-pr-infos/${path}`;
    routes.push(
      <Route key={paymentPath} path={paymentPath} element={element} />,
    );
  }
  return routes;
}

function useAccountsDestination() {
  const { pathname } = useLocation();
  const screenPath = pathname.startsWith(printPrefix)
    ? pathname.slice(printPrefix.length - 1)
    : pathname;
  const isLegacy = screenPath.startsWith(legacyPrefix);
  const isOldPayment =
    screenPath === oldPaymentList ||
    screenPath.startsWith(`${oldPaymentList}/`);

  return useCallback(
    (to) => {
      if (
        (!isLegacy && !isOldPayment) ||
        typeof to !== "string" ||
        !/^\/(?!\/)/.test(to)
      ) {
        return to;
      }

      if (isOldPayment && to === "/pr-infos") return oldPaymentList;

      const prefix = isLegacy ? legacyPrefix : `${oldPaymentList}/`;
      if (to.startsWith(printPrefix)) {
        return `${printPrefix}${prefix.slice(1)}${to.slice(printPrefix.length)}`;
      }

      return `${prefix}${to.slice(1)}`;
    },
    [isLegacy, isOldPayment],
  );
}

export function AccountsLink({ to, ...props }) {
  const destination = useAccountsDestination();
  return <Link {...props} to={destination(to)} />;
}

export function useAccountsNavigate() {
  const navigate = useNavigate();
  const destination = useAccountsDestination();
  return useCallback(
    (to, options) => navigate(destination(to), options),
    [destination, navigate],
  );
}
