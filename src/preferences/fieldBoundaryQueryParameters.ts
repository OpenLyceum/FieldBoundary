/**
 * fieldBoundaryQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in FieldBoundaryPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?showEquations=false&showLimitingCaseCallouts=false` to the sim URL.
 */

import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import FieldBoundaryNamespace from "../FieldBoundaryNamespace.js";

const fieldBoundaryQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the boundary-condition equation strip (Eₜ continuous, Dₙ jumps by
   * σ_f, and the E↔H duality line) is shown across the top of both screens. On
   * by default as a reference. Turn it off when students should infer which
   * components stay continuous from the arrows and component overlays alone,
   * then turn it back on to check.
   */
  showEquations: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },

  /**
   * Whether a short caption names the regime (ε₂ ≫ ε₁, ε₁ ≫ ε₂, matched media)
   * when the material sliders enter it. On by default so the extreme cases are
   * signposted. Turn it off when the worksheet asks students to describe and
   * name what happens at the limits themselves.
   */
  showLimitingCaseCallouts: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },
});

FieldBoundaryNamespace.register("fieldBoundaryQueryParameters", fieldBoundaryQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default fieldBoundaryQueryParameters;
