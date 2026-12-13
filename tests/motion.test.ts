import assert from 'node:assert/strict'
import test from 'node:test'
import { GraphicsContext } from 'pixi.js'
import {
    Actor,
    idle,
    sitDown,
    walk,
    wave,
    walkRight,
    walkLeft,
    strideSpeed,
} from '../dist/index.js'
import { terje } from '../dist/terje.js'

function character(t: test.TestContext) {
    const context = new GraphicsContext()
    const actor = new Actor(terje, () => context)
    t.after(() => {
        actor.destroy()
        context.destroy()
    })
    return actor
}

test('walk plants one level shoe while the other lifts, with a smooth loop', (t) => {
    const actor = character(t)
    actor.play(walk)
    function feet() {
        return ['leftFoot', 'rightFoot'].map((id) => {
            const foot = actor.joint(id)
            const { x, y } = actor.root.toLocal({ x: 0, y: 0 }, foot)
            return { x, y, tilt: foot.getGlobalTransform().b }
        })
    }
    const start = feet()
    let previous = start
    const peak = [0, 0]
    for (let frame = 1; frame <= 120; frame++) {
        actor.update(1 / 120)
        const current = feet()
        const stance = frame <= 60 ? 1 : 0
        assert.ok(Math.abs(current[stance].x - start[stance].x) < 0.01, 'supporting shoe slides')
        assert.ok(Math.abs(current[stance].y - start[stance].y) < 0.01, 'supporting shoe floats')
        current.forEach(({ x, y, tilt }, i) => {
            peak[i] = Math.max(peak[i], start[i].y - y)
            assert.ok(Math.abs(tilt) < 0.01, 'shoe tilts')
            assert.ok(Math.hypot(x - previous[i].x, y - previous[i].y) < 1, 'abrupt step')
        })
        previous = current
    }
    assert.ok(peak.every((height) => height > 7))
    assert.ok(Math.abs(peak[0] - peak[1]) < 0.01)
})

test('switching clips resets the pose and stops the previous timeline', (t) => {
    const actor = character(t)
    actor.play(walk)
    actor.update(0.25)
    actor.play(wave, false)
    actor.update(0.5)
    assert.ok(actor.joint('rightArm').angle < -70)
    actor.play(idle)
    actor.update(0.5)
    assert.equal(actor.joint('rightArm').angle, -20)
    assert.equal(actor.joint('pelvis').x, 0)
    assert.equal(actor.joint('leftShin').y, 34)
})

test('side strides mirror each other and match the ground speed over two loops', (t) => {
    const right = character(t)
    const left = character(t)
    right.play(walkRight)
    left.play(walkLeft)
    for (let frame = 0; frame < 240; frame++) {
        for (const id of ['leftFoot', 'rightFoot', 'leftHand', 'rightHand', 'face']) {
            const a = right.root.toLocal({ x: 0, y: 0 }, right.joint(id))
            const b = left.root.toLocal({ x: 0, y: 0 }, left.joint(id))
            assert.ok(Math.abs(a.x + b.x) < 0.001 && Math.abs(a.y - b.y) < 0.001, id)
        }
        const support = right.joint(frame % 120 < 60 ? 'leftFoot' : 'rightFoot')
        const ankle = right.root.toLocal({ x: 0, y: 0 }, support)
        const expected = strideSpeed * (0.25 - (frame % 60) / 120)
        assert.ok(Math.abs(ankle.x - expected) < 0.01, 'sliding shoe')
        assert.ok(Math.abs(ankle.y + 19) < 0.01, 'floating shoe')
        right.update(1 / 120)
        left.update(1 / 120)
    }
    left.play(walk)
    assert.equal(left.joint('pelvis').scale.x, 1)
    assert.equal(left.joint('face').x, 0)
    assert.equal(left.joint('rightArm').zIndex, 3)
})

test('side views draw the far arm behind both legs and keep the same shoe in front', (t) => {
    const actor = character(t)
    const farArm = actor.joint('rightArm')
    const farLeg = actor.joint('rightThigh')
    const nearLeg = actor.joint('leftThigh')
    for (const clip of [walkRight, walkLeft]) {
        actor.play(clip)
        const layer = farArm.parentRenderLayer
        assert.ok(layer)
        assert.equal(farArm.parent, actor.joint('torso'))
        assert.ok(!actor.joint('leftArm').parentRenderLayer)
        for (let frame = 0; frame < 60; frame++) {
            actor.update(1 / 60)
            assert.deepEqual(layer.renderLayerChildren, [farArm, farLeg, nearLeg])
        }
    }
    actor.play(walk)
    for (const joint of [farArm, farLeg, nearLeg]) {
        assert.ok(!joint.parentRenderLayer)
        assert.equal(joint.tint, 0xffffff)
    }
    assert.equal(actor.joint('rightFoot').scale.y, 1)
})

test('cross-legged sitting holds, reverses mid-motion and restores the standing pose', (t) => {
    const actor = character(t)
    actor.play(idle)
    const hip = actor.joint('pelvis')
    const standing = hip.y
    const x = (id: string) => actor.joint(id).getGlobalTransform().tx
    const standingFoot = x('leftFoot')
    actor.transition(sitDown, true)
    actor.update(0.3)
    const halfway = hip.y
    assert.ok(halfway > standing)
    actor.transition(sitDown, false)
    assert.equal(hip.y, halfway)
    actor.update(0.4)
    assert.ok(Math.abs(hip.y - standing) < 0.001)
    actor.transition(sitDown, true)
    actor.update(1)
    const seated = hip.y
    assert.ok(seated > standing + 40)
    assert.ok(x('leftShin') < x('rightShin'))
    assert.ok(x('leftFoot') > 0 && x('rightFoot') < 0)
    actor.update(3)
    assert.equal(hip.y, seated)
    actor.transition(sitDown, false)
    actor.update(1)
    assert.ok(Math.abs(hip.y - standing) < 0.001)
    assert.ok(Math.abs(x('leftFoot') - standingFoot) < 0.001)
    assert.equal(actor.joint('rightFoot').scale.x, 1)
})
