# Working on tn-game-engine

Keep this TypeScript package independent of the host site. Shared rigs, motion and the Terje demo belong here. Put website-specific characters, game rules and Vue components in the consuming project.

## Start here

This is the shared guide for Codex, Claude Code, Gemini and other contributors. Read [README.md](README.md) for public usage and [demo/art/README.md](demo/art/README.md) for scene assets.

- Check `git status -sb`, `git log -5 --oneline` and the open PR before editing. Preserve other contributors' changes. Use a separate worktree for concurrent work.
- Continue on the active feature branch when working on its PR. Otherwise branch from `main`. Commit and push finished changes and keep the PR description current. Merge, force-push, publish or deploy only when requested.
- Put shared instructions in this file. Keep `CLAUDE.md` and `GEMINI.md` as entry points. Record unfinished work, failed checks and the next step on the PR so the next session can resume without chat history.

## Current scope

The library provides PixiJS rendering, a GSAP animation clock, reusable adult characters and directional clips. The playground has Character, Photo scene and High five tabs. It includes Terje and Nova. The standalone game editor, physics, audio and website integration remain future work. The playground scenes are examples outside the library API.

| Task | Start with |
| --- | --- |
| Stage lifecycle, shared geometry, actor timing | `src/index.ts` |
| Rig, expressions, front and side motion | `src/adult.ts`, `src/expressions.ts`, `src/clips.ts`, `src/sideWalk.ts` |
| Library entries and SVG bundling | `package.json`, `vite.library.ts`, `src/art.ts` |
| Playground controls and timeline | `index.html`, `demo.ts` |
| Characters, roles and scene registration | `demo/characters/*.ts`, `demo/cast.ts` |
| Scene timing, props and hand positions | `demo/scene.ts`, `demo/highFive.ts`, `demo/stage.ts` |

## Run and check

Use Node 22.18+ and Yarn Classic. Install with `yarn install --frozen-lockfile`. Run `yarn dev` and open the printed URL. The playground entry point is `demo.ts`.

- `yarn typecheck` checks the library, playground and tests.
- `yarn test` builds the package and runs the motion, adult and browser tests. Set `CHROME` to a Chromium headless shell. On Terje's Mac use the existing `$CHROME` launcher. Never launch his Google Chrome app.
- `yarn build` produces the library in `dist/` and the static playground in `playground-dist/`. Edit the sources, never the generated files.
- `yarn pack --filename /tmp/tn-game-engine.tgz` builds a local package. In a separate local consumer use `yarn add file:/tmp/tn-game-engine.tgz`. Keep machine-specific paths out of shared dependency manifests.

## Use the engine

Mount once per sized host element. Share the stage across actors and call `engine.destroy()` when the host unmounts. For a single actor use `engine.remove(actor)`.

```ts
import { Engine, createAdult, idle, sitDown, wave } from 'tn-game-engine'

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

## Add a playground character or scene

Drop a TypeScript file in `demo/characters/` with a default export from `createAdult`. The filename becomes its display name. See [Nova](demo/characters/Nova.ts) for an outfit and [Terje](demo/characters/Terje.ts) for an existing skin. Put demo-specific art outside that folder. Use the adult joint names, dimensions and expressions so the hand targets and contacts line up.

Register a new scene in `demo/cast.ts` with a tab, title, role labels, initial names and factory. Each role gets its own selector. Accept the supplied skins in role order. Create independent actors even if both roles use the same skin. Avoid hardcoding a character in a scene.

A scene implements `duration`, `phase(t)`, `seek(t)`, `resize()` and `destroy()`. Use seconds, a 900 × 480 stage and `fit` from `demo/stage.ts`. Set `actor.autoUpdate = false` for manually advanced actors. The playground drives the scene from Pixi's ticker. Scrubbing can jump forward or backward. A character swap recreates the scene at the current time, so every pose must work from a cold start. Remove actors, detach render layers and kill timelines on teardown.

Check the photo pickup at 4.75 s, raised camera at 6.45 s and shutter at 6.67 s. Inspect the high five at 3.46 s with matching and mixed pairs. Verify replay, keyboard tabs, mobile layout, paused swaps and reduced motion. Update the previews if the designs change significantly.

## Change the runtime

Use strict TypeScript, four spaces, single quotes and no semicolons. Keep reusable clips on the actor's paused GSAP timeline. Pixi advances it in seconds. Avoid a second ticker and per-frame SVG parsing. Add a focused test in `tests/` for behavior changes. Check pause, reduced motion and teardown when changing lifecycle code.
