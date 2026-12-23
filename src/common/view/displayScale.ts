/**
 * displayScale.ts
 *
 * One implementation of the rules that keep every arrow inside the play area,
 * shared by the vector, component-overlay, and bound-source layers:
 *   • E₁ and E₂ (or H₁ and H₂) share one factor that fits both;
 *   • the secondary pairs (D / B, P / M) share another, measured against the
 *     fitted primaries, so large εᵣ / μᵣ do not bury them.
 *
 * The factor is deliberately surfaced in the UI via `formatScaleBadge`:
 * comparing arrow lengths is the most natural thing a student does with two
 * arrows, so a silent rescale rewards a false inference about |D| versus |E|.
 */
import type { Vector2 } from "scenerystack/dot";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { VECTOR_FIT_HALF_HEIGHT, VECTOR_FIT_HALF_WIDTH } from "../../FieldBoundaryConstants.js";

/**
 * Largest factor ≤ 1 that keeps every vector, drawn from the origin in either
 * direction, inside the play area.
 */
export function fitScale(vectors: readonly Vector2[]): number {
  const maxX = Math.max(...vectors.map((v) => Math.abs(v.x)), 1e-6);
  const maxY = Math.max(...vectors.map((v) => Math.abs(v.y)), 1e-6);
  return Math.min(1, VECTOR_FIT_HALF_WIDTH / maxX, VECTOR_FIT_HALF_HEIGHT / maxY);
}

/**
 * Largest factor ≤ 1 that keeps every vector in `secondaries` inside the play
 * area and within `headroom` times the longest primary *as drawn*.
 */
export function secondaryScale(
  secondaries: readonly Vector2[],
  primaries: readonly Vector2[],
  headroom: number,
): number {
  const maxSecondary = Math.max(...secondaries.map((v) => v.magnitude), 1e-6);
  const maxPrimary = Math.max(...primaries.map((v) => v.magnitude), 1e-6) * fitScale(primaries);
  return Math.min(fitScale(secondaries), (maxPrimary * headroom) / maxSecondary);
}

/** True when the scale factor is close enough to 1 that no badge is warranted. */
function isUnityScale(scale: number): boolean {
  return scale > 0.995;
}

/**
 * Badge text for a display scale, e.g. "×0.25". Empty when the arrows are drawn
 * at true relative length.
 */
export function formatScaleBadge(scale: number): string {
  if (isUnityScale(scale)) {
    return "";
  }
  if (scale >= 0.01) {
    return `×${StringUtils.toFixedLTR(scale, 2)}`;
  }

  // Tiny scales in e-notation ("×2.5e-3"), built with dot's toFixed rather than
  // the native toExponential.
  let exponent = Math.floor(Math.log10(scale));
  let mantissa = Number(toFixed(scale / 10 ** exponent, 1));
  if (mantissa >= 10) {
    mantissa /= 10;
    exponent += 1;
  }
  return `×${toFixed(mantissa, 1)}e${exponent}`;
}
