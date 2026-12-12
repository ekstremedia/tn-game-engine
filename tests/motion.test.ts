import assert from 'node:assert/strict'
import test from 'node:test'
import { GraphicsContext } from 'pixi.js'
import { Actor, idle, walk, wave } from '../dist/index.js'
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
