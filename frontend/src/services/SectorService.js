import ServiceBase from "./ServiceBase";

// ---------------------------------------------------------------------------
// Sector code helpers (shared by every sector-related surface)
//
// `sectorCode` is the canonical cross-project integer identifier owned by the
// HRM backend / sync. These helpers only *read* it, tolerate `null`/string
// values coming from older payloads and never derive it from the local row id.
// ---------------------------------------------------------------------------

// Keys that may carry the canonical code in different API payload shapes.
const SECTOR_CODE_KEYS = [
  "sectorCode",
  "sector_code",
  "secCode",
  "sec_code",
  "runningSectorCode",
];

const SECTOR_NAME_KEYS = [
  "name",
  "sectorName",
  "sector_name",
  "secName",
  "sec_name",
];

const SECTOR_ID_KEYS = [
  "sectorId",
  "sector_id",
  "salesPointId",
  "sales_point_id",
];

const firstFilled = (source, keys) => {
  if (!source || typeof source !== "object") return undefined;

  for (const key of keys) {
    const value = source[key];

    if (value !== null && value !== undefined && value !== "") {
      return value;
    }
  }

  return undefined;
};

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === "") return null;

  const numeric = Number(value);

  return Number.isFinite(numeric) ? numeric : null;
};

/**
 * Resolve the canonical sector code from a sector row, a nested `sector`
 * object or a raw value. Returns `null` when no code is available.
 */
export const toSectorCode = (value) => {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value !== "object") return toNumberOrNull(value);

  const direct = firstFilled(value, SECTOR_CODE_KEYS);

  if (direct !== undefined) return toNumberOrNull(direct);

  const nested = value?.sector;

  if (nested && typeof nested === "object") {
    const nestedCode = firstFilled(nested, SECTOR_CODE_KEYS);

    if (nestedCode !== undefined) return toNumberOrNull(nestedCode);
  }

  return null;
};

/**
 * Resolve a sector id from a sector row or a transaction row carrying a
 * `sectorId` (or nested `sector.id`). The row's own `id` is only treated as a
 * sector id when the object clearly is a sector row, so a transaction id can
 * never be mistaken for a sector id. Returns `null` when unavailable.
 */
export const toSectorId = (value) => {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value !== "object") return toNumberOrNull(value);

  const direct = firstFilled(value, SECTOR_ID_KEYS);

  if (direct !== undefined) return toNumberOrNull(direct);

  const nested = value?.sector;

  if (nested && typeof nested === "object") {
    const nestedId =
      firstFilled(nested, SECTOR_ID_KEYS) ?? firstFilled(nested, ["id"]);

    if (nestedId !== undefined) return toNumberOrNull(nestedId);
  }

  const looksLikeSectorRow =
    sectorNameOf(value) !== "" ||
    value?.isSalesPoint !== undefined ||
    value?.isFarm !== undefined ||
    value?.sectorType !== undefined;

  return looksLikeSectorRow ? toNumberOrNull(value?.id) : null;
};

/** Resolve the display name of a sector row (never fabricates a name). */
export const sectorNameOf = (sector) => {
  if (!sector) return "";

  if (typeof sector === "string") return sector;

  const direct = firstFilled(sector, SECTOR_NAME_KEYS);

  if (typeof direct === "string") return direct;

  const nested = sector?.sector;

  if (typeof nested === "string") return nested;

  if (nested && typeof nested === "object") {
    const nestedName = firstFilled(nested, SECTOR_NAME_KEYS);

    if (typeof nestedName === "string") return nestedName;
  }

  return "";
};

/** Code for display: `—` (or the given fallback) when unavailable. */
export const formatSectorCode = (sector, fallback = "—") => {
  const code = toSectorCode(sector);

  return code === null ? fallback : String(code);
};

/**
 * Canonical label used in option lists, table cells and print headers:
 * `Name (code)` when both parts exist, otherwise whichever part is known.
 */
export const sectorLabel = (sector, fallback = "—") => {
  const name = sectorNameOf(sector);
  const code = toSectorCode(sector);

  if (name && code !== null) return `${name} (${code})`;
  if (name) return name;
  if (code !== null) return String(code);

  return fallback;
};


export const normalizeSectorFlag = (value) => {
  return (
    value === 1 ||
    value === "1" ||
    value === true ||
    value === "true"
  ) ? 1 : 0;
};

/**
 * Normalise a sector payload so `sectorCode` is always a flat, numeric field
 * (or `null`). Keeps every original field untouched.
 */

// export const normalizeSector = (sector) => {
//   if (!sector || typeof sector !== "object") return sector;

//   return { ...sector, sectorCode: toSectorCode(sector) };
// };

export const normalizeSector = (sector) => {
  if (!sector || typeof sector !== "object") return sector;

  return {
    ...sector,

    sectorCode: toSectorCode(sector),

    ...(sector.isFarm !== undefined && {
      isFarm: normalizeSectorFlag(sector.isFarm),
    }),

    ...(sector.isSalesPoint !== undefined && {
      isSalesPoint: normalizeSectorFlag(sector.isSalesPoint),
    }),
  };
};

export const normalizeSectorList = (list) =>
  Array.isArray(list) ? list.map((item) => normalizeSector(item)) : [];

/**
 * Build a `Map<"sectorId", sectorCode>` from a sector list. Used to resolve
 * the code for rows that only carry a sector id/name.
 */
export const buildSectorCodeMap = (list = []) => {
  const map = new Map();

  (Array.isArray(list) ? list : []).forEach((row) => {
    const id = toSectorId(row);

    if (id === null) return;

    map.set(String(id), toSectorCode(row));
  });

  return map;
};

class SectorService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/sectors`;
      const res = await this.axios.get(url);

      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }

  // async getSalesPoints() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/sectors`;
  //     const res = await this.axios.get(url);

  //     // Filter the data to include only sales points
  //     const salesPoints =
  //       res?.data?.data?.filter((sector) => sector.isSalesPoint === 1) || [];

  //     return normalizeSectorList(salesPoints);
  //   } catch (err) {
  //     throw err;
  //   }
  // }


  async getSalesPoints() {
  try {
    const url = `${this.baseURL}/api/v2/sectors`;
    const res = await this.axios.get(url);

    const salesPoints =
      res?.data?.data?.filter(
        (sector) =>
          normalizeSectorFlag(sector.isSalesPoint) === 1
      ) || [];

    return normalizeSectorList(salesPoints);
  } catch (err) {
    throw err;
  }
}

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/sectors/${id}`;
      const res = await this.axios.get(url);

      return normalizeSector(res?.data?.data);
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/sectors`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/sectors/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/sectors/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/sec/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = normalizeSectorList(await this.getAll());
      const optionList = list?.map((item) => ({
        value: item?.id,
        label: sectorLabel(item),
        // Keep the canonical code on the option so callers can render it
        // separately (filters, chips, print headers).
        code: item?.sectorCode ?? null,
        sectorCode: item?.sectorCode ?? null,
      }));

      return optionList;
    } catch (err) {
      console.log(err);
    }
  }

  async getSecList() {
    try {
      const url = `${this.baseURL}/api/v2/getsectorlisturl`;
      const res = await this.axios.get(url);
      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }

  async getMealProviders() {
    try {
      const url = `${this.baseURL}/api/v2/getsectorlisturl?mealProvider=1`;
      const res = await this.axios.get(url);
      const list = res?.data?.data || [];

      const optList = list?.map((item) => ({
        value: item?.id,
        label: sectorLabel({ ...item, name: item?.messName || item?.name }),
        code: toSectorCode(item),
      }));

      return optList;
    } catch (err) {
      throw err;
    }
  }

  async getSalesPointList() {
    try {
      const url = `${this.baseURL}/api/v2/get-sales-point`;
      const res = await this.axios.get(url);
      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }
  async getFarmList() {
    try {
      const url = `${this.baseURL}/api/v2/get-farm-list`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getSectorFilterList() {
    try {
      const url = `${this.baseURL}/api/v2/getSectorFilterList`;
      const res = await this.axios.get(url);
      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }

  async getFarmFilterList() {
    try {
      const url = `${this.baseURL}/api/v2/get-farm-filter`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getSalesPointFilterList() {
    try {
      const url = `${this.baseURL}/api/v2/get-sales-point-filter`;
      const res = await this.axios.get(url);
      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }

  async getSectorTypeFilterList() {
    try {
      const url = `${this.baseURL}/api/v2/get-sec-type-filter`;
      const res = await this.axios.get(url);
      return normalizeSectorList(res?.data?.data || []);
    } catch (err) {
      throw err;
    }
  }
}

export default SectorService;
