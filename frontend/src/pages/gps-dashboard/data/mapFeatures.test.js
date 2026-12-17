import { expect, it } from "vitest";
import { googleMapsLink, parseCoordinates, routeGeoJson } from "./mapFeatures";

it("validates coordinates without silently accepting blank or malformed input", () => {
  expect(parseCoordinates("23.81, 90.41")).toEqual({
    latitude: 23.81,
    longitude: 90.41,
  });
  expect(parseCoordinates("-23.81, +90.41")).toEqual({
    latitude: -23.81,
    longitude: 90.41,
  });
  for (const value of [
    "",
    " , ",
    "91,90",
    "23,181",
    "23,90,1",
    "Dhaka",
    "1e3,2",
    "23x,90",
  ])
    expect(parseCoordinates(value)).toBeNull();
});

it("uses supported Google Maps URLs for location, directions and Street View", () => {
  const point = { latitude: 23.81, longitude: 90.41 };
  const directions = new URL(googleMapsLink(point, "directions"));
  expect(directions.searchParams.get("destination")).toBe("23.81,90.41");
  expect(directions.searchParams.get("api")).toBe("1");
  expect(
    new URL(googleMapsLink(point, "streetview")).searchParams.get("viewpoint"),
  ).toBe("23.81,90.41");
  expect(googleMapsLink({ latitude: 100, longitude: 1 })).toBeNull();
});

it("exports chronological GPS points with longitude first and separates UTC days", () => {
  const points = [
    { latitude: 23.9, longitude: 90.5, recordedAt: "2026-10-03T00:00:00Z" },
    { latitude: 23.82, longitude: 90.42, recordedAt: "2026-10-01T10:00:00Z" },
    { latitude: 23.81, longitude: 90.41, recordedAt: "2026-10-01T09:00:00Z" },
    { latitude: null, longitude: null, recordedAt: "2026-10-01T11:00:00Z" },
  ];
  const result = routeGeoJson(points, "Truck 1");
  expect(result.features).toHaveLength(2);
  expect(result.features[0].geometry).toEqual({
    type: "LineString",
    coordinates: [
      [90.41, 23.81],
      [90.42, 23.82],
    ],
  });
  expect(result.features[1].geometry).toEqual({
    type: "Point",
    coordinates: [90.5, 23.9],
  });
  expect(result.features[0].properties.vehicleNo).toBe("Truck 1");
  expect(routeGeoJson([]).features).toEqual([]);
});
