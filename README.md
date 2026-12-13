# tn-game-engine

A TypeScript engine for 2D browser games and animated website characters.
![Terje waving in the PixiJS playground](preview.png)

## Try the playground

Use Node 22.18+ and Yarn Classic. Run `yarn install --frozen-lockfile` and `yarn dev`, then open the printed URL. Switch between idle, wave, cross-legged sitting and three walking directions, change expressions, reveal the joints or adjust playback speed. The playground respects reduced motion.

Run `yarn build` for the library and static playground. Run `yarn typecheck` to check the engine, demo and tests. Run `yarn test` with CHROME pointing to a Chromium headless shell for the browser checks.

## Test a character in both scenes

| [Photo scene](demo/scene.ts) | [High five](demo/highFive.ts) |
| --- | --- |
| ![Terje holding the camera](demo/photo.png) | ![Terje and Nova exchanging a high five](demo/high-five.png) |
| Choose a photographer. Watch the pickup, shutter flash and smile. | Choose each character separately. Matching pairs work too. |

Drag the timeline to pause on a pose. Change any role to compare characters at the same time. Replay starts from the beginning. With reduced motion enabled, scrub manually. The camera is an illustrated prop.

To add a character, save a file such as `demo/characters/Fjord.ts`. The filename automatically appears in every selector.

```ts
import { createAdult } from '../../src/adult.js'

export default createAdult({ outfit: 'hoodie', top: '#305463', hairColor: '#7b4532' })
```

See [Nova's character definition](demo/characters/Nova.ts), [scene art](demo/art/README.md) and the [shared contributor guide](AGENTS.md). Codex, Claude Code and Gemini share the same instructions.

## Use in a site

Build with `yarn pack --filename /tmp/tn-game-engine.tgz`. Install the archive in a local consumer with `yarn add file:/tmp/tn-game-engine.tgz`. For shared projects, use a published version once available. Keep site-specific games and characters in the consuming project.

Give the host element a width and height (320 × 380 for this example). Mount in the browser and call the returned cleanup function when the view unmounts.

```ts
import { Engine, idle } from 'tn-game-engine'
import { terje } from 'tn-game-engine/terje'

export async function mountMascot(host: HTMLElement) {
    const engine = await Engine.mount(host)
    const actor = engine.add(terje)
    actor.root.position.set(160, 330)
    actor.play(idle)
    engine.app.render()
    return () => engine.destroy()
}
```

The origin is at the feet. Positive x points right and positive y points down. Define parents before children. Each joint uses local pixel offsets and clockwise degrees. The [SVG gallery](src/art/README.md) shows the editable parts attached to each joint. Expression changes replace the eyes, brows and mouth independently. Share one engine per stage to reuse geometry. For responsive layout see `demo.ts`.

This first milestone covers character animation. Physics, input, audio and a scene editor are future work.

## Create an adult

```ts
import { createAdult, wave } from 'tn-game-engine'

const person = engine.add(createAdult({
    skin: '#b67654',
    shade: '#955034',
    hairColor: '#302729',
    outfit: 'shirt',
    top: '#399c95',
    pants: '#233654',
    shoes: '#412824',
}))
person.express('thoughtful')
person.play(wave, false)
```

Choose `shirt` or `hoodie`. Set `parts` to replace individual SVG files imported as text with `?raw` or use SVG fragments in joint-local coordinates. For example, `parts: { hair: '' }` hides the hair. Use `sideParts` for right-facing artwork. The left walk mirrors it automatically. Custom parts without a side variant keep their front artwork. See `src/terje.ts` for a custom hairstyle. Use trusted artwork only.

All adults start with `calm-happy` and support `neutral`, `happy`, `surprised`, `sleepy`, `sad`, `crying`, `angry`, `laughing` and `thoughtful`. Changing expressions preserves the current motion. Crying adds falling tears that follow the playback speed and pause with the actor.

## Sit down and get up

Import `sitDown` from `tn-game-engine`. Call `actor.transition(sitDown, true)` to sit cross-legged and `actor.transition(sitDown, false)` to stand. Both poses hold until you choose another motion. Toggling midway reverses the transition. Pass `true` as the third argument for an instant change and call `engine.app.render()` if playback is stopped.

## Walk in a game

Use `actor.play(walk)` for the front-facing walk down. Use `actor.play(walkRight)` or `actor.play(walkLeft)` for the mirrored side stride. Import the clips from `tn-game-engine` and start a clip once per direction change.

All clips walk in place. Move the actor in your game loop. For a rightward step, add `strideSpeed * elapsedSeconds * engine.speed * actor.root.scale.x` to `actor.root.x` each frame. Subtract the same amount for leftward motion. The exported `strideSpeed` matches the planted shoe's speed in local pixels per second.

## License

Engine and example code © 2026 Terje Nesthus, MIT. Demo artwork and shared adult SVG artwork © 2026 Terje Nesthus, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Terje Nesthus, link to [the source](https://github.com/ekstremedia/tn-game-engine) and license, and indicate changes.

Dependencies retain their own terms, including [PixiJS](https://github.com/pixijs/pixijs/blob/dev/LICENSE) and the [GSAP Standard License](https://gsap.com/community/standard-license/).
