// Terje Nesthus © 2026, artwork licensed CC BY 4.0
import { createAdult } from './adult.js'
import { path } from './art.js'

const hair =
    path(
        'M-66 9 Q-79 -7 -70 -29 L-78 -25 Q-72 -46 -52 -54 L-62 -55 Q-49 -67 -26 -68 L-36 -73 Q-18 -79 5 -72 L-6 -80 Q19 -81 38 -68 L34 -76 Q54 -68 60 -54 L62 -60 Q78 -47 72 -34 L78 -36 Q75 -24 67 9 L60 -10 Q60 -37 29 -48 Q14 -34 -16 -40 L-6 -46 Q-35 -48 -57 -24 L-52 -29Z',
        '#704333',
    ) +
    path(
        'M-64 -37 Q-47 -57 -14 -59 L-30 -63 Q-2 -66 22 -56 L14 -66 Q42 -57 58 -38 Q37 -53 18 -51 Q5 -45 -5 -45 L8 -52 Q-30 -57 -64 -37',
        '#a76642',
        1,
        '#a76642',
    ) +
    path('M-39 -56 Q-29 -60 -18 -59 M4 -67 L15 -63', 'none', 3, '#c88b5c')

export const terje = createAdult({ outfit: 'hoodie', parts: { hair } })
