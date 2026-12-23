# Field Boundary — Implementation Notes

The [model](model.md) derives the jump conditions and explains the sign convention for bound charge.

## Architecture

Two screens — Electric (`src/electric/`) and Magnetic (`src/magnetic/`) — share:

- BC helpers in `src/common/model/interfaceFields.ts` (refraction, bound sources,
  and the pillbox / loop tallies)
- Model skeleton in `src/common/model/DualMediaInterfaceModel.ts`
  (`src/electric/model/ElectricModel.ts` and `src/magnetic/model/MagneticModel.ts`
  supply the refraction law and keep public `e*` / `h*` aliases)
- Play-area layout in `src/common/view/InterfaceScreenView.ts`
  (thin `src/electric/view/ElectricScreenView.ts` and
  `src/magnetic/view/MagneticScreenView.ts` map model → config)
- Screen wiring via `fieldBoundaryScreenSuperArgs` in
  `src/common/createFieldBoundaryScreen.ts`
- Shared a11y: `FieldBoundaryKeyboardHelpContent`,
  `FieldBoundaryScreenSummaryContent`, `currentDetails.ts`
- View widgets under `src/common/view/` and tool toggles on `SharedModel`

Each screen owns a `SharedModel` (components / field lines / protractor / angles /
surface normal / pillbox-loop state). The Angles toggle shows both the θ₁/θ₂
readout and the play-area arcs from the surface normal. The bound-source
visibility Property lives on the screen model: `showBoundChargeProperty` on
`ElectricModel`, `showBoundCurrentProperty` on `MagneticModel`.

State flow (Electric):

1. User sets `e1AngleProperty` / `e1MagnitudeProperty` (drag tip or magnitude slider)
   and optional `surfaceChargeProperty` (σ_f).
2. `DualMediaInterfaceModel` derives `primary1Property` (`e1Property`) from angle and
   magnitude, derives a single `refractionProperty` via `refractElectric`, and exposes
   read-only `DerivedProperty` projections (`e2Property`, `d1Property`, `d2Property`),
   while `ElectricModel` projects `p1Property`, `p2Property`, and `boundChargeProperty`
   from that same refraction result.
3. View nodes multilink those Properties onto `ArrowNode`s, dashed components, a
   `CanvasNode` field-line lattice, `FreeSourceOverlayNode` charge glyphs, and
   `BoundSourceNode` polarization arrows + hollow σ_b glyphs.
   `EquationStripNode` / `ComponentOverlayNode` switch highlighting when σ_f ≠ 0.

Magnetic (`src/magnetic/`) mirrors the same `DerivedProperty` chain with `refractMagnetic`,
`surfaceCurrentProperty` (K_f), and the dual bound-source projections (`m1Property`,
`m2Property`, `boundCurrentProperty`).

## Key design decisions

Keep a single refraction result per parameter change. The bound-source layer,
component highlights and integral tally must all use the same fields. In particular,
`boundSurfaceCharge` returns P₂ₙ − P₁ₙ, the physical bound sheet charge added to
σ_f in E₁ₙ − E₂ₙ = σ_f + σ_b (dual of B₂ₜ − B₁ₜ = K_f + K_b). Changing just the
marker sign would make the readouts disagree.

### Keep the transform isotropic

`ModelViewTransform2.createRectangleInvertedYMapping` fits a model rectangle to
the play-area rectangle using **independent** x and y scales. `MODEL_HALF_HEIGHT`
is therefore *derived* from `PLAY_AREA_WIDTH / PLAY_AREA_HEIGHT` rather than
hard-coded, and `InterfaceScreenView` builds `playBounds` from the same
constants, so px/unit is identical in both axes.

Unequal scales would make the measured angle disagree with the readout and protractor.
`BoundaryVectorsNode` places a lower vector's tail at its negative and its tip at the
origin before applying the lane offset. When E₂ₙ becomes negative this puts the tail
above the boundary. `FieldLinesNode` clips unoriented segments to each half-plane
independently. At nearly zero normal component it draws a short horizontal segment,
even for a zero vector.

## Interaction

- Drag handle on \(\vec{E}_1\) / \(\vec{H}_1\) tip changes **angle only**; magnitude is a slider (reduces degrees of freedom).
- Material presets are per screen (`ELECTRIC_PRESETS` / `MAGNETIC_PRESETS`): a
  shared list is degenerate on Magnetic, where every ordinary dielectric has
  μᵣ ≈ 1. Moving the slider marks the medium **Custom** (guarded so preset applies
  do not flip the combo).
- The εᵣ / μᵣ sliders are **logarithmic** (`MappedProperty` over log₁₀ with decade
  ticks): this gives equal travel to equal ratios.
- Free-source sliders (`FreeSourceControlPanel`) default to 0 so the source-free
  BC is the first impression; nonzero values draw interface glyphs and rewrite the
  equation strip jump term.
- The protractor has drag bounds and is restored by `InterfaceScreenView.reset()`
  (position and rotation are view-only state).

## Arrow scaling

The vector, component and bound-source layers all use `displayScale.ts`. No factor
ever exceeds one.

- `fitScale` gives E₁ and E₂ (or H₁ and H₂) one shared factor that fits both in the
  play area, with room for labels (`VECTOR_FIT_HALF_WIDTH` / `VECTOR_FIT_HALF_HEIGHT`).
- `secondaryScale` gives D / B a shared factor that fits the play area and keeps the
  longer one within 1.15 times the longer primary *as drawn*. P / M use 0.95.

Each factor is shown as a badge, suppressed above 0.995. This preserves angles and
within-pair comparisons. When medium 1 has a far higher ε or μ, the medium-1 primary
shrinks to a dot under its knob. A pointer drag divides out the scale, and arrow keys
step from the true tip, so the angle control behaves the same at any scale. The layers
are also clipped to the play area as a safeguard.

## Gaussian pillbox / Amperian loop

`FluxBoxModel` (on `SharedModel`) holds the box position and half-height;
`createFluxTallyProperty` derives the per-face tally from the pure functions
`pillboxFlux` / `amperianCirculation`; `FluxBoxNode` draws the box with each
contribution on its edge, and `FluxTallyPanel` shows the full ledger. Collapsing
the box is the point — the individual side terms shrink with height while their sum
stays zero. The total already equals the enclosed source at full height.

## Preferences and query parameters

Both are live preferences (Preferences → Simulation checkboxes), initialized from
`src/preferences/fieldBoundaryQueryParameters.ts`:

| Query parameter | Type | Default | Effect |
|---|---|---|---|
| `showEquations` | boolean | `true` | Shows the boundary-condition equation strip on both screens. Off: students infer which components are continuous from the arrows and overlays. |
| `showLimitingCaseCallouts` | boolean | `true` | Shows the timed caption that names a regime (ε₂ ≫ ε₁, ε₁ ≫ ε₂, matched) when the materials enter it and the fields match the caption. |

`main.ts` builds one `FieldBoundaryPreferencesModel` and passes it positionally to
`ElectricScreen` / `MagneticScreen`; `fieldBoundaryScreenSuperArgs` hands it to each view,
which puts it on `InterfaceScreenViewConfig.preferences`. The equation strip binds its
`visibleProperty` to `showEquationsProperty`. `LimitingCaseCalloutNode` sets its own
`visible` on a timer, so it sits inside a parent `Node` bound to
`showLimitingCaseCalloutsProperty`; the callout keeps tracking the regime while hidden.
Hiding the strip also removes its `accessibleParagraph` from the PDOM.

## Accessibility

- `currentDetails.ts` builds the screen-summary "current details" region as a
  `DerivedProperty` over model state (angles, materials, which component is
  continuous, the free source, the bound source, and reversal). A static string
  here means a non-visual student learns nothing about the fields.
- The equation strip, angle readout, and flux tally panel carry
  `accessibleParagraph`; sliders carry `accessibleHelpText` and
  `pdomCreateAriaValueText` so a value is announced with its quantity and unit.
- `addAccessibleResponse` fires when a component in medium 2 starts or stops opposing
  medium 1, when the field tip is released (both angles), when the pillbox / loop or its
  height handle is released (the tally), and when a limiting-case caption appears.
- Traversal order is set on `pdomPlayAreaNode` (field tip, protractor, flux box) and
  `pdomControlAreaNode` (panels, Reset All), so the Play Area and Control Area headings
  each hold their own content.
- The protractor is focusable: arrows/WASD move it (its `RichDragListener`) and Q / E
  rotate it (`FieldBoundaryHotkeyData.ROTATE_PROTRACTOR`, also shown in keyboard help).

## Testing

- `tests/common/model/interfaceFields.test.ts` — continuity, scaling, the
  tanθ identity, σ_f / K_f jumps, bound charge and bound current identities, and
  the pillbox / loop integral laws.
- `tests/common/model/DualMediaInterfaceModel.test.ts` — reset, presets, angle limits.
- `tests/common/view/displayScale.test.ts`, `limitingCase.test.ts` and `descriptions.test.ts` —
  arrow fit, caption conditions, and spoken text.
- `tests/browser/interface-screens.spec.ts` — announcements and captions in Chromium.
- `tests/common/view/transform.test.ts` — model-view isotropy.
- `tests/preferences.test.ts` — the preferences start from the query parameters and reset to them.
- `tests/common/view/angleArcs.test.ts` and `tests/common/view/vectorLanes.test.ts` —
  angle-arc geometry and collinear vector lane offsets.
- Check a reversal at the initial Electric settings by increasing σ_f to 2.
  The normal field in medium 2 should change sign. Compare the spoken reversal,
  label placement, and pillbox sum while reducing the half-height.
