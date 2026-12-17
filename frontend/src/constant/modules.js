import permissions from "@/constant/permissions";

/**
 * Single source of truth for the "Demo Egg" tender / bid / message module.
 *
 * Pages, services and the router all read their routes, endpoints and
 * permission groups from here so nothing is hardcoded twice.
 *
 * NOTE: `permissionFor` is intentionally defensive - the permission keys are
 * owned by `@/constant/permissions` and may not exist yet while the module is
 * being rolled out, so every lookup is optional-chained instead of crashing
 * the bundle at module-load time.
 */
export const eggModule = {
  key: "egg",
  label: "Demo Egg",
  tenderLabel: "Egg Tender",
  dealerGroup: "Egg",
  bidLabel: "Egg Bid",
  messageLabel: "Egg Message",
  historyLabel: "Egg SMS History",
  endpoints: {
    options: "/api/v2/tender-options?module=egg",
    tenders: "/api/v2/egg-tenders",
    bids: "/api/v2/egg-bids",
    messages: "/api/v2/egg-sms-messages",
    history: "/api/v2/egg-sms-histories",
  },
  routes: {
    tenders: "egg-tenders",
    tenderCreate: "egg-tender-create",
    tenderEdit: "update-egg-tender",
    tenderBids: "egg-tenders",
    bids: "egg-bids",
    saleBids: "egg-sale-bids",
    messages: "egg-messages",
    smsHistory: "egg-sms-history",
  },
  permissions: {
    tender: permissions?.eggTender,
    bid: permissions?.eggBid,
    message: permissions?.eggMessage,
  },
};

/**
 * Resolves a single permission string, e.g.
 *   permissionFor("tender", "create") -> "eggTender.create"
 *
 * Returns "" (never undefined) when the permission group has not been added to
 * `@/constant/permissions` yet, so UI guards can simply check truthiness.
 *
 * @param {"tender"|"bid"|"message"} key      permission group inside the module
 * @param {string} action                     read / create / update / delete ...
 * @param {typeof eggModule} [source]         module definition (defaults to egg)
 * @returns {string}
 */
export function permissionFor(key, action, source = eggModule) {
  if (!key || !action) return "";

  const group = source?.permissions?.[key];

  if (!group || typeof group !== "object") return "";

  return group[action] || "";
}

export const activeModule = eggModule;

export default eggModule;
