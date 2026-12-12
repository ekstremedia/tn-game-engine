// Terje Nesthus © 2026, artwork licensed CC BY 4.0
import type { Bone, Skin } from './index.js'
const ink = '#20151f',
    skin = '#ffbb89',
    shade = '#ee9268',
    hoodie = '#453c4e'
function path(d: string, fill = 'none', width = 4, stroke = ink) {
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
}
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
const head =
    path(
        'M-65 8 C-99 -10 -91 48 -61 36 C-40 69 42 69 61 36 C91 48 99 -10 65 8 C79 -92 -79 -92 -65 8Z',
        skin,
    ) +
    path('M-59 33 Q0 68 59 33 C40 65 -40 65 -59 33', '#f5a575', 1, '#f5a575') +
    path('M-51 21q4 2 9 0 M42 21q4 2 9 0', 'none', 7, '#ff9e7d')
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
const torso =
    path('M-40 -36 Q-65 -72 -9 -60 L0 -53 L9 -60 Q65 -72 40 -36 L46 7 Q0 19 -46 7Z', hoodie) +
    path('M-42 -43 L0 -32 L42 -43 M-29 8 L-23 -10 H23 L29 8', 'none', 3, '#2b2636') +
    path('M-14 -35 L-13 -17 M14 -35 L13 -17', 'none', 4, '#e3d9cf') +
    path('M-20 -56 L0 -39 L20 -56', shade, 3)
const bones: Bone[] = [
    { id: 'pelvis', x: 0, y: -86 },
    { id: 'torso', parent: 'pelvis', x: 0, y: 0, svg: torso, layer: 2 },
    {
        id: 'neck',
        parent: 'torso',
        x: 0,
        y: -56,
        svg: path('M-14 -22 V5 L0 16 L14 5 V-22Z', shade, 3),
        layer: 5,
    },
    { id: 'head', parent: 'neck', x: 0, y: -59, svg: head },
    ...['hair', 'eyes', 'brows', 'mouth'].map((id) => ({
        id,
        parent: 'head',
        x: 0,
        y: 0,
        svg: id === 'hair' ? hair : undefined,
    })),
]
for (const side of [-1, 1]) {
    const name = side === 1 ? 'right' : 'left'
    const mirror = side === -1
    bones.push(
        {
            id: name + 'Thigh',
            parent: 'pelvis',
            x: side * 20,
            y: 0,
            svg: path('M-18 0 H18 V36 Q0 51 -18 36Z', '#312d40'),
        },
        {
            id: name + 'Shin',
            parent: name + 'Thigh',
            x: 0,
            y: 34,
            svg: path('M-18 -5 V35 H18 V-5', '#312d40'),
        },
        {
            id: name + 'Foot',
            parent: name + 'Shin',
            x: 0,
            y: 33,
            mirror,
            svg:
                path('M-18 0 Q-4 -10 14 -3 Q33 0 31 17 Q10 21 -18 17Z', '#423b4c') +
                path('M-15 12 Q7 16 28 12 M9 1 L17 3', 'none', 4, '#fff5eb'),
        },
        {
            id: name + 'Arm',
            parent: 'torso',
            x: side * 39,
            y: -36,
            layer: 3,
            svg: path('M-16 29 V4 C-16 -19 16 -19 16 4 V29 Q0 48 -16 29Z', hoodie),
        },
        {
            id: name + 'Forearm',
            parent: name + 'Arm',
            x: 0,
            y: 29,
            svg:
                path('M-16 0 L-15 28 Q0 34 15 28 L16 0 Q15 -15 0 -15 Q-15 -15 -16 0', hoodie) +
                path('M-14 22 Q0 27 14 22', 'none', 3, '#2c2535'),
        },
        {
            id: name + 'Hand',
            parent: name + 'Forearm',
            x: 0,
            y: 28,
            layer: -1,
            svg: path('M-13 -3 C-25 27 24 29 13 -3Z', skin),
        },
    )
}
export const terje: Skin = {
    bones,
    initial: 'calm-happy',
    faces: {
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
    },
}
