import gpsClient from "./gpsClient";

class VtsFinder {
  // Send the login token to Laravel; Laravel holds the private Finder token.
  axios = gpsClient;
  endpoints = {
    getVhicle: "/api/v2/finder/vehicles",
    getVHistroy: "/api/v2/finder/vehicles/data",
    getLiveLocation: "/api/v2/finder/vehicles/location",
  };

  async getVhicle(params = {}, { signal } = {}) {
    const url = this.endpoints.getVhicle;
    if (!url) throw new Error("VtsFinder getVhicle API URL is not configured.");

    const res = await this.axios.get(url, { params, signal });
    if (!Array.isArray(res.data?.data)) {
      throw new Error("Finder returned an unexpected vehicle list.");
    }
    return res.data.data.map((vehicle) => ({
      vehicleId: vehicle.asset_id,
      vehicleNo: vehicle.asset_name,
    }));
  }

  async getVHistroy({ asset_id, start_time, end_time } = {}, { signal } = {}) {
    const url = this.endpoints.getVHistroy;
    if (!url)
      throw new Error("VtsFinder getVHistroy API URL is not configured.");

    const res = await this.axios.post(
      url,
      { asset_id, start_time, end_time },
      { signal },
    );
    if (!Array.isArray(res.data?.data)) {
      throw new Error("Finder returned an unexpected history response.");
    }
    return res.data.data
      .map((item) => ({
        vehicleId: res.data.asset_id ?? asset_id,
        longitude:
          item.location?.type === "Point"
            ? item.location.coordinates?.[0]
            : null,
        latitude:
          item.location?.type === "Point"
            ? item.location.coordinates?.[1]
            : null,
        recordedAt: item.timestamp,
        speed: item.speed,
        moving: typeof item.moving === "boolean" ? item.moving : null,
        battery: typeof item.battery === "boolean" ? item.battery : null,
        ignition: typeof item.ignition === "boolean" ? item.ignition : null,
        fuelLevel: item.fuel_level ?? item.fuelLevel ?? item.fuel ?? null,
        odometer: item.odometer ?? item.odometer_km ?? null,
      }))
      .filter((point) => Number.isFinite(Date.parse(point.recordedAt)))
      .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  }

  async getLiveLocation(assetIds = [], { signal } = {}) {
    if (!assetIds.length) return [];
    const url = this.endpoints.getLiveLocation;
    if (!url)
      throw new Error("VtsFinder getLiveLocation API URL is not configured.");

    const res = await this.axios.post(url, { asset_ids: assetIds }, { signal });
    if (!Array.isArray(res.data?.data)) {
      throw new Error("Finder returned an unexpected location response.");
    }
    return res.data.data.map((item) => ({
      vehicleId: item.asset_id,
      // Finder returns GeoJSON Point coordinates in longitude, latitude order.
      longitude:
        item.location?.type === "Point" ? item.location.coordinates?.[0] : null,
      latitude:
        item.location?.type === "Point" ? item.location.coordinates?.[1] : null,
      recordedAt: item.timestamp,
      speed: item.speed,
      moving: typeof item.moving === "boolean" ? item.moving : null,
      battery: typeof item.battery === "boolean" ? item.battery : null,
      ignition: typeof item.ignition === "boolean" ? item.ignition : null,
      fuelLevel: item.fuel_level ?? item.fuelLevel ?? item.fuel ?? null,
      odometer: item.odometer ?? item.odometer_km ?? null,
    }));
  }
}

export default new VtsFinder();
