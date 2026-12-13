import type { Bone, Skin } from './index.js'
import { path } from './art.js'
import { adultExpressions, crying, tear } from './expressions.js'

type Limb = 'Thigh' | 'Knee' | 'Shin' | 'Foot' | 'Arm' | 'Forearm' | 'Hand'
type Part = 'hair' | 'head' | 'neck' | 'torso' | `${'left' | 'right'}${Limb}`
export interface AdultOptions {
    skin?: string
    shade?: string
    hairColor?: string
    outfit?: 'hoodie' | 'shirt'
    top?: string
    pants?: string
    shoes?: string
    /** Trusted SVG fragments in joint-local coordinates. Use an empty string to hide a part. */
    parts?: Partial<Record<Part, string>>
    sideParts?: Partial<Record<Part, string>>
}

/** Create a fresh adult rig with the shared face slots and humanoid clip names. */
export function createAdult({
    skin = '#ffbb89',
    shade = '#f5a575',
    hairColor = '#543529',
    outfit = 'shirt',
    top = '#453c4e',
    pants = '#312d40',
    shoes = '#423b4c',
    parts = {},
    sideParts = {},
}: AdultOptions = {}): Skin {
    const hair = path('M-66 4 Q-83 -73 0 -73 Q83 -73 66 4 L56 -30 Q0 -62 -56 -30Z', hairColor)
    const head =
        path(
            'M-65 8 C-99 -10 -91 48 -61 36 C-40 69 42 69 61 36 C91 48 99 -10 65 8 C79 -92 -79 -92 -65 8Z',
            skin,
        ) +
        path('M-59 33 Q0 68 59 33 C40 65 -40 65 -59 33', shade, 1, shade) +
        path('M-51 21q4 2 9 0 M42 21q4 2 9 0', 'none', 7, shade)
    const sideHead =
        path('M-69 1 C-74 -84 67 -85 69 -6 C81 82 -66 86 -69 1Z', skin) +
        path('M-52 32 Q6 70 61 28 C44 65 -28 69 -52 32', shade, 1, shade) +
        path('M-36 21q4 2 9 0 M53 21q4 2 8 0', 'none', 7, shade)
    const sideHair = path(
        'M-68 23 C-106 -86 50 -108 66 -32 Q37 -54 -18 -35 Q-42 -26 -40 7 Q-60 -7 -54 23Z',
        hairColor,
    )
    const torso =
        outfit === 'shirt'
            ? path('M-40 -36 Q-38 -53 0 -51 Q38 -53 40 -36 L46 7 Q0 19 -46 7Z', top)
            : path(
                  'M-40 -36 Q-65 -72 -9 -60 L0 -53 L9 -60 Q65 -72 40 -36 L46 7 Q0 19 -46 7Z',
                  top,
              ) +
              path('M-42 -43 L0 -32 L42 -43 M-29 8 L-23 -10 H23 L29 8', 'none', 3, '#2b2636') +
              path('M-14 -35 L-13 -17 M14 -35 L13 -17', 'none', 4, '#e3d9cf') +
              path('M-20 -56 L0 -39 L20 -56', shade, 3)
    const bones: Bone[] = [
        {
            id: 'pelvis',
            x: 0,
            y: -86,
            sideSvg: '',
            svg: path('M-36 -9 H36 V9 Q36 18 24 18 H-24 Q-36 18 -36 9Z', pants),
        },
        { id: 'torso', parent: 'pelvis', x: 0, y: 0, svg: torso, layer: 2 },
        {
            id: 'neck',
            parent: 'torso',
            x: 0,
            y: -56,
            svg: path('M-14 -22 V5 L0 16 L14 5 V-22Z', shade, 3),
            layer: 5,
        },
        { id: 'head', parent: 'neck', x: 0, y: -59, svg: head, sideSvg: sideHead },
        { id: 'hair', parent: 'head', x: 0, y: 0, svg: hair, sideSvg: sideHair },
        { id: 'face', parent: 'head', x: 0, y: 0 },
        ...['eyes', 'brows', 'mouth'].map((id) => ({ id, parent: 'face', x: 0, y: 0 })),
        { id: 'leftTear', parent: 'face', x: -35, y: 10, svg: tear, hidden: true },
        { id: 'rightTear', parent: 'face', x: 35, y: 10, svg: tear, hidden: true },
    ]
    for (const side of [-1, 1]) {
        const name = side === 1 ? 'right' : 'left'
        const customLeg = (art: Partial<Record<Part, string>>) =>
            art[`${name}Thigh`] !== undefined || art[`${name}Shin`] !== undefined
        const mirror = side === -1
        bones.push(
            {
                id: name + 'Thigh',
                parent: 'pelvis',
                x: side * 20,
                y: 0,
                svg: path('M-18 0 H18 V34 C18 44 10 52 0 52 S-18 44 -18 34Z', pants),
            },
            {
                id: name + 'Shin',
                parent: name + 'Thigh',
                x: 0,
                y: 34,
                svg: path('M-18 0 V17 Q-18 33 0 37 Q18 33 18 17 V0', pants),
            },
            // Cover the shin's inner stroke with trouser fabric. The rounded
            // thigh supplies the outer contour at every knee angle.
            {
                id: name + 'Knee',
                parent: name + 'Thigh',
                x: 0,
                y: 34,
                layer: 1,
                svg: customLeg(parts) ? '' : path('M-16 -23 H16 V0 H-16Z', pants, 0, 'none'),
                sideSvg: customLeg(sideParts) ? '' : undefined,
            },
            {
                id: name + 'Foot',
                parent: name + 'Shin',
                x: 0,
                y: 33,
                mirror,
                svg:
                    path('M-18 0 Q-4 -10 14 -3 Q33 0 31 17 Q10 21 -18 17Z', shoes) +
                    path('M-15 12 Q7 16 28 12 M9 1 L17 3', 'none', 4, '#fff5eb'),
            },
            {
                id: name + 'Arm',
                parent: 'torso',
                x: side * 39,
                y: -36,
                layer: 3,
                svg: path('M-16 29 V4 C-16 -19 16 -19 16 4 V29 Q0 48 -16 29Z', top),
            },
            {
                id: name + 'Forearm',
                parent: name + 'Arm',
                x: 0,
                y: 29,
                svg:
                    outfit === 'shirt'
                        ? path('M-14 -4 V28 Q0 34 14 28 V-4', skin)
                        : path(
                              'M-16 0 L-15 28 Q0 34 15 28 L16 0 Q15 -15 0 -15 Q-15 -15 -16 0',
                              top,
                          ) + path('M-14 22 Q0 27 14 22', 'none', 3, '#2c2535'),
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

    for (const bone of bones) {
        const id = bone.id as Part
        if (parts[id] !== undefined) {
            bone.svg = parts[id]
            bone.sideSvg = undefined
        }
        if (sideParts[id] !== undefined) bone.sideSvg = sideParts[id]
    }
    return {
        bones,
        // The mirrored stride keeps the same limbs nearest the viewer.
        sideBehind: ['rightArm', 'rightThigh', 'leftThigh'],
        initial: 'calm-happy',
        faces: structuredClone(adultExpressions),
        effects: { crying },
    }
}
