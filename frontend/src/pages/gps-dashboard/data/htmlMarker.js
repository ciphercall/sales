// DOM markers preserve vehicle labels without requiring a cloud Map ID.
export function createHtmlMarker(maps) {
  return class HtmlMarker extends maps.OverlayView {
    constructor({ map, position, content, title = "", zIndex = 10 }) {
      super();
      this.content = content || document.createElement("div");
      if (!content) {
        this.content.style.cssText =
          "width:20px;height:20px;border-radius:50%;background:#dc2626;border:3px solid white;box-shadow:0 1px 5px #0005";
      }
      this.element = document.createElement("div");
      this.element.title = title;
      this.element.style.cssText = `position:absolute;transform:translate(-50%,-100%);cursor:pointer;z-index:${zIndex}`;
      this.element.append(this.content);
      this.position = position;
      this.setMap(map);
    }

    get position() {
      return this.location;
    }

    set position(value) {
      this.location = value;
      this.draw();
    }

    onAdd() {
      this.getPanes().overlayMouseTarget.append(this.element);
      maps.OverlayView.preventMapHitsAndGesturesFrom(this.element);
    }

    draw() {
      const projection = this.getProjection();
      if (!projection || !this.location) return;
      const pixel = projection.fromLatLngToDivPixel(
        new maps.LatLng(this.location),
      );
      if (!pixel) return;
      this.element.style.left = `${pixel.x}px`;
      this.element.style.top = `${pixel.y}px`;
    }

    addListener(name, callback) {
      this.element.addEventListener(name, callback);
      return { remove: () => this.element.removeEventListener(name, callback) };
    }

    onRemove() {
      this.element.remove();
    }
  };
}
