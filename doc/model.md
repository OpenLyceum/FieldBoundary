# Field Boundary — Model

See the [implementation notes](implementation-notes.md) for the shared calculation and display scales.

## Overview

**Electric** compares E and D across two media. **Magnetic** compares H and B. Drag
the upper field tip to change its angle, set its magnitude separately, and vary the
materials or the free surface source. Students can resolve each vector into components,
measure angles with a protractor and compare the flux or circulation with the enclosed source.

## Quantities and units

The simulation sets ε₀ = μ₀ = 1 and uses arbitrary field and length units. Relative
material parameters are dimensionless. Both media have logarithmic material controls.

| Control | Range | Initial setting |
|---|---|---|
| Upper field magnitude | 0.8–3.5 | 2.2 |
| Upper angle from normal | ±(π/2 − 0.12) rad | π/5 rad (36°) |
| Relative permittivity | 1–1,000 | 1 above, 4 below |
| Relative permeability | 1–20,000 | 1 above, 4 below |
| Free surface charge or current | −2 to 2 | 0 |

Electric presets represent vacuum (1), glass (5), water (80) and a conductor-like
limit (1,000). Magnetic presets represent air (1), ferrite (1,000), iron (5,000)
and mu-metal (20,000). Both screens start with a custom lower medium.

## Coordinates

- Origin on the interface. \(+x\) tangential. \(+\hat{n}=+\hat{y}\) into medium 1 (upper half-plane).
- Medium 1: \(y>0\). Medium 2: \(y<0\).
- Primary angle \(\theta\) is measured from \(\hat{n}\) toward \(+\hat{x}\):
  \(E_t = |E|\sin\theta\), \(E_n = |E|\cos\theta\).

## Electric

With \(\varepsilon=\varepsilon_r\) (\(\varepsilon_0=1\)) and free surface charge
density \(\sigma_f\) on the interface:

\[
E_{2t}=E_{1t},\qquad
\varepsilon_1 E_{1n}-\varepsilon_2 E_{2n}=\sigma_f
\;\;\Rightarrow\;\;
E_{2n}=\frac{\varepsilon_1 E_{1n}-\sigma_f}{\varepsilon_2},\qquad
\vec{D}_i=\varepsilon_i\vec{E}_i.
\]

With \(\sigma_f=0\): \(D_{1n}=D_{2n}\) and \(D_{2t}/D_{1t}=\varepsilon_2/\varepsilon_1\).
With \(\sigma_f\ne 0\): \(D_{1n}-D_{2n}=\sigma_f\). Large positive \(\sigma_f\) can
reverse \(E_{2n}\) so the medium-2 field points away from medium 1.

Polarization \(\vec{P}_i=(\varepsilon_i-1)\vec{E}_i\) leaves a bound surface charge
on the interface (from \(\rho_b=-\nabla\cdot\vec P\) with \(\hat n\) from medium 2 into medium 1)

\[
\sigma_b=P_{2n}-P_{1n},
\]

so \(E_{1n}-E_{2n}=\sigma_f+\sigma_b\): the normal \(E\) jump equals the total
(free plus bound) surface charge. Vacuum (\(\varepsilon=1\)) has \(\vec{P}=0\).
Equal media with \(\sigma_f=0\) have \(\sigma_b=0\).

Where the ratio is defined, the angles from the normal satisfy

\[
\frac{\tan\theta_2}{\tan\theta_1}=\frac{\varepsilon_2 E_{1n}}{\varepsilon_1 E_{1n}-\sigma_f},
\]

which reduces to \(\varepsilon_2/\varepsilon_1\) when \(\sigma_f=0\).

## Magnetic

With \(\mu=\mu_r\) (\(\mu_0=1\)) and free surface current density \(K_f\) along
\(+\hat z\) (out of the t–n page):

\[
\hat n\times(\vec H_1-\vec H_2)=K_f\hat z
\;\;\Rightarrow\;\;
H_{2t}=H_{1t}+K_f,\qquad
B_{1n}=B_{2n}\;\;\Rightarrow\;\;H_{2n}=\frac{\mu_1}{\mu_2}H_{1n},\qquad
\vec{B}_i=\mu_i\vec{H}_i.
\]

With \(K_f=0\): \(H_{1t}=H_{2t}\). Positive \(K_f\) (⊙, out of page) increases
\(H_{2t}\). Negative \(K_f\) (⊗, into page) decreases it.

Magnetization \(\vec{M}_i=(\mu_i-1)\vec{H}_i\) leaves a bound surface current
(scalar along \(+\hat z\))

\[
K_b=M_{2t}-M_{1t},
\]

so \(B_{2t}-B_{1t}=K_f+K_b\): the tangential \(B\) jump is the *total* surface
current, exactly as the normal \(E\) jump is the total surface charge. This is the
dual of \(\sigma_b=P_{2n}-P_{1n}\). Air (\(\mu=1\)) has \(\vec{M}=0\). Equal
media with \(K_f=0\) have \(K_b=0\).

## Integral laws (pillbox / loop)

The boundary conditions follow from the integral laws applied to a region
straddling the interface, of width \(w=2.4\) and half-height \(h\) adjustable from 0.05 to 1.6
(initially 0.9). The pillbox has unit depth.

Gaussian pillbox, \(\oint\vec{D}\cdot d\vec{A}=Q_{f,\mathrm{enc}}\):

\[
\underbrace{D_{1n}w}_{\text{top}}\;\underbrace{-\,D_{2n}w}_{\text{bottom}}\;
+\;\underbrace{(D_{1t}+D_{2t})h-(D_{1t}+D_{2t})h}_{\text{sides}}=\sigma_f w .
\]

Amperian loop (counterclockwise, \(\hat z\) out of page),
\(\oint\vec{H}\cdot d\vec{l}=I_{f,\mathrm{enc}}\):

\[
\underbrace{H_{2t}w}_{\text{bottom}}\;\underbrace{-\,H_{1t}w}_{\text{top}}\;
+\;\underbrace{(H_{1n}+H_{2n})h-(H_{1n}+H_{2n})h}_{\text{sides}}=K_f w .
\]

For uniform fields the two side terms are equal and opposite, so they cancel
exactly. Each is individually proportional to \(h\) and vanishes as the region
collapses onto the interface. Dividing by \(w\) recovers
\(D_{1n}-D_{2n}=\sigma_f\) and \(H_{2t}-H_{1t}=K_f\).

## Reading the diagram

Only the specified components are continuous. For a positive lower normal component,
the lower arrow points up to the interface. If the electric normal component reverses,
the arrow points down to the interface from above. Read the medium labels as well as
the arrow locations. The line overlay shows orientations at nine interface locations.
It cannot indicate direction or source strength. Use the arrows and the free-source
markers (+/− for charge and ⊙/⊗ for current) for those distinctions.

Parallel arrows occupy separate lanes. A multiplier beside the label gives the display
scale for shortened companion and polarization or magnetization vectors. The dashed
components follow the scaled arrows. The optional bound-source markers are hollow.

## Simplifications and assumptions

The fields are uniform in each linear, isotropic half-space and respond instantly.
The presets illustrate constant material ratios. The high-permittivity limit still
allows a tangential electric field. Magnetic saturation and hysteresis are absent.
The side contributions cancel at every height. Zero height is a mathematical limit
beyond the tool's smallest setting.

## References

- Gauss's law for electric displacement and Ampère's magnetostatic law for H give the
  integral balances above. The simulation's normalization, jump signs and per-face
  calculations are specified in `src/common/model/interfaceFields.ts`.
- `src/common/model/MaterialPresets.ts` defines the illustrative material values.
