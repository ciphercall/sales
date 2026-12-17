import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import GoogleMapTools from "./GoogleMapTools";

const t = vi.hoisted(() => (label) => label);
vi.mock("../useGpsTranslation", () => ({ default: () => t }));
const created = { layers: [], lines: [], markers: [] };
class Layer {
  constructor() {
    this.setMap = vi.fn();
    created.layers.push(this);
  }
}
class Polyline {
  constructor(options) {
    Object.assign(this, options);
    this.setMap = vi.fn();
    created.lines.push(this);
  }
}
class Marker {
  constructor(options) {
    Object.assign(this, options);
    created.markers.push(this);
  }
  setMap(map) {
    this.map = map;
  }
  setPosition(position) {
    this.position = position;
  }
}
const points = [
  {
    vehicleId: 1,
    vehicleNo: "Truck 1",
    latitude: 23.81,
    longitude: 90.41,
    recordedAt: "2026-10-01T09:00:00Z",
    speed: 12,
  },
  {
    vehicleId: 1,
    vehicleNo: "Truck 1",
    latitude: 23.82,
    longitude: 90.42,
    recordedAt: "2026-10-01T10:00:00Z",
    speed: 20,
  },
];
let runtime, callbacks;
beforeEach(() => {
  created.layers = [];
  created.lines = [];
  created.markers = [];
  callbacks = {};
  runtime = {
    map: {
      setMapTypeId: vi.fn(),
      setOptions: vi.fn(),
      setZoom: vi.fn(),
      panTo: vi.fn(),
      addListener: vi.fn((name, callback) => {
        callbacks[name] = callback;
        return { remove: vi.fn(() => delete callbacks[name]) };
      }),
    },
    maps: {
      TrafficLayer: Layer,
      TransitLayer: Layer,
      BicyclingLayer: Layer,
      Polyline,
      Circle: Layer,
      SymbolPath: { CIRCLE: 0 },
    },
    HtmlMarker: Marker,
  };
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const renderTools = (content) => {
  const result = render(content);
  result.container.querySelector("details").open = true;
  return result;
};
const tools = (extra = {}) => (
  <GoogleMapTools
    runtime={runtime}
    points={points}
    settings={{ labels: true, grouping: true, route: true, arrows: true }}
    onSettingsChange={vi.fn()}
    onFit={vi.fn()}
    {...extra}
  />
);

it("switches map types and removes disabled layers", () => {
  renderTools(tools());
  fireEvent.change(screen.getByLabelText("Map view"), {
    target: { value: "satellite" },
  });
  expect(runtime.map.setMapTypeId).toHaveBeenLastCalledWith("satellite");
  fireEvent.click(screen.getByLabelText("Traffic"));
  const layer = created.layers[0];
  expect(layer.setMap).toHaveBeenCalledWith(runtime.map);
  fireEvent.click(screen.getByLabelText("Traffic"));
  expect(layer.setMap).toHaveBeenLastCalledWith(null);
});

it("finds vehicle numbers and validates coordinate searches", () => {
  renderTools(tools());
  const input = screen.getByLabelText("Find vehicle or coordinates");
  fireEvent.change(input, { target: { value: "Truck 1" } });
  fireEvent.click(screen.getByRole("button", { name: "Find on map" }));
  expect(runtime.map.panTo).toHaveBeenLastCalledWith({
    lat: 23.81,
    lng: 90.41,
  });
  fireEvent.change(input, { target: { value: "24,91" } });
  fireEvent.click(screen.getByRole("button", { name: "Find on map" }));
  expect(runtime.map.panTo).toHaveBeenLastCalledWith({ lat: 24, lng: 91 });
  fireEvent.change(input, { target: { value: "200,300" } });
  fireEvent.click(screen.getByRole("button", { name: "Find on map" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a vehicle number");
});

it("measures map clicks, supports undo and detaches the drawing listener", () => {
  renderTools(tools());
  fireEvent.click(screen.getByRole("button", { name: "Measure distance" }));
  act(() =>
    callbacks.click({ latLng: { lat: () => 23.81, lng: () => 90.41 } }),
  );
  act(() =>
    callbacks.click({ latLng: { lat: () => 23.82, lng: () => 90.42 } }),
  );
  expect(created.lines.at(-1).path).toHaveLength(2);
  expect(screen.getByText(/Straight-line segments/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Undo point" }));
  expect(created.lines.at(-1).path).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Stop measuring" }));
  expect(callbacks.click).toBeUndefined();
  fireEvent.click(screen.getByRole("button", { name: "Clear measurement" }));
  expect(created.lines.at(-1).setMap).toHaveBeenLastCalledWith(null);
});

it("handles denied geolocation without leaving the location button busy", async () => {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      getCurrentPosition: vi.fn((success, error) => error({ code: 1 })),
    },
  });
  renderTools(tools());
  fireEvent.click(screen.getByRole("button", { name: "My location" }));
  expect(screen.getByRole("alert")).toHaveTextContent("permission was denied");
  expect(
    screen.getByRole("button", { name: "My location" }),
  ).not.toBeDisabled();
  delete navigator.geolocation;
});

it("plays history points, pauses, scrubs and cleans up the playback marker", async () => {
  vi.useFakeTimers();
  const view = renderTools(tools({ historyMode: true }));
  const marker = created.markers[0];
  expect(marker.position).toEqual({ lat: 23.81, lng: 90.41 });
  fireEvent.click(screen.getByRole("button", { name: "Play", exact: true }));
  act(() => vi.advanceTimersByTime(500));
  expect(marker.position).toEqual({ lat: 23.82, lng: 90.42 });
  expect(
    screen.getByRole("button", { name: "Play", exact: true }),
  ).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Playback position"), {
    target: { value: "0" },
  });
  expect(marker.position).toEqual({ lat: 23.81, lng: 90.41 });
  view.unmount();
  expect(marker.map).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});
