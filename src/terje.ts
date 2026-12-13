// Terje Nesthus © 2026, artwork licensed CC BY 4.0
import { createAdult } from './adult.js'
import hairSide from './art/terje/hair-side.svg?raw'
import hair from './art/terje/hair.svg?raw'

export const terje = createAdult({
    outfit: 'hoodie',
    parts: { hair },
    sideParts: { hair: hairSide },
})
