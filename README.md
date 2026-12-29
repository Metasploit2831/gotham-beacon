# Gotham Beacon

## [▶ Play the live interactive demo](https://metasploit2831.github.io/gotham-beacon/)

**Sound on. Click the button to charge the lens and project the signal.**

The live site uses the same production app as the local preview, including the playground controls, original sound effects, and responsive interactions.

A tactile, cinematic signal instrument. Click the compact smoked-glass capsule once to power up, charge the mechanical iris, and automatically project a sweeping pearl-white bat signal. Built with React 19, TypeScript, Vite, CSS, SVG, and original Web Audio synthesis.

## Run

Requires Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To build and preview production:

```sh
npm run build
npm run preview
```

The static output is in `dist/` and can be hosted on any static web server.

## Interaction

- **Mouse or touch:** click or tap once. Charging and projection run automatically; click again when active to deactivate. Additional clicks during power-up are ignored.
- **Keyboard:** focus the capsule with Tab and press Space or Enter once. Escape resets from anywhere.
- **Replay:** restart the complete automatic power-up and projection sequence.
- **Controls:** adjust sound, volume, beam and glow. Open Fine-tune for charge duration (0.5–3 seconds), motion speed (0.5–2×), and the background grid.
- **Reset:** immediately cancels pending work, fades and stops audio, closes the iris, and clears charge. It preserves your chosen settings.
- **Reduced motion:** the system preference stops the beam sweep, fog drift, particles, and transition movement. A static projection and accessible announcements remain available.

Sound initializes on the first deliberate interaction. Hover ticks begin after that interaction, subject to the browser's audio policy. Audio is synthesized locally using layered oscillators, filtered noise, stereo motion, gain envelopes, and a high-pass filter with a master compressor. Charging combines detuned sawtooth carriers, accelerating flutter, metallic frequency modulation, and noise texture. The iris has short opposing servos and dry catches; ignition layers a bass piston, electrical snap, and widening air rush. A gently modulated, filtered two-oscillator hum sustains the active beam. A brief charging vibration and ignition recoil follow the sound; reduced motion removes both. There are no samples, movie audio, melodies, or music. A single set of hum oscillators is maintained; deactivation, lost window focus, reset, and unmount stop the appropriate sources. A browser without available audio still runs the full visual interaction.

The canvas fades to charcoal when projection starts and stays dark through shutdown, then returns to the light canvas. The minimal graphite shell and recessed lens receive localized pearl-blue bounce light; the beam layers soft falloff, procedural fog density, and drifting mist within a single Canvas light field. A bat-shaped gobo removes light from a luminous projected disc and rim within the far fog volume. The beam and its image share the same drifting density texture, while layered bloom scatters into the surrounding fog. The desktop beam rises at approximately 43°, with a source-to-image distance of about three signal diameters. Its circular image has slight vertical foreshortening and an 18° clockwise tilt matching the supplied reference. A clearly visible, approximately six-second sweep, subtle brightness pulse, and endpoint-following light spill keep the projection animated; narrow screens use a steeper ray to preserve viewport bounds. These effects follow the Beam and Glow controls and respect reduced motion.

## Components and customization

- `src/GothamBeacon.tsx`: state machine and interaction orchestration. The seven runtime phases are `idle`, `hover`, `charging`, `charged`, `activating`, `active`, and `deactivating`. Reset is a cancellation operation with a brief eighth-step announcement before standby.
- `src/types.ts`: initial volume, beam, glow, charge duration, motion speed, and grid settings.
- `src/components/BeaconButton.tsx`: native click/tap and keyboard input, glass, a minimal graphite housing, and the embedded lens.
- `src/components/MechanicalIris.tsx`: eight curved, overlapping SVG blades, optical rings, and clockwise charge indicator.
- `src/components/SignalBeam.tsx` and `BatProjection.tsx`: a Canvas scattering field with drifting density, optical streaks, dust, and source bloom. The bat is a perspective-transformed optical mask subtracted from the same field, with a luminous projected rim. A tangent envelope clips the beam and bloom to the circular image, preventing rays from extending past the rim. The shared field and mask sweep together around the measured lens center. The active lens has no colored progress border; the button contains only the bat glyph and “Gotham Beacon,” with no divider, subtitle, or text underlines. Keyboard focus uses a soft glow on the glyph and name.
- `src/AudioEngine.ts`: original gadget sound palette, voice tracking, gain envelopes, and loop lifecycle.
- `src/components/PlaygroundControls.tsx`: accessible playground controls.
- `src/components/BlueprintBackground.tsx`: grid, drafting crosshairs, grain, halftone atmosphere, and the animated night backdrop.
- `src/styles.css`: material rendering, motion timings, typography, and mobile geometry. The Canvas measures the actual lens center and scene size using ResizeObserver, so the smaller button stays precisely aligned with its projection at every breakpoint. Beam length, spread, and sweep adapt to narrow viewports. Rendering is capped at 1.75 device pixels per CSS pixel.

The CSS variables `--beam-intensity`, `--glow-intensity`, `--motion-duration`, `--iris-duration`, and `--exit-duration` connect controls to visuals. Charge duration controls the automatic power-up delay and remains independent of motion speed. Default timings are 150–250ms hover, 100ms press, 1500ms charge, 350ms iris, 600ms ignition, an approximately 5.7-second sweep, and 500ms shutdown.

DM Sans and IBM Plex Mono load from Google Fonts, with local Arial and monospace fallbacks. All graphical assets and sounds are procedural and remain available offline after the app is loaded.

## Verification

```sh
npx playwright install chromium
npm test
```

Tests cover one-click/tap activation, automatic charging, rapid clicks, keyboard input, lost focus, Escape, reset, replay, every playground setting, smaller button dimensions, mobile projection bounds, a moving endpoint with a fixed lens anchor, actual light-versus-gobo pixel samples, reduced motion, and audio source cleanup. To use an existing Chromium executable, set `PLAYWRIGHT_CHROMIUM_PATH` when running the tests.

`npm run build` performs strict TypeScript checking and produces the optimized Vite build.

## Live playground and playable embeds

- [Full playground](https://metasploit2831.github.io/gotham-beacon/)
- [Playable component](https://metasploit2831.github.io/gotham-beacon/?embed=component)
- [Interactive background](https://metasploit2831.github.io/gotham-beacon/?embed=background)

Sound, beam, and glow start at **100%**. Sound still starts only after a deliberate click or key press. The component mode removes the surrounding portfolio interface; background mode keeps a full-page dark canvas. Both retain the same one-click activation, keyboard interaction, and a mute control.

Embed the component in any site:

```html
<iframe
  src="https://metasploit2831.github.io/gotham-beacon/?embed=component"
  title="Gotham Beacon interactive component"
  width="100%"
  height="560"
  style="border:0;border-radius:16px"
  allow="autoplay"
  loading="lazy"
></iframe>
```

For an interactive background, use `?embed=background` and size the iframe to your section or viewport. Keep pointer events enabled so visitors can activate the beacon. Audio remains subject to browser gesture rules.

To reuse the React component, copy `src/` into a React project with `react`, `react-dom`, and `lucide-react`, then import the stylesheet and component:

```tsx
import { GothamBeacon } from "./GothamBeacon";
import "./styles.css";

<GothamBeacon variant="component" />;
// Or: variant="background" | "playground"
```

Use the iframe for style isolation, since the demo stylesheet also styles the page body.

## Deployment

The included `.github/workflows/deploy-pages.yml` builds and deploys `main` to GitHub Pages. In repository **Settings → Pages**, select **GitHub Actions** as the source. Vite uses relative asset paths, so the project works under the repository URL and the embed query strings.

## Attribution

This is an independent fan interaction study; Batman names and symbols belong to their respective owners. No film audio or soundtrack material is included.
