/**
 * Dealer Group helpers for the Egg Tender form.
 *
 * The dealer group is a UI-only cascade filter: it narrows the dealer picker and
 * prunes the already selected dealer ids, but it never reaches the tender
 * payload. Every helper is dependency-free, defensive about missing strings and
 * never mutates its input, so the form can keep memoizing on option identity.
 */

const asText = (value) =>
  value === null || value === undefined ? "" : String(value).trim();

// Deterministic, locale independent order so the group list never shuffles
// between browsers.
const compareGroupOptions = (left, right) => {
  const a = left.value.toLowerCase();
  const b = right.value.toLowerCase();
  if (a === b) return 0;
  return a < b ? -1 : 1;
};

/**
 * Unique dealer groups as `[{ value, label }]`: trimmed, alphabetically sorted
 * and deduped case-insensitively (the first display casing wins).
 */
export function normalizeDealerGroups(dealers) {
  const seen = new Map();

  (Array.isArray(dealers) ? dealers : []).forEach((dealer) => {
    const value = asText(dealer?.dealerGroup);
    if (!value) return;

    const key = value.toLowerCase();
    if (!seen.has(key)) seen.set(key, value);
  });

  return [...seen.values()]
    .map((value) => ({ value, label: value }))
    .sort(compareGroupOptions);
}

/**
 * `""` returns every dealer, otherwise only the trimmed group matches. The
 * comparison is case-insensitive because the group list itself is deduped
 * case-insensitively (first display casing wins).
 */
export function filterDealersByGroup(dealers, group) {
  const list = Array.isArray(dealers) ? dealers : [];
  const needle = asText(group).toLowerCase();
  if (!needle) return list;

  return list.filter(
    (dealer) => asText(dealer?.dealerGroup).toLowerCase() === needle,
  );
}

/**
 * `""` leaves the ids untouched; a concrete group keeps only the ids whose
 * dealer is still in the filtered set. The same array reference comes back when
 * nothing was dropped so callers can skip a no-op state update.
 */
export function pruneDealerIdsByGroup(ids, dealers, group) {
  const needle = asText(group);
  if (!needle || !Array.isArray(ids)) return ids;

  const allowed = new Set(
    filterDealersByGroup(dealers, needle).map((dealer) =>
      String(dealer?.value),
    ),
  );
  const next = ids.filter((id) => allowed.has(String(id)));

  return next.length === ids.length ? ids : next;
}
