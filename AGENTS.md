# AGENTS.md — Field Boundary

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

Original SceneryStack simulation of **Maxwell planar interface boundary conditions**
(electrostatic and magnetostatic). Students drag a primary field tip and adjust
relative permittivity / permeability to see which components stay continuous.

**Not** geometric optics / Snell’s law (see OpticsLab / PhET Bending Light). The
UI borrows a two-media layout, material presets, protractor, and field-line
toggle from that style of sim, but the physics is interface BCs.

Physics notes: `doc/model.md`. Architecture: `doc/implementation-notes.md`.

## Key files

| Area | Location |
|---|---|
| Shared BC math | `src/common/model/interfaceFields.ts` |
| Shared model skeleton | `src/common/model/DualMediaInterfaceModel.ts` |
| Tool toggles | `src/common/model/SharedModel.ts` |
| Shared screen view | `src/common/view/InterfaceScreenView.ts` |
| Screen factory | `src/common/createFieldBoundaryScreen.ts` |
| Electric model / view | `src/electric/model/ElectricModel.ts`, `src/electric/view/ElectricScreenView.ts` |
| Magnetic model / view | `src/magnetic/model/MagneticModel.ts`, `src/magnetic/view/MagneticScreenView.ts` |
| Pillbox / loop tool | `src/common/model/FluxBoxModel.ts`, `src/common/view/FluxBoxNode.ts`, `FluxTallyPanel.ts`, `fluxTally.ts` |
| Play-area nodes | `src/common/view/` (`InterfaceBackgroundNode`, `BoundaryVectorsNode`, `ComponentOverlayNode`, `FieldLinesNode`, `FreeSourceOverlayNode`, `BoundSourceNode`, `LimitingCaseCalloutNode`, `FreeSourceControlPanel`, …) |
| Shared helpers | `displayScale.ts` (arrow scaling + badge), `formatRatio.ts` (significant figures for small ratios), `interfaceMarkers.ts` (charge / current glyphs), `currentDetails.ts` (live a11y description) |
| Colors / strings | `FieldBoundaryColors.ts`, `src/i18n/StringManager.ts` |
| Constants (SI + layout px) | `src/FieldBoundaryConstants.ts` |
| Preferences | `src/preferences/`: `showEquations`, `showLimitingCaseCallouts` (query parameter → `FieldBoundaryPreferencesModel` → Preferences → Simulation checkbox → `InterfaceScreenViewConfig.preferences`) |

### Screens

| Screen | Primary | Companion | Material param |
|---|---|---|---|
| Electric | \(\vec{E}\) | \(\vec{D}=\varepsilon_r\vec{E}\) | \(\varepsilon_r\) |
| Magnetic | \(\vec{H}\) | \(\vec{B}=\mu_r\vec{H}\) | \(\mu_r\) |

## Model

### Model conventions

- \(\varepsilon_0=\mu_0=1\) in sim units; UI exposes relative \(\varepsilon_r\), \(\mu_r\).
- \(\hat{n}=+\hat{y}\) from medium 2 into medium 1; tangential = \(x\).
- Angle \(\theta\) of the primary field is from the normal: \(\tan\theta=E_t/E_n\).
- Medium-2 fields are continuous with medium 1 (point toward \(+\hat{n}\)); drawn in the lower half-plane by anchoring the arrow tip at the interface and the tail at \((-E_t,-E_n)\). For equal media the two arrows are parallel. `medium2DisplayVector` is used only by component-axis overlays.
- Free surface charge \(\sigma_f\) (Electric) and free surface current \(K_f\) (Magnetic, along \(+\hat{z}\)) are adjustable on the interface and default to 0. With \(\sigma_f\ne 0\): \(D_{1n}-D_{2n}=\sigma_f\) (Dₙ discontinuous). With \(K_f\ne 0\): \(H_{2t}-H_{1t}=K_f\) (Hₜ discontinuous). The equation strip and component-overlay highlighting switch to reflect the sourced BC.
- Bound sources (toggle on each screen, default off) via `BoundSourceNode`, hollow dashed glyphs offset from the free markers:
  - Electric: \(\vec{P}=(\varepsilon_r-1)\vec{E}\), \(\sigma_b=P_{2n}-P_{1n}\); explains \(E_{1n}-E_{2n}=\sigma_f+\sigma_b\).
  - Magnetic (dual): \(\vec{M}=(\mu_r-1)\vec{H}\), \(K_b=M_{2t}-M_{1t}\); explains \(B_{2t}-B_{1t}=K_f+K_b\).
- The model-view transform must stay **isotropic**: `MODEL_HALF_HEIGHT` is derived from the play-area aspect ratio, never hard-coded. Anisotropy makes drawn angles disagree with the \(\theta\) readout and the protractor (guarded by `tests/common/view/transform.test.ts`).
- \(\varepsilon_r\) / \(\mu_r\) sliders are logarithmic with per-screen ranges and per-screen presets (`ELECTRIC_PRESETS` / `MAGNETIC_PRESETS`); all arrows are scaled to fit the play area (E₁ and E₂, or H₁ and H₂, share one factor) and show the factor as a `×0.46` badge.
- Gaussian pillbox (Electric) / Amperian loop (Magnetic): draggable along the interface and collapsible in height, with a live per-face tally. Collapsing it turns \(\oint\vec{D}\cdot d\vec{A}=Q_{f,\mathrm{enc}}\) into the boundary condition in front of the student.

### Boundary conditions

```
E₂ₜ = E₁ₜ
ε₁E₁ₙ − ε₂E₂ₙ = σ_f        (σ_f = 0 ⇒ E₂ₙ = (ε₁/ε₂) E₁ₙ)
Dᵢ = εᵢ Eᵢ

H₂ₜ = H₁ₜ + K_f             (K_f along +ẑ; K_f = 0 ⇒ H₂ₜ = H₁ₜ)
H₂ₙ = (μ₁ / μ₂) H₁ₙ
Bᵢ = μᵢ Hᵢ
```

## Accessibility

Follows [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
Screen summaries live in `*ScreenSummaryContent.ts`; a11y strings under `a11y` in locale JSON.
The "current details" region is a live `DerivedProperty` built in `currentDetails.ts` —
keep it dynamic, or a non-visual student hears nothing about the fields themselves.

## Testing

| Path | Covers |
|---|---|
| `tests/common/model/interfaceFields.test.ts` | unit tests |
| `tests/common/model/DualMediaInterfaceModel.test.ts` | reset, presets and angle limits on both models |
| `tests/common/view/displayScale.test.ts` | every arrow end stays in the play area at the range corners |
| `tests/common/view/limitingCase.test.ts` | captions appear only when the fields bear them out |
| `tests/common/view/descriptions.test.ts` | ratio formatting, current details, release messages |
| `tests/browser/interface-screens.spec.ts` | announcements, captions and equation strip in Chromium (`npx playwright test tests/browser`) |
| `tests/preferences.test.ts` | preferences start from the query parameters and reset |
| `tests/common/view/angleArcs.test.ts` | unit tests |
| `tests/common/view/transform.test.ts` | unit tests |
| `tests/common/view/vectorLanes.test.ts` | unit tests |
| `tests/memory-leak.test.ts` | `describeDisposalLeaks` over the sim's disposables (shared harness `tests/helpers/memoryLeak.ts`) |
| `tests/fuzz/fuzz.spec.ts` | template fuzz smoke (pointer + keyboard, `?ea`) — `npm run test:fuzz` |

## Development notes

### Non-goals (v1)

Optical rays / Fresnel / TIR; curved interfaces; time-harmonic waves.

Not yet built: a **Predict mode** (hide the medium-2 arrows, let the student place a
ghost vector, reveal with component-wise feedback). Nothing in the UI currently asks
the student to commit to a prediction.

## Compliance carve-outs

None.
