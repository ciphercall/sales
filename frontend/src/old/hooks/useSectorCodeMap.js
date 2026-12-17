import { useCallback, useEffect, useMemo, useState } from "react";
import SectorService, {
  buildSectorCodeMap,
  normalizeSectorList,
  sectorLabel,
  sectorNameOf,
  toSectorCode,
  toSectorId,
} from "@/services/SectorService.js";

/**
 * Loads the sector list once and exposes lookups for the canonical
 * cross-project `sectorCode`.
 *
 * Use it on pages whose rows only carry a `sectorId` / sector name, so the
 * code can be resolved without inventing one:
 *
 *   const { codeFor, labelFor } = useSectorCodeMap();
 *   codeFor(row?.sectorId)      // 501 | null
 *   labelFor(row?.sector)       // "Savar (501)" | "Savar" | "—"
 */
const useSectorCodeMap = ({ autoLoad = true } = {}) => {
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(!!autoLoad);

  useEffect(() => {
    if (!autoLoad) return undefined;

    let active = true;

    const load = async () => {
      const svc = new SectorService();
      let list = [];

      try {
        list = await svc.getSecList();
      } catch (err) {
        console.log(err);
      }

      if (!Array.isArray(list) || list.length === 0) {
        try {
          list = await svc.getAll();
        } catch (err) {
          console.log(err);
        }
      }

      if (!active) return;

      setSectors(normalizeSectorList(list || []));
      setLoading(false);
    };

    load();

    return () => {
      active = false;
    };
  }, [autoLoad]);

  // Map<"sectorId", sectorCode> — the canonical lookup for name-only rows.
  const byId = useMemo(() => buildSectorCodeMap(sectors), [sectors]);

  const sectorById = useMemo(() => {
    const map = new Map();

    sectors.forEach((row) => {
      const id = toSectorId(row);

      if (id === null) return;

      map.set(String(id), row);
    });

    return map;
  }, [sectors]);

  const codeFor = useCallback(
    (idOrSector) => {
      const direct = toSectorCode(idOrSector);

      if (direct !== null) return direct;

      const id = toSectorId(idOrSector);

      if (id === null) return null;

      return byId.get(String(id)) ?? null;
    },
    [byId],
  );

  const labelFor = useCallback(
    (idOrSector, fallback = "—") => {
      const id = toSectorId(idOrSector);
      const resolved = id === null ? null : sectorById.get(String(id));

      const name = sectorNameOf(idOrSector) || sectorNameOf(resolved);
      const code = codeFor(idOrSector);

      if (name && code !== null) return `${name} (${code})`;
      if (name) return name;
      if (code !== null) return String(code);

      return sectorLabel(resolved, fallback);
    },
    [codeFor, sectorById],
  );

  return { sectors, byId, codeFor, labelFor, loading };
};

export default useSectorCodeMap;
