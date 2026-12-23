/**
 * EquationStripNode.ts
 *
 * Compact BC reminder with continuous terms highlighted when components show,
 * plus the E↔H duality line — the payoff of having two screens, which a student
 * otherwise has to notice unaided.
 *
 * With a free source present (σ_f ≠ 0 or K_f ≠ 0) the normally-continuous term
 * becomes a jump condition, so the strip swaps that term and the title to
 * reflect the sourced boundary condition instead of falsely claiming equality.
 *
 * The other two terms usually differ across the interface, but not always (equal
 * media, or normal incidence), so each follows the current fields between ≠ and =.
 *
 * Term nodes are created once and re-shown, never rebuilt: recreating them on
 * every slider tick leaked Text nodes still holding string-Property listeners.
 */
import { DerivedProperty, type Property, type TReadOnlyProperty } from "scenerystack/axon";
import type { Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, Rectangle, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import FieldBoundaryColors from "../../FieldBoundaryColors.js";
import { EQUATION_STRIP_NODE_SETTINGS } from "../../FieldBoundaryConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import { nearlyEqual } from "../model/interfaceFields.js";

export type EquationStripStrings = {
  /** Title when the free source is zero. */
  sourceFreeTitle: TReadOnlyProperty<string>;
  /** Title when the free source is nonzero. */
  sourcedTitle: TReadOnlyProperty<string>;
  /** The always-continuous term (Eₜ / Bₙ). */
  continuousTerm: TReadOnlyProperty<string>;
  /** The conditionally-continuous term with no free source (Dₙ / Hₜ). */
  conditionalTerm: TReadOnlyProperty<string>;
  /** The same term rewritten as a jump when the free source is nonzero. */
  conditionalJumpTerm: TReadOnlyProperty<string>;
  /** Normal E / H, which nothing forces to be continuous: "≠", and "=" for when the values agree. */
  primaryNormalUnequal: TReadOnlyProperty<string>;
  primaryNormalEqual: TReadOnlyProperty<string>;
  /** Tangential D / B, likewise. */
  companionTangentialUnequal: TReadOnlyProperty<string>;
  companionTangentialEqual: TReadOnlyProperty<string>;
  /** Cross-screen duality reminder. */
  duality: TReadOnlyProperty<string>;
};

/** The fields the strip compares across the interface. */
export type EquationStripFields = {
  primary1Property: TReadOnlyProperty<Vector2>;
  primary2Property: TReadOnlyProperty<Vector2>;
  companion1Property: TReadOnlyProperty<Vector2>;
  companion2Property: TReadOnlyProperty<Vector2>;
};

export class EquationStripNode extends Node {
  public constructor(
    mode: "electric" | "magnetic",
    showComponentsProperty: Property<boolean>,
    freeSourceProperty: TReadOnlyProperty<number>,
    fields: EquationStripFields,
    strings: EquationStripStrings,
  ) {
    super({ tagName: "div" });

    const font = new PhetFont({ size: EQUATION_STRIP_NODE_SETTINGS.FONT_SIZE });
    const highlightFont = new PhetFont({ size: EQUATION_STRIP_NODE_SETTINGS.HIGHLIGHT_FONT_SIZE, weight: "bold" });

    const sourcedProperty = new DerivedProperty([freeSourceProperty], (s) => Math.abs(s) >= 1e-9);

    const titleStringProperty = new DerivedProperty(
      [sourcedProperty, strings.sourceFreeTitle, strings.sourcedTitle],
      (sourced, free0, freeN) => (sourced ? freeN : free0),
    );
    const title = new Text(titleStringProperty, {
      font: new PhetFont({ size: EQUATION_STRIP_NODE_SETTINGS.TITLE_FONT_SIZE, weight: "bold" }),
      fill: FieldBoundaryColors.textColorProperty,
    });

    const term = (stringProperty: TReadOnlyProperty<string>, continuous: boolean): Text =>
      new Text(stringProperty, {
        font: continuous ? highlightFont : font,
        fill: continuous ? FieldBoundaryColors.equationHighlightColorProperty : FieldBoundaryColors.textColorProperty,
      });

    // Electric: Eₜ is always continuous, Dₙ only when σ_f = 0.
    // Magnetic: Bₙ is always continuous, Hₜ only when K_f = 0.
    const alwaysContinuous = term(strings.continuousTerm, true);
    const conditional = term(strings.conditionalTerm, true);
    const conditionalJump = term(strings.conditionalJumpTerm, false);
    const primaryNormalStringProperty = new DerivedProperty(
      [fields.primary1Property, fields.primary2Property, strings.primaryNormalEqual, strings.primaryNormalUnequal],
      (p1, p2, equal, unequal) => (nearlyEqual(p1.y, p2.y) ? equal : unequal),
    );
    const companionTangentialStringProperty = new DerivedProperty(
      [
        fields.companion1Property,
        fields.companion2Property,
        strings.companionTangentialEqual,
        strings.companionTangentialUnequal,
      ],
      (c1, c2, equal, unequal) => (nearlyEqual(c1.x, c2.x) ? equal : unequal),
    );
    const primaryNormal = term(primaryNormalStringProperty, false);
    const companionTangential = term(companionTangentialStringProperty, false);

    // Electric leads with the tangential term, magnetic with the tangential H
    // term too — in both modes the conditional term is the one that moves.
    const orderedTerms = (conditionalNode: Node): Node[] =>
      mode === "electric"
        ? [alwaysContinuous, conditionalNode, primaryNormal, companionTangential]
        : [conditionalNode, alwaysContinuous, primaryNormal, companionTangential];

    const row = new HBox({ spacing: EQUATION_STRIP_NODE_SETTINGS.ROW_SPACING, children: orderedTerms(conditional) });

    const dualityText = new Text(strings.duality, {
      font: new PhetFont(EQUATION_STRIP_NODE_SETTINGS.DUALITY_TEXT_FONT_SIZE),
      fill: FieldBoundaryColors.freeComponentColorProperty,
    });

    const content = new VBox({
      spacing: EQUATION_STRIP_NODE_SETTINGS.CONTENT_SPACING,
      align: "left",
      children: [
        new HBox({
          spacing: EQUATION_STRIP_NODE_SETTINGS.CONTENT_ITEM_1_SPACING,
          children: [title, row],
          align: "center",
        }),
        dualityText,
      ],
    });

    const applyOpacity = (): void => {
      row.opacity = showComponentsProperty.value ? 1 : 0.55;
    };

    sourcedProperty.link((sourced) => {
      row.children = orderedTerms(sourced ? conditionalJump : conditional);
      applyOpacity();
    });
    showComponentsProperty.link(applyOpacity);

    // The strip is the sim's thesis statement; it needs to reach assistive tech.
    const equationStrings = StringManager.getInstance().getUiStrings().equations;
    const accessibleStringProperty = new DerivedProperty(
      [
        titleStringProperty,
        sourcedProperty,
        strings.continuousTerm,
        strings.conditionalTerm,
        strings.conditionalJumpTerm,
        primaryNormalStringProperty,
        companionTangentialStringProperty,
        strings.duality,
        equationStrings.accessiblePatternStringProperty,
        equationStrings.termSeparatorStringProperty,
      ],
      (titleString, sourced, continuous, conditionalTerm, jumpTerm, normal, tangential, duality, pattern, separator) =>
        StringUtils.fillIn(pattern, {
          title: titleString,
          terms: [continuous, sourced ? jumpTerm : conditionalTerm, normal, tangential].join(separator),
          duality: duality,
        }),
    );
    this.accessibleParagraph = accessibleStringProperty;

    const background = new Rectangle(
      0,
      0,
      EQUATION_STRIP_NODE_SETTINGS.BACKGROUND_WIDTH,
      EQUATION_STRIP_NODE_SETTINGS.BACKGROUND_HEIGHT,
      {
        cornerRadius: EQUATION_STRIP_NODE_SETTINGS.BACKGROUND_CORNER_RADIUS,
        fill: FieldBoundaryColors.panelBackgroundColorProperty,
        stroke: FieldBoundaryColors.panelBorderColorProperty,
      },
    );

    content.boundsProperty.link((bounds) => {
      background.setRect(0, 0, bounds.width + 24, bounds.height + 12);
      content.left = EQUATION_STRIP_NODE_SETTINGS.CONTENT_LEFT;
      content.centerY = background.centerY;
    });

    this.children = [background, content];
  }
}
