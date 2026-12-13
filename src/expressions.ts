import type { Clip } from './index.js'
import browsAngry from './art/face/brows-angry.svg?raw'
import browsCalmHappy from './art/face/brows-calm-happy.svg?raw'
import browsSad from './art/face/brows-sad.svg?raw'
import browsThoughtful from './art/face/brows-thoughtful.svg?raw'
import eyesCalmHappy from './art/face/eyes-calm-happy.svg?raw'
import eyesCrying from './art/face/eyes-crying.svg?raw'
import eyesNeutral from './art/face/eyes-neutral.svg?raw'
import eyesSleepy from './art/face/eyes-sleepy.svg?raw'
import eyesThoughtful from './art/face/eyes-thoughtful.svg?raw'
import mouthAngry from './art/face/mouth-angry.svg?raw'
import mouthCalmHappy from './art/face/mouth-calm-happy.svg?raw'
import mouthCrying from './art/face/mouth-crying.svg?raw'
import mouthHappy from './art/face/mouth-happy.svg?raw'
import mouthLaughing from './art/face/mouth-laughing.svg?raw'
import mouthSad from './art/face/mouth-sad.svg?raw'
import mouthSleepy from './art/face/mouth-sleepy.svg?raw'
import mouthSurprised from './art/face/mouth-surprised.svg?raw'
import mouthThoughtful from './art/face/mouth-thoughtful.svg?raw'
import tear from './art/face/tear.svg?raw'
export { tear }

/** Stagger the drops. A paused first frame still shows tears at both eyes. */
export const crying: Clip = (slot, timeline) => {
    for (const [name, delay] of [
        ['leftTear', 0],
        ['rightTear', 0.22],
    ] as const) {
        const drop = slot(name)
        drop.alpha = 1
        drop.y = 0
        drop.scale.set(0.6)
        timeline
            .to(drop.scale, { x: 1, y: 1, duration: 0.24 }, delay)
            .to(drop, { y: 54, ease: 'power2.in', duration: 0.65 }, delay + 0.12)
            .to(drop, { alpha: 0, duration: 0.14 }, delay + 0.63)
    }
}

export const adultExpressions = {
    'calm-happy': { eyes: eyesCalmHappy, brows: browsCalmHappy, mouth: mouthCalmHappy },
    neutral: { eyes: eyesNeutral, brows: browsCalmHappy, mouth: mouthCalmHappy },
    happy: { eyes: eyesCalmHappy, brows: browsCalmHappy, mouth: mouthHappy },
    surprised: { eyes: eyesNeutral, brows: browsCalmHappy, mouth: mouthSurprised },
    sleepy: { eyes: eyesSleepy, brows: browsCalmHappy, mouth: mouthSleepy },
    sad: { eyes: eyesNeutral, brows: browsSad, mouth: mouthSad },
    crying: { eyes: eyesCrying, brows: browsSad, mouth: mouthCrying },
    angry: { eyes: eyesNeutral, brows: browsAngry, mouth: mouthAngry },
    laughing: { eyes: eyesCrying, brows: browsCalmHappy, mouth: mouthLaughing },
    thoughtful: { eyes: eyesThoughtful, brows: browsThoughtful, mouth: mouthThoughtful },
} satisfies Record<string, Record<'eyes' | 'brows' | 'mouth', string>>
