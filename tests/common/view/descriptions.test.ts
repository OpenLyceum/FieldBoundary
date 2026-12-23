/**
 * descriptions.test.ts
 *
 * The sentences a non-visual student relies on: ratios, reversal, and the
 * messages spoken when the field tip or the pillbox is released.
 */
import { Property } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { fieldFromPolar, nearlyEqual, refractMagnetic } from "../../../src/common/model/interfaceFields.js";
import {
  createElectricDetailsProperty,
  createMagneticDetailsProperty,
  describeAngles,
  isTangentialReversed,
} from "../../../src/common/view/currentDetails.js";
import { createFluxTallyDescriptionProperty, createFluxTallyProperty } from "../../../src/common/view/fluxTally.js";
import { formatRatio } from "../../../src/common/view/formatRatio.js";
import { ElectricModel } from "../../../src/electric/model/ElectricModel.js";
import { StringManager } from "../../../src/i18n/StringManager.js";
import { MagneticModel } from "../../../src/magnetic/model/MagneticModel.js";

/** Drop the invisible directional marks that toFixedLTR adds. */
const plain = (text: string): string => text.replace(/[\u202a-\u202e]/g, "");

describe("formatRatio", () => {
  it("keeps two significant figures for small ratios", () => {
    expect(plain(formatRatio(4))).toBe("4.00");
    expect(plain(formatRatio(0.25))).toBe("0.25");
    expect(plain(formatRatio(0.05))).toBe("0.050");
    expect(plain(formatRatio(0.001))).toBe("0.0010");
    expect(plain(formatRatio(1 / 20000))).toBe("0.000050");
    expect(plain(formatRatio(-0.0123))).toBe("-0.012");
  });

  it("shows rounding noise as zero", () => {
    expect(plain(formatRatio(1e-16))).toBe("0.00");
    expect(plain(formatRatio(0))).toBe("0.00");
  });
});

describe("nearlyEqual", () => {
  it("tolerates rounding at any scale but not a real difference", () => {
    expect(nearlyEqual(0, 0)).toBe(true);
    expect(nearlyEqual(20000, 20000 * (1 + 1e-12))).toBe(true);
    expect(nearlyEqual(1, 1.001)).toBe(false);
    expect(nearlyEqual(0, 0.01)).toBe(false);
  });
});

describe("current details", () => {
  it("does not describe a small normal-E ratio as zero", () => {
    const model = new ElectricModel();
    const details = StringManager.getInstance().getElectricA11yStrings().details;
    const property = createElectricDetailsProperty(
      model.e1Property,
      model.e2Property,
      model.eps1Property,
      model.eps2Property,
      model.surfaceChargeProperty,
      model.boundChargeProperty,
      {
        angles: details.anglesStringProperty,
        materials: details.materialsStringProperty,
        tangentialContinuous: details.tangentialContinuousStringProperty,
        normalCompanionContinuous: details.normalCompanionContinuousStringProperty,
        normalCompanionJump: details.normalCompanionJumpStringProperty,
        normalRatio: details.normalRatioStringProperty,
        normalReversed: details.normalReversedStringProperty,
        boundCharge: details.boundChargeStringProperty,
      },
    );
    model.medium2PresetProperty.value = "conductor";
    expect(plain(property.value)).toContain("Normal E in medium 2 is 0.0010 times normal E in medium 1.");
    model.surfaceChargeProperty.value = 2;
    expect(plain(property.value)).toContain("Normal E in medium 2 has reversed");
  });

  it("compares the media when H₁ₜ is the component that flipped", () => {
    const model = new MagneticModel();
    const details = StringManager.getInstance().getMagneticA11yStrings().details;
    const property = createMagneticDetailsProperty(
      model.h1Property,
      model.h2Property,
      model.mu1Property,
      model.mu2Property,
      model.surfaceCurrentProperty,
      model.boundCurrentProperty,
      {
        angles: details.anglesStringProperty,
        materials: details.materialsStringProperty,
        tangentialContinuous: details.tangentialContinuousStringProperty,
        tangentialJump: details.tangentialJumpStringProperty,
        normalCompanionContinuous: details.normalCompanionContinuousStringProperty,
        normalRatio: details.normalRatioStringProperty,
        tangentialReversed: details.tangentialReversedStringProperty,
        boundCurrent: details.boundCurrentStringProperty,
      },
    );
    model.surfaceCurrentProperty.value = 0.5;
    model.h1AngleProperty.value = 0.05;
    expect(property.value).not.toContain("opposite directions");
    model.h1AngleProperty.value = -0.05;
    expect(model.h2Property.value.x).toBeGreaterThan(0);
    expect(property.value).toContain("Tangential H points in opposite directions in the two media.");
  });

  it("detects opposed tangential H from either side", () => {
    for (const angle of [-0.05, 0.05]) {
      const h1 = fieldFromPolar(2.2, angle);
      expect(isTangentialReversed(h1, refractMagnetic(h1, 1, 4, -Math.sign(angle) * 0.5).h2)).toBe(true);
      expect(isTangentialReversed(h1, refractMagnetic(h1, 1, 4, 0).h2)).toBe(false);
    }
  });
});

describe("release messages", () => {
  it("gives both angles for the field tip", () => {
    const pattern = StringManager.getInstance().getElectricA11yStrings().angleReadoutStringProperty.value;
    expect(plain(describeAngles(pattern, new Vector2(1, 1), new Vector2(0, 1)))).toBe(
      "E₁ is 45.0 degrees from the normal; E₂ is 0.0 degrees.",
    );
  });

  it("gives total, enclosed source and cancelling side terms for the pillbox and the loop", () => {
    const manager = StringManager.getInstance();
    for (const mode of ["electric", "magnetic"] as const) {
      const a11y = mode === "electric" ? manager.getElectricA11yStrings() : manager.getMagneticA11yStrings();
      const field = new Property(new Vector2(1, 1));
      const tally = createFluxTallyProperty(mode, field, field, new Property(0), new Property(0.5), 2);
      const text = createFluxTallyDescriptionProperty(tally, a11y.fluxTallyStringProperty).value;
      expect(text).toContain("is 0.00; the enclosed free");
      expect(text).toContain("contribute plus and minus 1.00, which cancel.");
    }
  });
});
