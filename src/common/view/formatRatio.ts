/**
 * formatRatio.ts
 *
 * Material contrasts here span four decades each way, so a ratio needs more than
 * a fixed two decimals: ε₂/ε₁ = 0.001 must not read as "0.00".
 */
import { StringUtils } from "scenerystack/phetcommon";

/** Ratios below this are rounding noise (the smallest material ratio is 5e-5). */
const ZERO_RATIO = 1e-7;

/** Two decimals, or as many as two significant figures need: 4.00, 0.25, 0.050, 0.0010. */
export function formatRatio(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude < ZERO_RATIO) {
    return StringUtils.toFixedLTR(0, 2);
  }
  return StringUtils.toFixedLTR(value, Math.max(2, 1 - Math.floor(Math.log10(magnitude))));
}
