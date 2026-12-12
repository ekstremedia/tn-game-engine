# tn-game-engine

A TypeScript engine for 2D browser games and animated website characters.
![Terje waving in the PixiJS playground](preview.png)

## Try the playground

Use Node 22.18+ and Yarn Classic. Run `yarn install --frozen-lockfile` and `yarn dev`, then open the printed URL. Switch between idle, wave and walk, change expressions, reveal the joints or adjust playback speed. The playground respects reduced motion.

Run `yarn build` for the library and static playground. Run `yarn typecheck` to check the engine, demo and tests. Run `yarn test` with CHROME pointing to a Chromium headless shell for the browser checks.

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

The origin is at the feet. Positive x points right and positive y points down. Define parents before children. Each joint uses local pixel offsets and clockwise degrees. The SVG paths in `src/adult.ts` attach to individual joints. Expression changes replace the eyes, brows and mouth independently. Share one engine per stage to reuse geometry. For responsive layout see `demo.ts`.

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

Choose `shirt` or `hoodie`. Set `parts` to replace individual SVG fragments in joint-local coordinates. For example, `parts: { hair: '' }` hides the hair. See `src/terje.ts` for a custom hairstyle. Use trusted artwork only.

All adults start with `calm-happy` and support `neutral`, `happy`, `surprised`, `sleepy`, `sad`, `crying`, `angry`, `laughing` and `thoughtful`. Changing expressions preserves the current motion.



## License

Engine and example code © 2026 Terje Nesthus, MIT. Terje demo artwork © 2026 Terje Nesthus, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Terje Nesthus, link to [the source](https://github.com/ekstremedia/tn-game-engine) and license, and indicate changes.

Dependencies retain their own terms, including [PixiJS](https://github.com/pixijs/pixijs/blob/dev/LICENSE) and the [GSAP Standard License](https://gsap.com/community/standard-license/).
