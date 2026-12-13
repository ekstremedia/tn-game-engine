import type { Bone, Skin } from './index.js'
import arm from './art/adult/arm.svg?raw'
import foot from './art/adult/foot.svg?raw'
import forearm from './art/adult/forearm.svg?raw'
import hairSide from './art/adult/hair-side.svg?raw'
import hair from './art/adult/hair.svg?raw'
import hand from './art/adult/hand.svg?raw'
import headSide from './art/adult/head-side.svg?raw'
import head from './art/adult/head.svg?raw'
import hoodie from './art/adult/hoodie.svg?raw'
import knee from './art/adult/knee.svg?raw'
import neck from './art/adult/neck.svg?raw'
import pelvis from './art/adult/pelvis.svg?raw'
import shin from './art/adult/shin.svg?raw'
import shirt from './art/adult/shirt.svg?raw'
import sleeve from './art/adult/sleeve.svg?raw'
import thigh from './art/adult/thigh.svg?raw'
import { adultExpressions, crying, tear } from './expressions.js'

type Limb = 'Thigh' | 'Knee' | 'Shin' | 'Foot' | 'Arm' | 'Forearm' | 'Hand'
type Part = 'pelvis' | 'hair' | 'head' | 'neck' | 'torso' | `${'left' | 'right'}${Limb}`
export interface AdultOptions {
    skin?: string
    shade?: string
    hairColor?: string
    outfit?: 'hoodie' | 'shirt'
    top?: string
    pants?: string
    shoes?: string
    /** Trusted SVG files or fragments in joint-local coordinates. Use an empty string to hide a part. */
    parts?: Partial<Record<Part, string>>
    sideParts?: Partial<Record<Part, string>>
}

/** Create a fresh adult rig with the shared face slots and humanoid clip names. */
export function createAdult({
    skin,
    shade,
    hairColor,
    top,
    pants,
    shoes,
    outfit = 'shirt',
    parts = {},
    sideParts = {},
}: AdultOptions = {}): Skin {
    // Match the preview colors in the source SVGs. Custom artwork keeps its own palette.
    const colors: Record<string, string | undefined> = {
        '#ffbb89': skin,
        '#f5a575': shade,
        '#543529': hairColor,
        '#453c4e': top,
        '#312d40': pants,
        '#423b4c': shoes,
    }
    const paint = (svg: string) =>
        svg.replace(/#[a-f0-9]{6}/gi, (color) => colors[color.toLowerCase()] ?? color)
    const bones: Bone[] = [
        {
            id: 'pelvis',
            x: 0,
            y: -86,
            sideSvg: '',
            svg: pelvis,
        },
        {
            id: 'torso',
            parent: 'pelvis',
            x: 0,
            y: 0,
            svg: outfit === 'shirt' ? shirt : hoodie,
            layer: 2,
        },
        {
            id: 'neck',
            parent: 'torso',
            x: 0,
            y: -56,
            svg: neck,
            layer: 5,
        },
        { id: 'head', parent: 'neck', x: 0, y: -59, svg: head, sideSvg: headSide },
        { id: 'hair', parent: 'head', x: 0, y: 0, svg: hair, sideSvg: hairSide },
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
                svg: thigh,
            },
            {
                id: name + 'Shin',
                parent: name + 'Thigh',
                x: 0,
                y: 34,
                svg: shin,
            },
            // Cover the shin's inner stroke with trouser fabric. The rounded
            // thigh supplies the outer contour at every knee angle.
            {
                id: name + 'Knee',
                parent: name + 'Thigh',
                x: 0,
                y: 34,
                layer: 1,
                svg: customLeg(parts) ? '' : knee,
                sideSvg: customLeg(sideParts) ? '' : undefined,
            },
            {
                id: name + 'Foot',
                parent: name + 'Shin',
                x: 0,
                y: 33,
                mirror,
                svg: foot,
            },
            {
                id: name + 'Arm',
                parent: 'torso',
                x: side * 39,
                y: -36,
                layer: 3,
                svg: arm,
            },
            {
                id: name + 'Forearm',
                parent: name + 'Arm',
                x: 0,
                y: 29,
                svg: outfit === 'shirt' ? forearm : sleeve,
            },
            {
                id: name + 'Hand',
                parent: name + 'Forearm',
                x: 0,
                y: 28,
                layer: -1,
                svg: hand,
            },
        )
    }

    for (const bone of bones) {
        if (bone.svg) bone.svg = paint(bone.svg)
        if (bone.sideSvg) bone.sideSvg = paint(bone.sideSvg)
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
