/**
 * BoundaryVectorsNode.ts
 *
 * Primary + companion field arrows in each medium. The primary tip in medium 1
 * is draggable (angle only; magnitude comes from the model slider).
 *
 * The companion (D / B) is a scaled copy of the primary, so it is drawn one
 * lane to the side and as a hollow outline rather than a solid arrow — see
 * `vectorLanes.ts`. Without both, the two arrows are one indistinguishable
 * stack on a single ray.
 */

import { Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { Bounds2, Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import type { Color } from "scenerystack/scenery";
import { Circle, Node, RichDragListener, Text } from "scenerystack/scenery";
import { ArrowNode, PhetFont } from "scenerystack/scenery-phet";
import FieldBoundaryColors from "../../FieldBoundaryColors.js";
import {
  ARROW_HEAD_HEIGHT,
  ARROW_HEAD_WIDTH,
  ARROW_TAIL_WIDTH,
  BOUNDARY_VECTORS_NODE_SETTINGS,
  COMPANION_ARROW_TAIL_WIDTH,
  COMPANION_SCALE_HEADROOM,
  MODEL_HALF_HEIGHT,
  MODEL_HALF_WIDTH,
} from "../../FieldBoundaryConstants.js";
import { fitScale, formatScaleBadge, secondaryScale } from "./displayScale.js";
import { COMPANION_LANE, laneOffset, PRIMARY_LANE } from "./vectorLanes.js";

/** Radius of the field-tip drag knob, and how far its touch and mouse areas reach past it, px. */
const KNOB_RADIUS: number = BOUNDARY_VECTORS_NODE_SETTINGS.KNOB_RADIUS;
const KNOB_TOUCH_DILATION: number = BOUNDARY_VECTORS_NODE_SETTINGS.KNOB_TOUCH_DILATION;
const KNOB_MOUSE_DILATION: number = BOUNDARY_VECTORS_NODE_SETTINGS.KNOB_MOUSE_DILATION;

export type BoundaryVectorsNodeOptions = {
  primaryProperty: TReadOnlyProperty<Vector2>;
  companionProperty: TReadOnlyProperty<Vector2>;
  transmittedPrimaryProperty: TReadOnlyProperty<Vector2>;
  transmittedCompanionProperty: TReadOnlyProperty<Vector2>;
  showPrimaryProperty: TReadOnlyProperty<boolean>;
  showCompanionProperty: TReadOnlyProperty<boolean>;
  primaryColorProperty: TReadOnlyProperty<Color>;
  companionColorProperty: TReadOnlyProperty<Color>;
  primary1Label: TReadOnlyProperty<string>;
  primary2Label: TReadOnlyProperty<string>;
  companion1Label: TReadOnlyProperty<string>;
  companion2Label: TReadOnlyProperty<string>;
  /** Bounds of the medium panels, which the labels steer clear of. */
  panelBoundsProperties: readonly TReadOnlyProperty<Bounds2>[];
  dragAccessibleName: TReadOnlyProperty<string>;
  /** Spoken when the tip is released: the angles it was left at. */
  releaseResponseProperty: TReadOnlyProperty<string>;
  /** Receives the tip in true model units, whatever scale the arrow is drawn at. */
  onPrimaryTip: (tipModel: Vector2) => void;
};

/** Where a label sits relative to the far end of its arrow, px. */
type LabelLayout = {
  xOffset: number;
  yOffset: number;
  /** True puts the label's bottom at the offset, false its top. */
  above: boolean;
  /** Badge next to the label, or on the side of it away from the arrow end. */
  badge: "beside" | "stacked";
};

export class BoundaryVectorsNode extends Node {
  public readonly dragHandle: Node;

  public constructor(modelViewTransform: ModelViewTransform2, options: BoundaryVectorsNodeOptions) {
    super();

    const originView = modelViewTransform.modelToViewPosition(new Vector2(0, 0));

    // Solid = the field you drag. Hollow outline = the quantity derived from it.
    // The fill/outline contrast is what still separates D from E when a student
    // is looking at the arrowheads rather than the tails.
    const primaryArrowOptions = {
      headWidth: ARROW_HEAD_WIDTH,
      headHeight: ARROW_HEAD_HEIGHT,
      tailWidth: ARROW_TAIL_WIDTH,
      stroke: null,
      fill: options.primaryColorProperty,
    };
    const companionArrowOptions = {
      headWidth: ARROW_HEAD_WIDTH - 2,
      headHeight: ARROW_HEAD_HEIGHT - 2,
      tailWidth: COMPANION_ARROW_TAIL_WIDTH,
      stroke: options.companionColorProperty,
      lineWidth: BOUNDARY_VECTORS_NODE_SETTINGS.COMPANION_ARROW_OPTIONS_LINE_WIDTH,
      fill: null,
    };
    const primary1 = new ArrowNode(0, 0, 0, 0, primaryArrowOptions);
    const companion1 = new ArrowNode(0, 0, 0, 0, companionArrowOptions);
    const primary2 = new ArrowNode(0, 0, 0, 0, primaryArrowOptions);
    const companion2 = new ArrowNode(0, 0, 0, 0, companionArrowOptions);

    const labelFont = new PhetFont({ size: BOUNDARY_VECTORS_NODE_SETTINGS.LABEL_FONT_SIZE, weight: "bold" });
    const p1Label = new Text(options.primary1Label, {
      font: labelFont,
      fill: options.primaryColorProperty,
    });
    const c1Label = new Text(options.companion1Label, {
      font: labelFont,
      fill: options.companionColorProperty,
    });
    const p2Label = new Text(options.primary2Label, {
      font: labelFont,
      fill: options.primaryColorProperty,
    });
    const c2Label = new Text(options.companion2Label, {
      font: labelFont,
      fill: options.companionColorProperty,
    });

    // Arrows are shrunk to stay in the play area. Say so on screen — otherwise the
    // drawn lengths invite a false |D| : |E| reading.
    const badgeFont = new PhetFont(BOUNDARY_VECTORS_NODE_SETTINGS.BADGE_FONT_SIZE);
    const c1ScaleBadge = new Text("", { font: badgeFont, fill: options.companionColorProperty });
    const c2ScaleBadge = new Text("", { font: badgeFont, fill: options.companionColorProperty });
    const p1ScaleBadge = new Text("", { font: badgeFont, fill: options.primaryColorProperty });
    const p2ScaleBadge = new Text("", { font: badgeFont, fill: options.primaryColorProperty });

    const knob = new Circle(KNOB_RADIUS, {
      cursor: "pointer",
      fill: options.primaryColorProperty,
      stroke: FieldBoundaryColors.dragKnobStrokeProperty,
      lineWidth: 1,
      tagName: "div",
      focusable: true,
      focusHighlight: Shape.circle(0, 0, KNOB_RADIUS + 5),
      accessibleName: options.dragAccessibleName,
    });

    // The drawn knob is small; a larger target makes it easy to grab by touch.
    knob.touchArea = knob.localBounds.dilated(KNOB_TOUCH_DILATION);
    knob.mouseArea = knob.localBounds.dilated(KNOB_MOUSE_DILATION);
    this.dragHandle = knob;
    // Only the knob takes input. This layer is drawn ABOVE the medium panels so
    // the tip stays grabbable at large magnitude (it otherwise lands under the
    // upper-right panel around θ ≈ 40–65°), and non-pickable arrows and labels
    // mean crossing a panel does not steal that panel's clicks.
    for (const decoration of [primary1, primary2, companion1, companion2]) {
      decoration.pickable = false;
    }
    for (const label of [p1Label, p2Label, c1Label, c2Label, p1ScaleBadge, p2ScaleBadge, c1ScaleBadge, c2ScaleBadge]) {
      label.pickable = false;
    }

    // Grouped into per-quantity layers so a toggle flips one Node rather than
    // each member: `update` below still writes `.visible` on the scale badges,
    // and writing that on a node whose own visibleProperty is bound to a shared
    // toggle would flip the toggle itself.
    // The scales below already keep the arrows inside the play area; the clip is a
    // safeguard so that nothing here can ever paint over the control panels.
    const playBounds = modelViewTransform.modelToViewBounds(
      new Bounds2(-MODEL_HALF_WIDTH, -MODEL_HALF_HEIGHT, MODEL_HALF_WIDTH, MODEL_HALF_HEIGHT),
    );
    const clipArea = Shape.bounds(playBounds);
    const companionLayer = new Node({
      clipArea,
      visibleProperty: options.showCompanionProperty,
      children: [companion1, companion2, c1Label, c2Label, c1ScaleBadge, c2ScaleBadge],
    });
    const primaryLayer = new Node({
      clipArea,
      visibleProperty: options.showPrimaryProperty,
      children: [primary1, primary2, p1Label, p2Label, p1ScaleBadge, p2ScaleBadge],
    });
    // Knob last and always visible: it is the only way to change the field
    // angle, so hiding the primary arrow must not take the control away with it.
    this.children = [companionLayer, primaryLayer, knob];

    // `lane` shifts the whole arrow sideways so collinear quantities do not
    // stack; it never changes the arrow's length or angle. Lane 0 keeps the
    // primary on the true anchor, where the drag knob and the component
    // projections expect it.
    const setArrow = (arrow: ArrowNode, physicsTip: Vector2, lane: number): Vector2 => {
      const tipView = modelViewTransform.modelToViewPosition(physicsTip);
      const shift = laneOffset(tipView.minus(originView), lane);
      const tail = originView.plus(shift);
      const tip = tipView.plus(shift);
      arrow.setTailAndTip(tail.x, tail.y, tip.x, tip.y);
      return tip;
    };

    // Medium-2 fields physically point toward +n̂ (up, into medium 1) so the field
    // is continuous across the boundary. To draw them in the lower half-plane we
    // anchor the tip at the interface and put the tail at the negated physics
    // vector; the arrow then points along the field, matching medium 1. For equal
    // media the two arrows are parallel, forming one continuous field line.
    const setArrowMedium2 = (arrow: ArrowNode, physics: Vector2, lane: number): Vector2 => {
      const tailView = modelViewTransform.modelToViewPosition(physics.timesScalar(-1));
      // Offset from the arrow's own tail→tip direction, which points the same way
      // as its medium-1 partner — so a given lane stays on one side of the ray
      // across the whole picture.
      const shift = laneOffset(originView.minus(tailView), lane);
      const tail = tailView.plus(shift);
      const tip = originView.plus(shift);
      arrow.setTailAndTip(tail.x, tail.y, tip.x, tip.y);
      return tail;
    };

    // Put a label and its badge beside the far end of their arrow: on the right, or
    // on the left when a medium panel is in the way. Then keep both in the play area.
    const placeLabel = (label: Text, badge: Text, end: Vector2, layout: LabelLayout): void => {
      const put = (side: 1 | -1): Bounds2 => {
        const y = end.y + layout.yOffset;
        const x = end.x + side * layout.xOffset;
        if (layout.above) {
          label.bottom = y;
        } else {
          label.top = y;
        }
        if (side === 1) {
          label.left = x;
        } else {
          label.right = x;
        }
        if (layout.badge === "beside") {
          badge.centerY = label.centerY;
          if (side === 1) {
            badge.left = label.right + BOUNDARY_VECTORS_NODE_SETTINGS.PRIMARY_BADGE_X_OFFSET;
          } else {
            badge.right = label.left - BOUNDARY_VECTORS_NODE_SETTINGS.PRIMARY_BADGE_X_OFFSET;
          }
        } else {
          if (side === 1) {
            badge.left = label.left;
          } else {
            badge.right = label.right;
          }
          if (layout.above) {
            badge.bottom = label.top - 1;
          } else {
            badge.top = label.bottom + 1;
          }
        }
        return badge.visible ? label.bounds.union(badge.bounds) : label.bounds;
      };

      let bounds = put(1);
      if (options.panelBoundsProperties.some((panelBounds) => panelBounds.value.intersectsBounds(bounds))) {
        bounds = put(-1);
      }
      const dx = Math.max(0, playBounds.minX - bounds.minX) - Math.max(0, bounds.maxX - playBounds.maxX);
      const dy = Math.max(0, playBounds.minY - bounds.minY) - Math.max(0, bounds.maxY - playBounds.maxY);
      label.translate(dx, dy);
      badge.translate(dx, dy);
    };

    /** Factor the primary arrows are currently drawn at. */
    let primaryScale = 1;

    const update = (): void => {
      const p1 = options.primaryProperty.value;
      const c1 = options.companionProperty.value;
      const p2 = options.transmittedPrimaryProperty.value;
      const c2 = options.transmittedCompanionProperty.value;
      primaryScale = fitScale([p1, p2]);
      const scale = secondaryScale([c1, c2], [p1, p2], COMPANION_SCALE_HEADROOM);

      const tipP1 = setArrow(primary1, p1.timesScalar(primaryScale), PRIMARY_LANE);
      const tipC1 = setArrow(companion1, c1.timesScalar(scale), COMPANION_LANE);
      const tailP2 = setArrowMedium2(primary2, p2.timesScalar(primaryScale), PRIMARY_LANE);
      const tailC2 = setArrowMedium2(companion2, c2.timesScalar(scale), COMPANION_LANE);

      knob.center = tipP1;

      const badge = formatScaleBadge(scale);
      c1ScaleBadge.string = badge;
      c2ScaleBadge.string = badge;
      c1ScaleBadge.visible = badge.length > 0;
      c2ScaleBadge.visible = badge.length > 0;

      const primaryBadge = formatScaleBadge(primaryScale);
      p1ScaleBadge.string = primaryBadge;
      p2ScaleBadge.string = primaryBadge;
      p1ScaleBadge.visible = primaryBadge.length > 0;
      p2ScaleBadge.visible = primaryBadge.length > 0;

      placeLabel(p1Label, p1ScaleBadge, tipP1, {
        xOffset: BOUNDARY_VECTORS_NODE_SETTINGS.P1_LABEL_X_OFFSET,
        yOffset: BOUNDARY_VECTORS_NODE_SETTINGS.P1_LABEL_Y_OFFSET,
        above: true,
        badge: "beside",
      });
      placeLabel(p2Label, p2ScaleBadge, tailP2, {
        xOffset: BOUNDARY_VECTORS_NODE_SETTINGS.P2_LABEL_X_OFFSET,
        yOffset: BOUNDARY_VECTORS_NODE_SETTINGS.P2_LABEL_Y_OFFSET,
        above: false,
        badge: "beside",
      });
      placeLabel(c1Label, c1ScaleBadge, tipC1, {
        xOffset: BOUNDARY_VECTORS_NODE_SETTINGS.C1_LABEL_X_OFFSET,
        yOffset: BOUNDARY_VECTORS_NODE_SETTINGS.C1_LABEL_Y_OFFSET,
        above: false,
        badge: "stacked",
      });
      placeLabel(c2Label, c2ScaleBadge, tailC2, {
        xOffset: BOUNDARY_VECTORS_NODE_SETTINGS.C2_LABEL_X_OFFSET,
        yOffset: BOUNDARY_VECTORS_NODE_SETTINGS.C2_LABEL_Y_OFFSET,
        above: true,
        badge: "stacked",
      });
    };

    Multilink.multilink(
      [
        options.primaryProperty,
        options.companionProperty,
        options.transmittedPrimaryProperty,
        options.transmittedCompanionProperty,
      ],
      update,
    );
    // The panels resize with the language.
    for (const panelBoundsProperty of options.panelBoundsProperties) {
      panelBoundsProperty.lazyLink(update);
    }

    // The knob rides the drawn tip, so undo the display scale to get the true one.
    const applyPointerDrag = (viewPoint: Vector2): void => {
      options.onPrimaryTip(modelViewTransform.viewToModelPosition(viewPoint).timesScalar(1 / primaryScale));
    };

    // Arrow keys step from the tip at its true length. Stepping from the drawn tip
    // would turn a strongly shrunken arrow by a wild angle on every key press.
    const applyKeyboardDrag = (viewDelta: Vector2): void => {
      options.onPrimaryTip(options.primaryProperty.value.plus(modelViewTransform.viewToModelDelta(viewDelta)));
    };

    knob.addInputListener(
      new RichDragListener({
        // On release rather than while dragging, so the angles are heard once.
        end: () => knob.addAccessibleResponse(options.releaseResponseProperty.value),
        dragListenerOptions: {
          drag: (event) => {
            applyPointerDrag(knob.globalToParentPoint(event.pointer.point));
          },
        },
        keyboardDragListenerOptions: {
          dragSpeed: 80,
          shiftDragSpeed: 30,
          drag: (_event, listener) => {
            applyKeyboardDrag(listener.modelDelta);
          },
        },
      }),
    );
  }
}
