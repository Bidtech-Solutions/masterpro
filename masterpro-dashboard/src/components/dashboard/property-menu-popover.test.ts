import { describe, expect, it } from "vitest";
import { getPropertyMenuPosition } from "./property-menu-popover";

const menu = { width: 144, height: 126 };
const viewport = { width: 768, height: 600 };

describe("getPropertyMenuPosition", () => {
  it("opens below its trigger when the menu fits", () => {
    const anchor = { top: 380, bottom: 410, left: 450, right: 540 };

    expect(getPropertyMenuPosition(anchor, menu, viewport, "start")).toEqual({
      top: 416,
      left: 450,
      maxHeight: 176,
    });
  });

  it("opens above when there is little space below and keeps the menu within the viewport", () => {
    const anchor = { top: 530, bottom: 560, left: 650, right: 740 };

    expect(getPropertyMenuPosition(anchor, menu, viewport, "start")).toEqual({
      top: 398,
      left: 616,
      maxHeight: 516,
    });
  });

  it("limits the menu height when neither side has room for all options", () => {
    const anchor = { top: 90, bottom: 120, left: 20, right: 100 };
    const shortViewport = { width: 320, height: 160 };

    expect(getPropertyMenuPosition(anchor, menu, shortViewport, "end")).toEqual({
      top: 8,
      left: 8,
      maxHeight: 76,
    });
  });
});
