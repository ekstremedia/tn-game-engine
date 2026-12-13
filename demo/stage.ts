import { Container, Graphics } from 'pixi.js'
import { svgFragment } from '../src/art.js'
import type { Actor, Engine } from '../src/index.js'

export function fit(stage: Container, engine: Engine) {
    const { width, height } = engine.app.screen
    stage.scale.set(Math.min(width / 900, height / 480))
    stage.position.set((width - 900 * stage.scale.x) / 2, (height - 480 * stage.scale.y) / 2)
}

export function artwork(svg: string) {
    return new Graphics().svg(
        '<svg xmlns="http://www.w3.org/2000/svg">' + svgFragment(svg) + '</svg>',
    )
}

// Solve for the centre of the mitten. The elbows bend outwards on both sides.
export function reach(actor: Actor, side: 'left' | 'right', x: number, y: number) {
    const arm = actor.joint(side + 'Arm')
    const forearm = actor.joint(side + 'Forearm')
    const dx = x - arm.x
    const dy = y - actor.joint('pelvis').y - arm.y
    const upper = forearm.y
    const lower = actor.joint(side + 'Hand').y + 7
    const cosine = (dx * dx + dy * dy - upper * upper - lower * lower) / (2 * upper * lower)
    const elbow = (side === 'left' ? -1 : 1) * Math.acos(Math.max(-1, Math.min(1, cosine)))
    arm.rotation =
        Math.atan2(-dx, dy) - Math.atan2(lower * Math.sin(elbow), upper + lower * Math.cos(elbow))
    forearm.rotation = elbow
}
