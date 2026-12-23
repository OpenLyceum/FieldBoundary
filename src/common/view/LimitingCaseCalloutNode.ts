/**
 * LimitingCaseCalloutNode.ts
 *
 * Names the phenomenon at the moment the student produces it.
 *
 * The extreme regimes are already reachable — they are just unsignposted, so a
 * student who drags εᵣ to 1000 sees a dramatic picture with nothing telling them
 * what it is. This watches the materials and the fields and, on entering a regime,
 * shows and announces a short caption near the interface for a few seconds. The
 * caption goes away early if the fields stop matching it.
 *
 * Note the captions describe what this sim's parameterization actually does.
 * With E₁ set by the user, εᵣ₂ ≫ εᵣ₁ drives E₂ₙ → 0 with E₂ₜ = E₁ₜ, so the field
 * in medium 2 turns *toward the interface* (θ₂ → 90°) — it is not the
 * "field enters a conductor normally" picture, which is driven from the other
 * side.
 */
import { Multilink, stepTimer, type TReadOnlyProperty } from "scenerystack/axon";
import type { Vector2 } from "scenerystack/dot";
import { Node, Rectangle, RichText } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import FieldBoundaryColors from "../../FieldBoundaryColors.js";
import {
  CALLOUT_DURATION_MS,
  LIMITING_CASE_ANGLE_TOLERANCE,
  LIMITING_CASE_CALLOUT_NODE_SETTINGS,
  LIMITING_CASE_MIN_SWING,
  LIMITING_CASE_RATIO,
  LIMITING_CASE_VANISHING_RATIO,
} from "../../FieldBoundaryConstants.js";
import { nearlyEqual } from "../model/interfaceFields.js";

/** Which regime the interface is currently in. */
type LimitingCase = "none" | "medium2Dominant" | "medium1Dominant" | "matched";

export type LimitingCaseCalloutStrings = {
  /** ε₂ ≫ ε₁ / μ₂ ≫ μ₁. */
  medium2Dominant: TReadOnlyProperty<string>;
  /** ε₁ ≫ ε₂ / μ₁ ≫ μ₂. */
  medium1Dominant: TReadOnlyProperty<string>;
  /** ε₁ = ε₂ — no kink at all. */
  matched: TReadOnlyProperty<string>;
};

/**
 * Name the regime the interface is in, or "none". The material ratio picks the
 * candidate; the fields then have to do what its caption says. A free source, or
 * a field already along the normal or the interface, can stop them from doing so.
 * @internal Exported for unit tests; not part of the application API.
 */
export function classifyLimitingCase(
  param1: number,
  param2: number,
  primary1: Vector2,
  primary2: Vector2,
): LimitingCase {
  const ratio = param2 / param1;
  if (Math.abs(ratio - 1) < 1e-6) {
    // "No kink at all" also needs the free source to be absent.
    return nearlyEqual(primary1.x, primary2.x) && nearlyEqual(primary1.y, primary2.y) ? "matched" : "none";
  }

  // 0 = along the normal, π/2 = along the interface, whichever way the field points.
  const tilt1 = Math.atan2(Math.abs(primary1.x), Math.abs(primary1.y));
  const tilt2 = Math.atan2(Math.abs(primary2.x), Math.abs(primary2.y));

  if (ratio >= LIMITING_CASE_RATIO) {
    const almostParallel = tilt2 >= Math.PI / 2 - LIMITING_CASE_ANGLE_TOLERANCE;
    const swings = tilt2 - tilt1 >= LIMITING_CASE_MIN_SWING;
    const normalVanishes = Math.abs(primary2.y) <= LIMITING_CASE_VANISHING_RATIO * Math.abs(primary1.y);
    return almostParallel && swings && normalVanishes ? "medium2Dominant" : "none";
  }
  if (ratio <= 1 / LIMITING_CASE_RATIO) {
    const almostNormal = tilt2 <= LIMITING_CASE_ANGLE_TOLERANCE;
    const swings = tilt1 - tilt2 >= LIMITING_CASE_MIN_SWING;
    const normalAmplified = primary2.y > primary1.y;
    return almostNormal && swings && normalAmplified ? "medium1Dominant" : "none";
  }
  return "none";
}

export class LimitingCaseCalloutNode extends Node {
  private hideTimer: (() => void) | null = null;

  public constructor(
    centerPosition: Vector2,
    param1Property: TReadOnlyProperty<number>,
    param2Property: TReadOnlyProperty<number>,
    primary1Property: TReadOnlyProperty<Vector2>,
    primary2Property: TReadOnlyProperty<Vector2>,
    strings: LimitingCaseCalloutStrings,
  ) {
    super({ pickable: false, visible: false, tagName: "div" });

    // Wraps rather than shrinking to fit: these sentences name a phenomenon and
    // have to stay readable, and a single long line would reach the medium panel.
    const text = new RichText("", {
      font: new PhetFont(LIMITING_CASE_CALLOUT_NODE_SETTINGS.TEXT_FONT_SIZE),
      fill: FieldBoundaryColors.textColorProperty,
      lineWrap: LIMITING_CASE_CALLOUT_NODE_SETTINGS.TEXT_LINE_WRAP,
      align: "center",
    });
    const background = new Rectangle(
      0,
      0,
      LIMITING_CASE_CALLOUT_NODE_SETTINGS.BACKGROUND_WIDTH,
      LIMITING_CASE_CALLOUT_NODE_SETTINGS.BACKGROUND_HEIGHT,
      {
        cornerRadius: LIMITING_CASE_CALLOUT_NODE_SETTINGS.BACKGROUND_CORNER_RADIUS,
        fill: FieldBoundaryColors.calloutBackgroundColorProperty,
        stroke: FieldBoundaryColors.interfaceStrokeProperty,
        lineWidth: LIMITING_CASE_CALLOUT_NODE_SETTINGS.BACKGROUND_LINE_WIDTH,
      },
    );
    this.children = [background, text];

    text.boundsProperty.link(() => {
      background.setRect(0, 0, text.width + 24, text.height + 14);
      text.center = background.center;
      this.center = centerPosition;
    });

    // The regime, not the raw values, drives the callout — so dragging around
    // inside one regime does not re-fire it.
    const classify = (): LimitingCase =>
      classifyLimitingCase(param1Property.value, param2Property.value, primary1Property.value, primary2Property.value);
    let current = classify();

    const setMessage = (): void => {
      if (current === "none") {
        return;
      }
      const message = strings[current].value;
      text.string = message;
      this.accessibleParagraph = message;
    };

    const show = (): void => {
      setMessage();
      this.visible = true;
      // Silent while the preference hides the callout: a response is only spoken for a visible Node.
      this.addAccessibleResponse(text.string);
      this.hideTimer?.();
      const listener = stepTimer.setTimeout(() => {
        this.visible = false;
        this.hideTimer = null;
      }, CALLOUT_DURATION_MS);
      this.hideTimer = () => {
        stepTimer.clearTimeout(listener);
        this.hideTimer = null;
      };
    };

    // The medium-2 field is derived from every other input, so it is the last to
    // change: listening to it alone never classifies a half-updated state.
    primary2Property.lazyLink(() => {
      const previous = current;
      current = classify();
      if (current === previous) {
        return;
      }
      if (current === "none") {
        this.visible = false;
        this.hideTimer?.();
      } else {
        show();
      }
    });

    // Follow a language change while a caption is up.
    Multilink.lazyMultilink([strings.medium1Dominant, strings.medium2Dominant, strings.matched], setMessage);
  }
}
