import { expect, it, vi } from "vitest";
import { createHtmlMarker } from "./htmlMarker";

it("supports Google map property writes without recursion, moves labels and detaches", () => {
  const pane = document.createElement("div");
  const preventHits = vi.fn();
  class OverlayView {
    static preventMapHitsAndGesturesFrom = preventHits;
    getMap() {
      return this.map;
    }
    setMap(map) {
      this.map = map;
      if (map) {
        this.onAdd();
        this.draw();
      } else this.onRemove();
    }
    getPanes() {
      return { overlayMouseTarget: pane };
    }
    getProjection() {
      return this.map
        ? { fromLatLngToDivPixel: ({ lat, lng }) => ({ x: lng, y: lat }) }
        : null;
    }
  }
  const HtmlMarker = createHtmlMarker({
    OverlayView,
    LatLng: class {
      constructor(point) {
        Object.assign(this, point);
      }
    },
  });
  const content = document.createElement("div");
  content.textContent = "Truck 1";
  const marker = new HtmlMarker({
    map: {},
    position: { lat: 23, lng: 90 },
    content,
  });
  expect(pane.textContent).toBe("Truck 1");
  expect(marker.element.style.left).toBe("90px");
  expect(preventHits).toHaveBeenCalledWith(marker.element);
  const click = vi.fn();
  const listener = marker.addListener("click", click);
  marker.element.click();
  expect(click).toHaveBeenCalledTimes(1);
  listener.remove();
  marker.element.click();
  expect(click).toHaveBeenCalledTimes(1);
  marker.position = { lat: 24, lng: 91 };
  expect(marker.element.style.top).toBe("24px");
  expect(marker.element.style.left).toBe("91px");
  marker.setMap(null);
  expect(marker.getMap()).toBeNull();
  expect(pane.children).toHaveLength(0);
});
