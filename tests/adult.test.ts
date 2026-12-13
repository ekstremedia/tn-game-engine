import assert from 'node:assert/strict'
import test from 'node:test'
import { Graphics, GraphicsContext } from 'pixi.js'
import { Actor, createAdult, idle, walk, wave, walkLeft, walkRight } from '../dist/index.js'
import { terje } from '../dist/terje.js'

test('an outfit changes the artwork without changing joints or shared motions', (t) => {
    const adult = createAdult({
        skin: '#b67654',
        shade: '#955034',
        top: '#399c95',
        parts: { hair: '' },
    })
    assert.deepEqual(
        adult.bones.map(({ svg, sideSvg, ...joint }) => joint),
        terje.bones.map(({ svg, sideSvg, ...joint }) => joint),
    )
    for (const id of ['head', 'hair', 'torso', 'leftHand', 'rightForearm']) {
        assert.notEqual(
            adult.bones.find((b) => b.id === id)?.svg,
            terje.bones.find((b) => b.id === id)?.svg,
        )
    }
    const context = new GraphicsContext()
    const actor = new Actor(adult, () => context)
    const reference = new Actor(terje, () => context)
    t.after(() => {
        reference.destroy()
        actor.destroy()
        context.destroy()
    })
    for (const clip of [idle, wave, walk, walkLeft, walkRight]) {
        actor.play(clip)
        actor.update(0.25)
        reference.play(clip)
        reference.update(0.25)
        for (const id of ['head', 'leftFoot', 'rightHand']) {
            assert.deepEqual(
                actor.joint(id).getGlobalTransform(),
                reference.joint(id).getGlobalTransform(),
            )
        }
    }
    adult.faces.sad.mouth = ''
    assert.ok(terje.faces.sad.mouth)
})

test('adult expressions replace every face slot and restore the original smile', (t) => {
    const art = new Map<string, GraphicsContext>()
    const actor = new Actor(terje, (svg) => {
        if (!art.has(svg)) art.set(svg, new GraphicsContext())
        return art.get(svg)!
    })
    t.after(() => {
        actor.destroy()
        for (const context of art.values()) context.destroy()
    })
    const faces = [
        'sad',
        'crying',
        'angry',
        'laughing',
        'thoughtful',
        'neutral',
        'happy',
        'surprised',
        'sleepy',
        'calm-happy',
    ]
    const unique = new Set<string>()
    for (const name of faces) {
        actor.express(name)
        const face = terje.faces[name]
        unique.add(JSON.stringify(face))
        for (const id of ['eyes', 'brows', 'mouth']) {
            const graphic = actor.joint(id).getChildAt<Graphics>(0)
            assert.equal(graphic.context, art.get(face[id]))
        }
    }
    assert.equal(unique.size, faces.length)
    assert.throws(() => actor.express('unknown'), /Unknown expression/)
})

test('tears fall, repeat across clip changes and stop when the face changes', (t) => {
    const context = new GraphicsContext()
    const actor = new Actor(terje, () => context)
    t.after(() => {
        actor.destroy()
        context.destroy()
    })
    const left = actor.joint('leftTear').getChildAt<Graphics>(0)
    const right = actor.joint('rightTear').getChildAt<Graphics>(0)
    assert.ok(!left.visible && !right.visible)
    actor.express('crying')
    actor.update(0.5)
    assert.ok(left.visible && right.visible && left.y > right.y && right.y > 0)
    const y = left.y
    actor.play(walk)
    actor.update(0.1)
    assert.ok(left.y > y)
    actor.update(0.45)
    assert.ok(left.y < y)
    actor.express('sad')
    actor.update(1)
    assert.ok(!left.visible && !right.visible)
})

test('turning swaps the silhouette without stretching the face or changing expression', (t) => {
    const art = new Map<string, GraphicsContext>()
    const actor = new Actor(terje, (svg) => {
        if (!art.has(svg)) art.set(svg, new GraphicsContext())
        return art.get(svg)!
    })
    t.after(() => {
        actor.destroy()
        for (const context of art.values()) context.destroy()
    })
    const context = (id: string) => actor.joint(id).getChildAt<Graphics>(0).context
    actor.express('neutral')
    const front = context('hair')
    const eyes = context('eyes')
    actor.play(walkRight)
    const side = context('hair')
    assert.notEqual(side, front)
    for (const clip of [walkRight, walkLeft, walk, idle]) {
        actor.play(clip)
        actor.update(0.25)
        assert.equal(context('hair'), clip.view === 'side' ? side : front)
        assert.equal(context('eyes'), eyes)
        for (const id of ['eyes', 'mouth', 'brows']) {
            const { a, b, c, d } = actor.joint(id).getGlobalTransform()
            assert.ok(Math.abs(Math.hypot(a, b) - 1) < 1e-6)
            assert.ok(Math.abs(Math.hypot(c, d) - 1) < 1e-6)
        }
    }
})
