import "@testing-library/jest-dom/vitest";

// React Flow requires ResizeObserver which jsdom doesn't provide.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
