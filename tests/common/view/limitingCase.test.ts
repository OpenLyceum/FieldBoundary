/**
 * limitingCase.test.ts
 *
 * A caption is a claim about the picture beside it, so it may appear only when
 * the fields bear it out, not merely when the material ratio is extreme.
 */
import { describe, expect, it } from "vitest";
import { fieldFromPolar, refractElectric, refractMagnetic } from "../../../src/common/model/interfaceFields.js";
import { classifyLimitingCase } from "../../../src/common/view/LimitingCaseCalloutNode.js";

const MAGNITUDE = 2.2;

const SCREENS = [
  {
    name: "electric",
    max: 1000,
    classify: (angle: number, p1: number, p2: number, source = 0, magnitude = MAGNITUDE) => {
      const e1 = fieldFromPolar(magnitude, angle);
      return classifyLimitingCase(p1, p2, e1, refractElectric(e1, p1, p2, source).e2);
    },
  },
  {
    name: "magnetic",
    max: 20000,
    classify: (angle: number, p1: number, p2: number, source = 0, magnitude = MAGNITUDE) => {
      const h1 = fieldFromPolar(magnitude, angle);
      return classifyLimitingCase(p1, p2, h1, refractMagnetic(h1, p1, p2, source).h2);
    },
  },
] as const;

for (const { name, max, classify } of SCREENS) {
  describe(`${name} limiting cases`, () => {
    it("names each regime at the default angle", () => {
      expect(classify(Math.PI / 5, 1, max)).toBe("medium2Dominant");
      expect(classify(-Math.PI / 5, 1, max)).toBe("medium2Dominant");
      expect(classify(Math.PI / 5, max, 1)).toBe("medium1Dominant");
      expect(classify(Math.PI / 5, 1, 1)).toBe("matched");
      expect(classify(Math.PI / 5, 1, 4)).toBe("none");
    });

    it("does not say 'no kink' when a free source kinks the field in matched media", () => {
      expect(classify(Math.PI / 5, 1, 1, 1.5)).toBe("none");
    });

    it("does not say the field swings when it is along the normal in both media", () => {
      expect(classify(0, 1, max)).toBe("none");
      expect(classify(0, max, 1)).toBe("none");
    });
  });
}

it("does not say E₂ is almost normal when a surface charge weakens its normal component", () => {
  const steep = 1.3;
  expect(SCREENS[0].classify(steep, 20, 1, 0, 0.8)).toBe("medium1Dominant");
  expect(SCREENS[0].classify(steep, 20, 1, 2, 0.8)).toBe("none");
});
