import type { Clip } from './index.js'
function stand(joint: Parameters<Clip>[0]) {
    for (const s of [-1, 1]) {
        const side = s === 1 ? 'right' : 'left'
        joint(side + 'Arm').angle = -s * 20
        joint(side + 'Thigh').angle = -s * 5
        joint(side + 'Foot').angle = s * 5
    }
}
export const idle: Clip = (joint, t) => {
    stand(joint)
    t.to(
        joint('torso'),
        { y: '-=3', duration: 1.5, ease: 'sine.inOut', repeat: 1, yoyo: true },
        0,
    ).to(joint('head'), { angle: 2, duration: 1.5, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0)
}
export const wave: Clip = (joint, t) => {
    stand(joint)
    t.to(joint('rightArm'), { angle: -72, duration: 0.4 }, 0)
        .to(joint('rightForearm'), { angle: -50, duration: 0.4 }, 0)
        .to(joint('head'), { angle: -6, duration: 0.4 }, 0)
        .to(joint('rightForearm'), {
            angle: -83,
            duration: 0.26,
            repeat: 5,
            yoyo: true,
            ease: 'sine.inOut',
        })
        .to(joint('rightForearm'), { angle: 0, duration: 0.4 })
        .to(joint('rightArm'), { angle: -20, duration: 0.4 }, '<')
        .to(joint('head'), { angle: 0, duration: 0.4 }, '<')
}

/** Front-facing walk in place. One second covers a left and a right step. */
export const walk: Clip = (joint, timeline) => {
    stand(joint)
    const pelvis = joint('pelvis')
    const restY = pelvis.y
    const torso = joint('torso')
    const legs = (['left', 'right'] as const).map((side) => {
        const thigh = joint(side + 'Thigh')
        const shin = joint(side + 'Shin')
        const foot = joint(side + 'Foot')
        return {
            thigh,
            shin,
            foot,
            upper: shin.y,
            lower: foot.y,
            arm: joint(side + 'Arm'),
            sign: side === 'left' ? -1 : 1,
        }
    })
    const cycle = { phase: 0 }
    function pose() {
        const weight = Math.sin(cycle.phase)
        const sway = 3 * weight
        const rise = 2 * weight ** 2
        pelvis.position.set(sway, restY - rise)
        torso.angle = -weight * 1.5
        for (const { thigh, shin, foot, upper, lower, arm, sign } of legs) {
            // Foreshorten the swinging leg. Squaring the lift eases both landings.
            const lift = upper * 0.3 * Math.max(0, -sign * weight) ** 2
            shin.y = upper - lift / 2
            // Cancel hip travel at the ankle while the supporting shoe stays flat.
            thigh.rotation = Math.asin((sway - sign * 3) / shin.y)
            shin.rotation = -thigh.rotation
            foot.angle = 0
            foot.y = lower + upper - shin.y * Math.cos(thigh.rotation) + rise - lift
            arm.angle = -sign * 20 + 10 * Math.cos(cycle.phase)
        }
    }
    pose()
    timeline.to(cycle, { phase: Math.PI * 2, duration: 1, ease: 'none', onUpdate: pose })
}

/** Lower into a cross-legged seat. Reverse the same pose sequence to stand up. */
export const sitDown: Clip = (joint, timeline) => {
    stand(joint)
    const pelvis = joint('pelvis')
    const torso = joint('torso')
    const head = joint('head')
    const state = { amount: 0 }
    const legs = (['left', 'right'] as const).map((side) => ({
        sign: side === 'left' ? -1 : 1,
        thigh: joint(side + 'Thigh'),
        shin: joint(side + 'Shin'),
        foot: joint(side + 'Foot'),
        arm: joint(side + 'Arm'),
        forearm: joint(side + 'Forearm'),
    }))
    // Keep the same shin in front as the ankles cross.
    legs[1].thigh.zIndex = 1
    const { shin, foot } = legs[0]
    const ankleY = pelvis.y + (shin.y + foot.y) * Math.cos(legs[0].thigh.rotation)
    const restY = torso.y
    function pose() {
        const p = state.amount
        const lean = Math.sin(Math.PI * p)
        const fold = p ** 3
        for (const { sign, thigh, shin, foot, arm, forearm } of legs) {
            thigh.x = sign * (20 + 2 * p)
            thigh.angle = -sign * (5 + 83 * p)
            shin.angle = sign * 159 * p
            // The shins turn across the lap and the shoes tuck under the opposite knees.
            shin.scale.y = 1 + 1.25 * fold
            foot.scale.set(Math.max(0, 1 - fold / 0.55))
            foot.rotation = -thigh.rotation - shin.rotation
            arm.angle = -sign * (20 + 9 * lean + 12 * p)
            forearm.angle = sign * 67 * p
        }
        // Transfer ground contact from the soles to the folded legs.
        const hip = legs[0].thigh.rotation
        pelvis.y =
            ankleY +
            6 * fold -
            shin.y * Math.cos(hip) -
            foot.y * shin.scale.y * Math.cos(hip + shin.rotation)
        torso.y = restY + 4 * lean - 7 * p
        head.angle = 3 * p
    }
    timeline.to(state, { amount: 1, duration: 0.85, ease: 'sine.inOut', onUpdate: pose })
}
