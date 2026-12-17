import "@testing-library/jest-dom/vitest";

// jsdom has no layout engine. Dialogs use ResizeObserver in real browsers;
// tests that do not simulate resizing only need its lifecycle methods.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {
      /* No browser layout notifications in jsdom. */
    }
    unobserve() {
      /* Nothing is registered outside the browser. */
    }
    disconnect() {
      /* Nothing is registered outside the browser. */
    }
  };
}
