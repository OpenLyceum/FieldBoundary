/**
 * createFieldBoundaryScreen.ts
 *
 * Shared Screen wiring for Electric / Magnetic: model/view factories, icons and
 * background color. Each Screen passes its own keyboard help, as every sim does.
 */
import type { TModel } from "scenerystack/joist";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { Node } from "scenerystack/scenery";
import type { ScreenIcon, ScreenOptions, ScreenView, ScreenViewOptions } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import FieldBoundaryColors from "../FieldBoundaryColors.js";

export type FieldBoundaryScreenOptions = ScreenOptions & { tandem: Tandem };

export type FieldBoundaryScreenFactories<M extends TModel, V extends ScreenView> = {
  modelConstructor: new () => M;
  viewConstructor: new (model: M, options?: ScreenViewOptions) => V;
  createIcon: () => ScreenIcon;
  createKeyboardHelpNode: () => Node;
};

/**
 * Arguments for `super(...)` on a Field Boundary screen subclass.
 */
export function fieldBoundaryScreenSuperArgs<M extends TModel, V extends ScreenView>(
  options: FieldBoundaryScreenOptions,
  factories: FieldBoundaryScreenFactories<M, V>,
): [() => M, (model: M) => V, ScreenOptions] {
  return [
    () => new factories.modelConstructor(),
    (model) =>
      new factories.viewConstructor(model, {
        tandem: options.tandem.createTandem("view"),
      }),
    optionize<FieldBoundaryScreenOptions, EmptySelfOptions, ScreenOptions>()(
      {
        backgroundColorProperty: FieldBoundaryColors.backgroundColorProperty,
        createKeyboardHelpNode: factories.createKeyboardHelpNode,
        homeScreenIcon: factories.createIcon(),
        navigationBarIcon: factories.createIcon(),
      },
      options,
    ),
  ];
}
