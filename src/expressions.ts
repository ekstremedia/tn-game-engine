import type { Clip } from './index.js'
import { ink, path } from './art.js'

const worried = path('M-48 -12 Q-34 -11 -24 -23 M24 -23 Q34 -11 48 -12', 'none', 5, '#653d31')
const frown = path('M-11 32 Q0 20 11 32')
export const tear =
    path('M0 0 C-16 21 16 21 0 0Z', '#82d9ff', 1.5, '#287aa8') +
    path('M-2 8 v3', 'none', 2, '#ffffff')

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
const squeezed = path('M-42 -2 L-24 5 L-42 10 M42 -2 L24 5 L42 10')
const smile = path('M-12 23 Q0 36 12 23')
const eyes = path('M-41 8 Q-32 -6 -21 7 M21 7 Q32 -6 41 8')
const open =
    path(
        'M-37 5 C-37 -9 -26 -9 -26 5 C-26 19 -37 19 -37 5 M26 5 C26 -9 37 -9 37 5 C37 19 26 19 26 5',
        ink,
        1,
    ) + path('M-33 1h1 M30 1h1', 'none', 4, '#ffffff')
const brows = path('M-47 -17 Q-39 -25 -27 -22 M27 -22 Q39 -25 47 -17', 'none', 5, '#653d31')
const laugh =
    path('M-17 20 Q0 24 17 20 C17 46 -17 46 -17 20Z', '#672835', 3) +
    path('M-11 32 Q0 26 11 32 Q0 44 -11 32', '#ff8278', 1, '#ff8278')

export const adultExpressions = {
    'calm-happy': { eyes, brows, mouth: smile },
    neutral: { eyes: open, brows, mouth: smile },
    happy: { eyes, brows, mouth: laugh },
    surprised: {
        eyes: open,
        brows,
        mouth: path('M-5 25 C-5 14 5 14 5 25 C5 36 -5 36 -5 25', ink),
    },
    sleepy: {
        eyes: path('M-41 6 Q-31 16 -21 6 M21 6 Q31 16 41 6'),
        brows,
        mouth: path('M-6 25 Q0 28 6 25'),
    },
    sad: { eyes: open, brows: worried, mouth: frown },
    crying: {
        eyes: squeezed,
        brows: worried,
        mouth: path('M-13 35 Q0 11 13 35 Q0 31 -13 35Z', '#792d39', 3),
    },
    angry: {
        eyes: open,
        brows: path('M-47 -20 L-19 -8 M19 -8 L47 -20', 'none', 6, '#542f27'),
        mouth: path('M-12 30 Q0 22 12 30'),
    },
    laughing: {
        eyes: squeezed,
        brows,
        mouth:
            path('M-22 17 Q0 21 22 17 C21 53 -21 53 -22 17Z', '#642033', 3) +
            path('M-14 34 Q0 26 14 34 Q0 48 -14 34', '#ff8278', 1, '#ff8278'),
    },
    thoughtful: {
        eyes:
            path(
                'M-30 0 C-30 -13 -20 -13 -20 0 C-20 12 -30 12 -30 0 M32 0 C32 -13 42 -13 42 0 C42 12 32 12 32 0',
                ink,
                1,
            ) + path('M-27 -4 h2 M35 -4 h2', 'none', 3, '#ffffff'),
        brows: path('M-46 -20 Q-34 -32 -23 -25 M22 -16 L43 -17', 'none', 5, '#653d31'),
        mouth: path('M-3 27 Q6 23 14 27'),
    },
} satisfies Record<string, Record<'eyes' | 'brows' | 'mouth', string>>
