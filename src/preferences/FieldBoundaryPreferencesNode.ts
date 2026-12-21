/**
 * FieldBoundaryPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound
 * to FieldBoundaryPreferencesModel Properties (whose initial values come from
 * fieldBoundaryQueryParameters).
 */

import type { BooleanProperty, TReadOnlyProperty } from "scenerystack/axon";
import { Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import FieldBoundaryColors from "../FieldBoundaryColors.js";
import { FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS } from "../FieldBoundaryConstants.js";
import FieldBoundaryNamespace from "../FieldBoundaryNamespace.js";
import { StringManager } from "../i18n/StringManager.js";
import type { FieldBoundaryPreferencesModel } from "./FieldBoundaryPreferencesModel.js";

/** Preferences dialog content sits on a light background regardless of color profile. */
const PREFERENCES_TEXT_FILL = FieldBoundaryColors.controlSurfaceTextColorProperty;

export class FieldBoundaryPreferencesNode extends VBox {
  public constructor(preferencesModel: FieldBoundaryPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS.HEADER_FONT_SIZE, weight: "bold" }),
      fill: PREFERENCES_TEXT_FILL,
    });

    const createCheckbox = (
      property: BooleanProperty,
      labelStringProperty: TReadOnlyProperty<string>,
      tandemName: string,
    ): Checkbox =>
      new Checkbox(
        property,
        new Text(labelStringProperty, {
          font: new PhetFont(FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS.CHECKBOX_FONT_SIZE),
          fill: PREFERENCES_TEXT_FILL,
          maxWidth: FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS.CHECKBOX_LABEL_MAX_WIDTH,
        }),
        {
          checkboxColor: PREFERENCES_TEXT_FILL,
          checkboxColorBackground: FieldBoundaryColors.controlSurfaceColorProperty,
          spacing: FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS.CHECKBOX_SPACING,
          ...(tandem && { tandem: tandem.createTandem(tandemName) }),
        },
      );

    super({
      align: "left",
      spacing: FIELD_BOUNDARY_PREFERENCES_NODE_SETTINGS.CONSTRUCTOR_SPACING,
      children: [
        header,
        createCheckbox(
          preferencesModel.showEquationsProperty,
          prefStrings.showEquationsStringProperty,
          "showEquationsCheckbox",
        ),
        createCheckbox(
          preferencesModel.showLimitingCaseCalloutsProperty,
          prefStrings.showLimitingCaseCalloutsStringProperty,
          "showLimitingCaseCalloutsCheckbox",
        ),
      ],
    });
  }
}

FieldBoundaryNamespace.register("FieldBoundaryPreferencesNode", FieldBoundaryPreferencesNode);
