/**
 * displayScale.test.ts
 *
 * Every arrow end must stay in the play area for every reachable setting, and
 * the badge must report the factor that was applied.
 */
import type { Range, Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { fieldFromPolar, refractElectric, refractMagnetic } from "../../../src/common/model/interfaceFields.js";
import { fitScale, formatScaleBadge, secondaryScale } from "../../../src/common/view/displayScale.js";
import { BOUND_LANE, COMPANION_LANE, laneOffset } from "../../../src/common/view/vectorLanes.js";
import {
  BOUND_SCALE_HEADROOM,
  COMPANION_SCALE_HEADROOM,
  ELECTRIC_PARAMETER_RANGE,
  FIELD_MAGNITUDE_RANGE,
  MAGNETIC_PARAMETER_RANGE,
  MAX_FIELD_ANGLE,
  MODEL_HALF_WIDTH,
  PLAY_AREA_HEIGHT,
  PLAY_AREA_WIDTH,
  SURFACE_CHARGE_RANGE,
  SURFACE_CURRENT_RANGE,
} from "../../../src/FieldBoundaryConstants.js";

const PIXELS_PER_UNIT = PLAY_AREA_WIDTH / (2 * MODEL_HALF_WIDTH);

function expectInPlayArea(field: Vector2, scale: number, lane: number): void {
  const drawn = field.timesScalar(scale * PIXELS_PER_UNIT);
  const end = drawn.plus(laneOffset(drawn, lane));
  expect(Math.abs(end.x)).toBeLessThanOrEqual(PLAY_AREA_WIDTH / 2);
  expect(Math.abs(end.y)).toBeLessThanOrEqual(PLAY_AREA_HEIGHT / 2);
}

type Case = { primaries: Vector2[]; companions: Vector2[]; bounds: Vector2[] };

/** [medium 1, medium 2, free source] at every combination of range ends, plus no free source. */
function inputCorners(parameter: Range, source: Range): [number, number, number][] {
  const ends = [parameter.min, parameter.max];
  return ends.flatMap((p1) =>
    ends.flatMap((p2) => [source.min, 0, source.max].map((s): [number, number, number] => [p1, p2, s])),
  );
}

function corners(): Case[] {
  const cases: Case[] = [];
  for (const magnitude of [FIELD_MAGNITUDE_RANGE.min, FIELD_MAGNITUDE_RANGE.max]) {
    for (const angle of [-MAX_FIELD_ANGLE, -0.6, 0, 0.6, MAX_FIELD_ANGLE]) {
      const primary = fieldFromPolar(magnitude, angle);
      for (const [eps1, eps2, sigmaF] of inputCorners(ELECTRIC_PARAMETER_RANGE, SURFACE_CHARGE_RANGE)) {
        const r = refractElectric(primary, eps1, eps2, sigmaF);
        cases.push({ primaries: [primary, r.e2], companions: [r.d1, r.d2], bounds: [r.p1, r.p2] });
      }
      for (const [mu1, mu2, kF] of inputCorners(MAGNETIC_PARAMETER_RANGE, SURFACE_CURRENT_RANGE)) {
        const r = refractMagnetic(primary, mu1, mu2, kF);
        cases.push({ primaries: [primary, r.h2], companions: [r.b1, r.b2], bounds: [r.m1, r.m2] });
      }
    }
  }
  return cases;
}

describe("arrow scaling", () => {
  it("keeps every arrow end in the play area at the corners of every range", () => {
    for (const { primaries, companions, bounds } of corners()) {
      const primaryScale = fitScale(primaries);
      const companionScale = secondaryScale(companions, primaries, COMPANION_SCALE_HEADROOM);
      const boundScale = secondaryScale(bounds, primaries, BOUND_SCALE_HEADROOM);
      for (const v of primaries) {
        expectInPlayArea(v, primaryScale, 0);
      }
      for (const v of companions) {
        expectInPlayArea(v, companionScale, COMPANION_LANE);
      }
      for (const v of bounds) {
        expectInPlayArea(v, boundScale, BOUND_LANE);
      }
    }
  });

  it("shrinks glass over vacuum, and leaves vacuum over glass at true length", () => {
    const e1 = fieldFromPolar(2.2, Math.PI / 5);
    expect(fitScale([e1, refractElectric(e1, 5, 1).e2])).toBeLessThan(0.5);
    expect(fitScale([e1, refractElectric(e1, 1, 5).e2])).toBe(1);
  });

  it("shows a badge only when arrows are shrunk", () => {
    expect(formatScaleBadge(1)).toBe("");
    expect(formatScaleBadge(0.46)).toContain("0.46");
    expect(formatScaleBadge(0.0025)).toBe("×2.5e-3");
  });
});
