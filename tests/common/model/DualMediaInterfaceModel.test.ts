/**
 * DualMediaInterfaceModel.test.ts
 *
 * Reset, presets, and input limits of both screen models.
 */
import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { ElectricModel } from "../../../src/electric/model/ElectricModel.js";
import { DEFAULT_FIELD_ANGLE, DEFAULT_FIELD_MAGNITUDE, MAX_FIELD_ANGLE } from "../../../src/FieldBoundaryConstants.js";
import { MagneticModel } from "../../../src/magnetic/model/MagneticModel.js";

const SCREENS = [
  { name: "ElectricModel", create: () => new ElectricModel(), first: "vacuum", strong: "conductor", strongValue: 1000 },
  { name: "MagneticModel", create: () => new MagneticModel(), first: "air", strong: "muMetal", strongValue: 20000 },
] as const;

for (const { name, create, first, strong, strongValue } of SCREENS) {
  describe(name, () => {
    it("applies a preset, and switches to Custom when the slider moves", () => {
      const model = create();
      model.medium1PresetProperty.value = strong;
      expect(model.param1Property.value).toBe(strongValue);
      expect(model.medium1PresetProperty.value).toBe(strong);

      model.param1Property.value = 7;
      model.markCustom(1);
      expect(model.medium1PresetProperty.value).toBe("custom");
      expect(model.param1Property.value).toBe(7);
    });

    it("keeps the dragged angle inside its limits and the magnitude fixed", () => {
      const model = create();
      for (const [x, expected] of [
        [100, MAX_FIELD_ANGLE],
        [-100, -MAX_FIELD_ANGLE],
      ] as const) {
        model.setPrimaryFromTip(new Vector2(x, -3));
        expect(model.primaryAngleProperty.value).toBeCloseTo(expected, 9);
        expect(model.primary1Property.value.magnitude).toBeCloseTo(DEFAULT_FIELD_MAGNITUDE, 9);
        expect(model.primary1Property.value.y).toBeGreaterThan(0);
      }
    });

    it("restores every input on reset", () => {
      const model = create();
      model.medium1PresetProperty.value = strong;
      model.medium2PresetProperty.value = first;
      model.freeSourceProperty.value = 1.5;
      model.primaryAngleProperty.value = -0.3;
      model.primaryMagnitudeProperty.value = 3.5;
      model.shared.showFieldLinesProperty.value = true;
      model.shared.fluxBox.showProperty.value = true;
      model.shared.fluxBox.halfHeightProperty.value = 0.05;

      model.reset();
      expect(model.param1Property.value).toBe(1);
      expect(model.param2Property.value).toBe(4);
      expect(model.medium1PresetProperty.value).toBe(first);
      expect(model.medium2PresetProperty.value).toBe("custom");
      expect(model.freeSourceProperty.value).toBe(0);
      expect(model.primaryAngleProperty.value).toBe(DEFAULT_FIELD_ANGLE);
      expect(model.primaryMagnitudeProperty.value).toBe(DEFAULT_FIELD_MAGNITUDE);
      expect(model.shared.showFieldLinesProperty.value).toBe(false);
      expect(model.shared.fluxBox.showProperty.value).toBe(false);
      expect(model.shared.fluxBox.halfHeightProperty.value).toBe(0.9);
    });
  });
}
