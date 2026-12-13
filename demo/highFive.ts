import { Container, Graphics, RenderLayer } from 'pixi.js'
import { gsap } from 'gsap'
import { idle, strideSpeed, walkLeft, walkRight, type Engine, type Skin } from '../src/index.js'
import { artwork, fit } from './stage.js'
import meadow from './art/meadow.svg?raw'
import palmArt from './art/palm.svg?raw'

const arrival = 2.5
const contact = 3.35
const floor = 416
const center = 450

function phase(t: number) {
    if (t < arrival) return 'Meet in the middle'
    if (t < contact - 0.1) return 'Hands up'
    if (t < contact + 0.45) return 'High five!'
    return 'Celebrate'
}

// A shared open hand takes the color of each character's skin or glove.
function openHand(skin: Skin, side: string) {
    const hand = skin.bones.find((b) => b.id === side + 'Hand')
    const color = hand?.svg?.match(/fill="(#[0-9a-f]{6})"/i)?.[1] ?? '#ffbb89'
    return artwork(palmArt.replace('#ffffff', color))
}

export function highFive(engine: Engine, left: Skin, right: Skin) {
    const stage = engine.app.stage.addChild(new Container())
    stage.addChild(artwork(meadow))
    const players = [left, right].map((skin, i) => {
        const shadow = stage.addChild(new Graphics().ellipse(0, 0, 79, 10).fill(0xc19568))
        const actor = engine.add(skin)
        actor.autoUpdate = false
        stage.addChild(actor.root)
        const side = i === 0 ? 'right' : 'left'
        const sign = i === 0 ? 1 : -1
        const arm = actor.joint(side + 'Arm')
        const forearm = actor.joint(side + 'Forearm')
        const hand = actor.joint(side + 'Hand')
        const palm = forearm.addChild(openHand(skin, side))
        palm.y = hand.y
        palm.scale.x = sign
        return { actor, shadow, sign, arm, forearm, hand, palm }
    })
    const arms = stage.addChild(new RenderLayer())
    const rays = stage.addChild(new Graphics())
    for (const angle of [-2, -1.57, -1.14, 0.95, 2.19]) {
        const x = Math.cos(angle),
            y = Math.sin(angle)
        rays.moveTo(28 * x, 28 * y)
            .lineTo(48 * x, 48 * y)
            .stroke({ width: 7, color: 0xfff7ac, cap: 'round' })
    }
    const pose = { shoulder: 20, elbow: 0, wrist: 0, jump: 0, spark: 0, look: 10, freeArm: 20 }
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
    timeline
        .to(pose, { shoulder: 45, elbow: 120, wrist: -28, freeArm: 32, duration: 0.48 }, arrival)
        .to(
            pose,
            { shoulder: 84, elbow: 72, wrist: 0, jump: 32, freeArm: 61, duration: 0.37 },
            2.98,
        )
        .to(pose, { spark: 1, duration: 0.11 }, contact)
        .to(pose, { spark: 0, duration: 0.24 }, contact + 0.11)
        .to(
            pose,
            { shoulder: 53, elbow: 118, wrist: -19, jump: 0, freeArm: 35, duration: 0.32 },
            contact + 0.13,
        )
        .to(pose, { shoulder: 20, elbow: 0, wrist: 0, look: 0, freeArm: 20, duration: 0.62 }, 3.8)
    let walking: boolean | undefined
    let previous = 0
    let expression = ''
    function seek(t: number) {
        const approaching = t < arrival
        const face = t >= contact - 0.2 ? 'happy' : 'neutral'
        timeline.time(t)
        if (walking !== approaching) {
            arms.detach(...arms.renderLayerChildren)
            previous = 0
        }
        for (const { actor, shadow, sign, arm, forearm, hand, palm } of players) {
            if (walking !== approaching) {
                const stride = sign === 1 ? walkRight : walkLeft
                actor.play(approaching ? stride : idle)
                if (!approaching) arms.attach(arm)
            }
            if (expression !== face) actor.express(face)
            const x = center - sign * (98 + strideSpeed * Math.max(0, arrival - t))
            actor.root.position.set(x, floor - pose.jump)
            shadow.position.set(x, floor)
            shadow.scale.x = 1 - pose.jump / 110
            palm.visible = !approaching && pose.elbow > 65
            hand.visible = !palm.visible
            if (approaching) actor.update(t - previous)
            else {
                actor.joint('face').x = sign * pose.look
                actor.joint(sign === 1 ? 'leftArm' : 'rightArm').angle = sign * pose.freeArm
                arm.angle = -sign * pose.shoulder
                forearm.angle = -sign * pose.elbow
                palm.angle = sign * pose.wrist - arm.angle - forearm.angle
            }
        }
        rays.position.set(center, floor - 161 - pose.jump)
        rays.scale.set(0.75 + pose.spark * 0.25)
        rays.alpha = pose.spark
        previous = t
        walking = approaching
        expression = face
    }
    return {
        seek,
        duration: 5,
        phase,
        resize() {
            fit(stage, engine)
        },
        destroy() {
            timeline.kill()
            arms.detachAll()
            for (const { actor } of players) engine.remove(actor)
            stage.destroy({ children: true })
        },
    }
}
