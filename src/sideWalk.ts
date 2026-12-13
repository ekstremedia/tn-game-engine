import type { Container } from 'pixi.js'
import type { Clip } from './index.js'

/** Local pixels per second at normal playback. The host owns world movement. */
export const strideSpeed = 88

/** Solve the hip and knee for a target ankle, bending the knee forward. */
function placeLeg(thigh: Container, shin: Container, foot: Container, x: number, y: number) {
    const upper = shin.y
    const lower = foot.y
    const cosine = (x * x + y * y - upper * upper - lower * lower) / (2 * upper * lower)
    const knee = Math.acos(Math.min(1, Math.max(-1, cosine)))
    thigh.rotation =
        Math.atan2(-x, y) - Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee))
    shin.rotation = knee
    foot.rotation = -thigh.rotation - knee
}

function sideWalk(direction: 1 | -1): Clip {
    const clip: Clip = (joint, timeline) => {
        const pelvis = joint('pelvis')
        const restY = pelvis.y
        pelvis.scale.x = direction
        joint('torso').angle = 4
        joint('head').angle = -4
        joint('leftFoot').scale.x = -1
        // Keep the far limbs visually distinct where the silhouettes cross.
        joint('rightArm').tint = 0xcacada
        joint('rightThigh').tint = 0xb4b4c8
        joint('rightFoot').scale.set(0.94, 0.85)
        // Turn the face in three-quarter view, including the tear anchors.
        joint('face').x = 15
        const legs = (['left', 'right'] as const).map((side, i) => {
            const thigh = joint(side + 'Thigh')
            const arm = joint(side + 'Arm')
            thigh.x = 0
            arm.x = i === 0 ? -15 : 22
            return {
                thigh,
                arm,
                shin: joint(side + 'Shin'),
                foot: joint(side + 'Foot'),
                forearm: joint(side + 'Forearm'),
                offset: i / 2,
            }
        })
        const clock = { phase: 0 }
        function pose() {
            const drop = 5 - 3 * Math.sin(2 * Math.PI * clock.phase) ** 2
            pelvis.y = restY + drop
            for (const { thigh, shin, foot, arm, forearm, offset } of legs) {
                const phase = (clock.phase + offset) % 1
                const swing = phase >= 0.5
                const u = (phase * 2) % 1
                // Linear ground contact. The returning foot matches ground velocity at both ends.
                const travel = swing ? -1 - 2 * u + 12 * u * u - 8 * u * u * u : 1 - 2 * u
                const lift = swing ? 14 * Math.sin(Math.PI * u) ** 2 : 0
                placeLeg(
                    thigh,
                    shin,
                    foot,
                    (travel * strideSpeed) / 4,
                    shin.y + foot.y - drop - lift,
                )
                const reach = Math.cos(2 * Math.PI * phase)
                arm.angle = 32 * reach + 5
                forearm.angle = -16 + 8 * reach
            }
        }
        pose()
        timeline.to(clock, { phase: 1, duration: 1, ease: 'none', onUpdate: pose })
    }
    clip.view = 'side'
    return clip
}
export const walkRight = sideWalk(1)
export const walkLeft = sideWalk(-1)
