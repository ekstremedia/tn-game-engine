import { Container, Graphics, RenderLayer } from 'pixi.js'
import { gsap } from 'gsap'
import { idle, strideSpeed, walkRight, type Actor, type Engine } from '../src/index.js'
import { svgFragment } from '../src/art.js'
import { terje } from '../src/terje.js'
import studio from './art/studio.svg?raw'
import table from './art/table.svg?raw'
import camera from './art/camera.svg?raw'

const arrival = 4
const shutter = 6.6
export const duration = 8.4

export function scenePhase(time: number) {
    if (time < arrival) return 'Walk to the table'
    if (time < 5.85) return 'Pick up the camera'
    if (time < 7.14) return 'Take a photo'
    return 'Smile'
}

function artwork(svg: string) {
    return new Graphics().svg(
        '<svg xmlns="http://www.w3.org/2000/svg">' + svgFragment(svg) + '</svg>',
    )
}

// Solve for the centre of the mitten. The elbows bend outwards on both sides.
function reach(actor: Actor, side: 'left' | 'right', x: number, y: number) {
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

export function photoScene(engine: Engine) {
    const stage = engine.app.stage.addChild(new Container())
    const start = 114
    const stop = start + strideSpeed * arrival
    const floor = 416
    stage.addChild(artwork(studio))
    const shadow = stage.addChild(new Graphics().ellipse(0, 0, 86, 10).fill(0x603f43))
    stage.addChild(artwork(table)).position.set(stop + 52, floor - 84)
    const actor = engine.add(terje)
    actor.autoUpdate = false
    stage.addChild(actor.root)
    const sleeves = stage.addChild(new RenderLayer())
    const prop = stage.addChild(artwork(camera))
    const hands = stage.addChild(new RenderLayer())

    const burst = stage.addChild(
        new Graphics().star(0, 0, 8, 85, 23).fill(0xffedac).circle(0, 0, 32).fill(0xffffff),
    )
    const glow = stage.addChild(new Graphics().rect(0, 0, 900, 480).fill(0xfff5da))

    // All coordinates below are relative to the standing actor's feet.
    const pose = { x: 96, y: -113, rx: 62, ry: -62, lx: -62, ly: -62, tilt: 0, flash: 0 }
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
    timeline
        .to(pose, { rx: 85, ry: -89, tilt: 8, duration: 0.68 }, 4.05)
        .to(pose, { x: 64, y: -145, rx: 53, ry: -121, lx: -26, ly: -85, duration: 0.45 }, 4.82)
        .to(
            pose,
            { x: 18, y: -155, rx: 49, ry: -135, lx: -19, ly: -140, tilt: 0, duration: 0.58 },
            5.27,
        )
        .to(pose, { x: 0, y: -186, rx: 36, ry: -176, lx: -36, ly: -176, duration: 0.53 }, 5.91)
        .to(pose, { flash: 1, duration: 0.07 }, shutter)
        .to(pose, { flash: 0, duration: 0.26 }, shutter + 0.07)
        .to(pose, { y: -132, ry: -122, ly: -122, tilt: -5, duration: 0.65 }, 7.14)
    let previous = 0
    let walking: boolean | undefined
    let face = ''
    function seek(seconds: number) {
        const time = Math.max(0, Math.min(duration, seconds))
        const approaching = time < arrival
        if (walking !== approaching) {
            walking = approaching
            hands.detach(...hands.renderLayerChildren)
            sleeves.detach(...sleeves.renderLayerChildren)
            actor.play(walking ? walkRight : idle)
            if (!walking) {
                sleeves.attach(actor.joint('leftArm'), actor.joint('rightArm'))
                hands.attach(actor.joint('leftHand'), actor.joint('rightHand'))
            }
            previous = 0
        }
        const expression = time > 7.45 ? 'happy' : 'neutral'
        if (expression !== face) {
            actor.express(expression)
            face = expression
        }
        if (walking) actor.update(time - previous)
        previous = time
        timeline.time(time)
        const x = start + Math.min(time, arrival) * strideSpeed
        actor.root.position.set(x, floor)
        shadow.position.set(x, floor)
        if (!walking) {
            actor.joint('head').angle = pose.tilt
            reach(actor, 'right', pose.rx, pose.ry)
            reach(actor, 'left', pose.lx, pose.ly)
        }
        prop.position.set(stop + pose.x, floor + pose.y)
        burst.position.set(prop.x, prop.y - 26)
        burst.scale.set(pose.flash)
        burst.alpha = pose.flash
        glow.alpha = 0.48 * pose.flash
    }
    seek(0)
    return {
        seek,
        resize() {
            const { width, height } = engine.app.screen
            stage.scale.set(Math.min(width / 900, height / 480))
            stage.position.set(
                (width - 900 * stage.scale.x) / 2,
                (height - 480 * stage.scale.y) / 2,
            )
        },
        destroy() {
            timeline.kill()
            sleeves.detachAll()
            hands.detachAll()
            engine.remove(actor)
            stage.destroy({ children: true })
        },
    }
}
