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
export const walk: Clip = (joint, t) => {
    stand(joint)
    for (const [side, offset] of [
        ['left', 0],
        ['right', 0.5],
    ] as const) {
        const leg = joint(side + 'Thigh'),
            arm = joint(side + 'Arm')
        const sign = offset === 0 ? 1 : -1
        const swing = { duration: 0.5, ease: 'sine.inOut', repeat: 1, yoyo: true }
        t.fromTo(
            leg,
            { angle: leg.angle + sign * 17 },
            { ...swing, angle: leg.angle - sign * 17 },
            0,
        )
            .fromTo(
                arm,
                { angle: arm.angle - sign * 16 },
                { ...swing, angle: arm.angle + sign * 16 },
                0,
            )
            .to(joint(side + 'Shin'), { angle: 28, duration: 0.25, yoyo: true, repeat: 1 }, offset)
    }
    t.to(
        joint('pelvis'),
        { y: '-=5', duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut' },
        0,
    )
}
