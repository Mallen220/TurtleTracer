// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { describe, it, expect } from "vitest";
import { toUser, toField } from "../../utils/coordinates";

const ftc = { coordinateSystem: "FTC" as const };

describe("coordinates", () => {
  it("should convert toUser", () => {
    expect(toUser({ x: 10, y: 20 })).toEqual({ x: 10, y: 20 });
    // FTC: x = 72 - 20 = 52, y = 10 - 72 = -62
    expect(toUser({ x: 10, y: 20 }, ftc)).toEqual({ x: 52, y: -62 });
  });

  it("should convert toField", () => {
    expect(toField({ x: 10, y: 20 })).toEqual({ x: 10, y: 20 });
    // FTC: x = 20 + 72 = 92, y = 72 - 10 = 62
    expect(toField({ x: 10, y: 20 }, ftc)).toEqual({ x: 92, y: 62 });
  });

  it("centres FTC coordinates on a custom-sized field", () => {
    const field = { ...ftc, fieldWidth: 100, fieldHeight: 60 };
    expect(toUser({ x: 50, y: 30 }, field)).toEqual({ x: 0, y: 0 });
    expect(toUser({ x: 10, y: 10 }, field)).toEqual({ x: 20, y: -40 });
    expect(toField({ x: 20, y: -40 }, field)).toEqual({ x: 10, y: 10 });
  });
});
