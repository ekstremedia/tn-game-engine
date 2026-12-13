# Working on tn-game-engine

Keep this TypeScript package independent of the host site. Shared rigs, motion and the Terje demo belong here. Put website-specific characters, game rules and Vue components in the consuming project.

## Run and check

Use Node 22.18+ and Yarn Classic. Install with `yarn install --frozen-lockfile`. Run `yarn dev` and open the printed URL. The playground entry point is `demo.ts`.

- `yarn typecheck` checks the library, playground and tests.
- `yarn test` builds the package and runs the motion, adult and browser tests. Set `CHROME` to a Chromium headless shell. On Terje's Mac use the existing `$CHROME` launcher. Never launch his Google Chrome app.
- `yarn build` produces the library in `dist/` and the static playground in `playground-dist/`. Edit the sources, never the generated files.
- `yarn pack --filename /tmp/tn-game-engine.tgz` builds a local package. In a separate local consumer use `yarn add file:/tmp/tn-game-engine.tgz`. Keep machine-specific paths out of shared dependency manifests.

## Use the engine

Mount once per sized host element. Share the stage across actors and call `engine.destroy()` when the host unmounts. For a single actor use `engine.remove(actor)`.

```ts
import { Engine, createAdult, idle, sitDown } from 'tn-game-engine'

const engine = await Engine.mount(host)
const actor = engine.add(createAdult({ outfit: 'hoodie', top: '#305463' }))
actor.root.position.set(engine.app.screen.width / 2, engine.app.screen.height - 24)
actor.express('calm-happy')
actor.play(idle)
engine.app.render()

function setSeated(seated: boolean) {
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
    actor.transition(sitDown, seated, instant)
    engine.app.render()
}
```

Call `setSeated(true)` to sit cross-legged and `setSeated(false)` to get up. Reversing midway preserves the pose. `actor.play(wave, false)` plays once. Walk clips move in place. See [README.md](README.md) for movement speed and [demo.ts](demo.ts) for responsive positioning.

## Create or edit an adult

1. Browse the [SVG gallery](src/art/README.md). Copy [src/terje.ts](src/terje.ts) as a starting point. Use `createAdult` with palette options and override just the parts you need.
2. Import trusted SVG files as text with Vite's `?raw`. Supply front artwork in `parts` and right-facing artwork in `sideParts`. The left stride mirrors it. An empty string hides a part.
3. Draw in joint-local pixels. The SVG viewBox frames the preview. The engine uses the original path coordinates with the pivot at (0, 0). Keep fills and strokes on the paths. Avoid external resources, embedded scripts and editor transforms.
4. Check both views, the whole walk cycle, the seated pose, open and closed eyes, and the skeleton overlay. Keep the face proportions consistent. Inspect ear and hair joins at high zoom for stray points or overlapping strokes. Verify that the near leg stays in front and the knees stay closed.
5. Keep shared expressions in `src/expressions.ts` and joint placement in `src/adult.ts`. Update the gallery for new art and record the artist and license.

## Change the runtime

Use strict TypeScript, four spaces, single quotes and no semicolons. Keep reusable clips on the actor's paused GSAP timeline. Pixi advances it in seconds. Avoid a second ticker and per-frame SVG parsing. Add a focused test in `tests/` for behavior changes. Check pause, reduced motion and teardown when changing lifecycle code.
