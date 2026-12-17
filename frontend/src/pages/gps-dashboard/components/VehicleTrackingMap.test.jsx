import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  maps: [],
  markers: [],
  lines: [],
  popups: [],
  load: vi.fn(),
  t: (label, values = {}) =>
    label.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? key),
}));
vi.mock("../data/htmlMarker", () => ({ createHtmlMarker: () => MarkerMock }));
vi.mock("../useGpsTranslation", () => ({ default: () => state.t }));
vi.mock("../data/googleMapsLoader", async (original) => ({
  ...(await original()),
  loadGoogleMaps: state.load,
}));

const listener = (owner, event, callback) => {
  owner.events ||= {};
  owner.events[event] = callback;
  return {
    remove: vi.fn(() => {
      delete owner.events[event];
    }),
  };
};
class MapMock {
  constructor(element, options) {
    this.element = element;
    this.options = options;
    this.zoom = options.zoom;
    state.maps.push(this);
  }
  addListener(event, callback) {
    return listener(this, event, callback);
  }
  setCenter = vi.fn();
  setMapTypeId = vi.fn();
  setOptions = vi.fn();
  panTo = vi.fn();
  setZoom(value) {
    this.zoom = value;
    this.events?.zoom_changed?.();
  }
  getZoom() {
    return this.zoom;
  }
  fitBounds = vi.fn();
}
class InfoWindowMock {
  constructor() {
    state.popups.push(this);
  }
  addListener(event, callback) {
    return listener(this, event, callback);
  }
  setContent(node) {
    this.node = node;
  }
  setPosition = vi.fn();
  open() {
    document.body.append(this.node);
  }
  close() {
    this.node?.remove();
  }
}
class MarkerMock {
  constructor(options) {
    Object.assign(this, options);
    state.markers.push(this);
  }
  setMap(map) {
    this.map = map;
  }
  setPosition(position) {
    this.position = position;
  }
  addListener(event, callback) {
    return listener(this, event, callback);
  }
}
class PolylineMock {
  constructor(options) {
    Object.assign(this, options);
    state.lines.push(this);
  }
  addListener(event, callback) {
    return listener(this, event, callback);
  }
  setMap(map) {
    this.map = map;
  }
}
class BoundsMock {
  points = [];
  extend(point) {
    this.points.push(point);
  }
}
const api = {
  importLibrary: vi.fn(async (name) =>
    name === "maps"
      ? { Map: MapMock, InfoWindow: InfoWindowMock }
      : { Marker: MarkerMock },
  ),
  Polyline: PolylineMock,
  LatLngBounds: BoundsMock,
  SymbolPath: { FORWARD_CLOSED_ARROW: 1, CIRCLE: 0 },
  Point: class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
  },
  event: {
    addListenerOnce: (owner, name, callback) => listener(owner, name, callback),
    clearInstanceListeners: vi.fn(),
  },
};
const point = (id, latitude = 23.81, longitude = 90.41) => ({
  vehicleId: id,
  vehicleNo: `Truck ${id}`,
  latitude,
  longitude,
  recordedAt: "2026-10-01T10:00:00Z",
  speed: 12,
  fuelLevel: null,
});
let VehicleTrackingMap;
beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-browser-key");
  state.maps = [];
  state.markers = [];
  state.lines = [];
  state.popups = [];
  state.load.mockReset().mockResolvedValue(api);
  ({ default: VehicleTrackingMap } = await import("./VehicleTrackingMap"));
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
const ready = () =>
  waitFor(() => expect(screen.queryByText("Loading map…")).toBeNull());

it("uses only the browser key, focuses a selected vehicle and cleans up markers", async () => {
  const a = point(1),
    b = point(2, 24, 91);
  const view = render(<VehicleTrackingMap points={[a, b]} focusPoints={[b]} />);
  await ready();
  expect(state.maps[0].options).toMatchObject({
    gestureHandling: "greedy",
    fullscreenControl: true,
  });
  await waitFor(() =>
    expect(state.maps[0].setCenter).toHaveBeenCalledWith({ lat: 24, lng: 91 }),
  );
  expect(state.markers.filter((marker) => marker.map)).toHaveLength(2);
  const markers = [...state.markers];
  view.unmount();
  expect(markers.every((marker) => marker.map === null)).toBe(true);
});

it("groups nearby vehicles, safely renders labels and separates groups on zoom", async () => {
  const a = { ...point(1), vehicleNo: "<img src=x onerror=alert(1)>" },
    b = point(2, 23.81, 90.42);
  render(<VehicleTrackingMap points={[a, b]} />);
  await ready();
  await waitFor(() =>
    expect(state.markers.filter((marker) => marker.map).length).toBeGreaterThan(
      0,
    ),
  );
  act(() => state.maps[0].setZoom(7));
  const grouped = state.markers.filter((marker) => marker.map);
  expect(grouped).toHaveLength(1);
  expect(grouped[0].content.textContent).toContain(a.vehicleNo);
  expect(grouped[0].content.querySelector("svg")).not.toBeNull();
  act(() => grouped[0].events.click());
  expect(screen.getByText("2 vehicles nearby")).toBeTruthy();
  expect(screen.getByText(a.vehicleNo)).toBeTruthy();
  act(() => state.maps[0].setZoom(16));
  expect(state.markers.filter((marker) => marker.map)).toHaveLength(2);
});

it("draws history and retains fuel estimation when live fuel levels are null", async () => {
  const a = point(1),
    b = { ...point(1, 23.82, 90.42), recordedAt: "2026-10-01T11:00:00Z" };
  const view = render(
    <VehicleTrackingMap points={[b, a]} historyMode vehicleNo="Truck 1" />,
  );
  await ready();
  expect(state.lines).toHaveLength(1);
  expect(state.lines[0].path).toEqual([
    { lat: a.latitude, lng: a.longitude },
    { lat: b.latitude, lng: b.longitude },
  ]);
  const end = state.markers.find((marker) => marker.title.endsWith("End"));
  act(() => end.events.click());
  expect(screen.getByText("Route summary")).toBeTruthy();
  expect(screen.getByText(/Estimated fuel used:/)).toBeTruthy();
  expect(screen.queryByText(/Fuel at start:/)).toBeNull();
  view.rerender(<VehicleTrackingMap points={[a]} historyMode />);
  expect(state.lines[0].map).toBeNull();
  expect(
    state.markers.filter((marker) => marker.map && marker.events?.click),
  ).toHaveLength(1);
});

it("loads the configured map when no environment key is supplied", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "");
  render(<VehicleTrackingMap points={[]} />);
  await ready();
  expect(state.load).toHaveBeenCalledTimes(1);
  expect(state.load.mock.calls[0][0]).toEqual(expect.any(String));
  expect(state.load.mock.calls[0][0].length).toBeGreaterThan(0);
});

it("retries a failed load and shows later Google authorization errors", async () => {
  state.load.mockRejectedValueOnce(new Error("Network failed"));
  render(<VehicleTrackingMap points={[]} />);
  await screen.findByRole("button", { name: "Retry" });
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await ready();
  expect(state.load).toHaveBeenCalledTimes(2);
  act(() => window.dispatchEvent(new Event("gps:google-maps-auth-error")));
  expect(screen.getByRole("alert")).toHaveTextContent("access was denied");
});
