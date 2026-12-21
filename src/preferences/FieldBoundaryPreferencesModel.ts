/**
 * FieldBoundaryPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in fieldBoundaryQueryParameters.
 *
 * Both preferences hide a teaching aid on both screens: the boundary-condition
 * equation strip and the limiting-case callouts.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import FieldBoundaryNamespace from "../FieldBoundaryNamespace.js";
import fieldBoundaryQueryParameters from "./fieldBoundaryQueryParameters.js";

export class FieldBoundaryPreferencesModel {
  /** Whether the boundary-condition equation strip is shown. */
  public readonly showEquationsProperty: BooleanProperty;

  /** Whether entering a limiting regime shows a caption naming it. */
  public readonly showLimitingCaseCalloutsProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.showEquationsProperty = new BooleanProperty(
      fieldBoundaryQueryParameters.showEquations,
      tandem ? { tandem: tandem.createTandem("showEquationsProperty") } : undefined,
    );
    this.showLimitingCaseCalloutsProperty = new BooleanProperty(
      fieldBoundaryQueryParameters.showLimitingCaseCallouts,
      tandem ? { tandem: tandem.createTandem("showLimitingCaseCalloutsProperty") } : undefined,
    );
  }

  public reset(): void {
    this.showEquationsProperty.reset();
    this.showLimitingCaseCalloutsProperty.reset();
  }
}

FieldBoundaryNamespace.register("FieldBoundaryPreferencesModel", FieldBoundaryPreferencesModel);
