import { Application, Container, Graphics, GraphicsContext, RenderLayer } from 'pixi.js'
import { svgFragment } from './art.js'
import { gsap } from 'gsap'

export type Bone = {
    id: string
    parent?: string
    x: number
    y: number
    svg?: string
    sideSvg?: string
    hidden?: boolean
    mirror?: boolean
    layer?: number
}
export type Clip = {
    (joint: (id: string) => Container, timeline: gsap.core.Timeline): void
    view?: 'side'
}
export type Skin = {
    bones: Bone[]
    faces: Record<string, Record<string, string>>
    initial: string
    /** Whole joint subtrees to draw behind the body, back to front. */
    sideBehind?: readonly string[]
    effects?: Record<string, Clip>
}

export class Actor {
    readonly root = new Container()
    /** Disable when a scene drives this actor with its own timeline. */
    autoUpdate = true
    private behind = this.root.addChild(new RenderLayer())
    private joints = new Map<string, Container>()
    private slots = new Map<string, Graphics>()
    private overlay = new Graphics()
    private timeline?: gsap.core.Timeline
    private transitionClip?: Clip
    private backwards = false
    private effect?: gsap.core.Timeline
    private effectSlots = new Set<Graphics>()
    private debug = false
    constructor(
        private skin: Skin,
        private geometry: (svg: string) => GraphicsContext,
    ) {
        for (const bone of skin.bones) {
            if (this.joints.has(bone.id)) throw Error('Duplicate joint ' + bone.id)
            const joint = (bone.parent ? this.joint(bone.parent) : this.root).addChild(
                new Container(),
            )
            this.joints.set(bone.id, joint)
            const art = joint.addChild(new Graphics(geometry(bone.svg ?? '')))
            if (bone.hidden) art.visible = false
            if (bone.mirror) art.scale.x = -1
            this.slots.set(bone.id, art)
        }
        this.root.addChild(this.overlay).zIndex = 1000
        this.reset()
        this.express(skin.initial)
    }
    joint = (id: string) => {
        const joint = this.joints.get(id)
        if (!joint) throw Error('Missing joint ' + id)
        return joint
    }
    express(name: string) {
        const face = this.skin.faces[name]
        if (!Object.hasOwn(this.skin.faces, name)) throw Error('Unknown expression ' + name)
        this.effect?.kill()
        this.effect = undefined
        for (const graphic of this.effectSlots) graphic.visible = false
        this.effectSlots.clear()
        for (const [slot, svg] of Object.entries(face)) {
            const graphic = this.slots.get(slot)
            if (!graphic) throw Error('Missing slot ' + slot)
            graphic.context = this.geometry(svg)
        }
        // Animate the artwork inside its joint so pose resets preserve the effect.
        const effect = this.skin.effects?.[name]
        if (effect) {
            this.effect = gsap.timeline({ paused: true, repeat: -1 })
            effect((id) => {
                const graphic = this.slots.get(id)
                if (!graphic) throw Error('Missing slot ' + id)
                graphic.visible = true
                this.effectSlots.add(graphic)
                return graphic
            }, this.effect)
        }
    }
    private reset(view?: Clip['view']) {
        this.timeline?.kill()
        // A sleeve follows the torso even when drawn behind both legs.
        this.behind.detach(...this.behind.renderLayerChildren)
        if (view === 'side' && this.skin.sideBehind) {
            this.behind.attach(...this.skin.sideBehind.map(this.joint))
        }
        for (const bone of this.skin.bones) {
            const { id, x, y } = bone
            const joint = this.joint(id)
            if (bone.sideSvg !== undefined) {
                this.slots.get(id)!.context = this.geometry(
                    view === 'side' ? bone.sideSvg : (bone.svg ?? ''),
                )
            }
            joint.position.set(x, y)
            joint.zIndex = bone.layer ?? 0
            joint.tint = 0xffffff
            joint.angle = 0
            joint.scale.set(1)
        }
    }
    /** Replace the current clip, starting from the rest pose. */
    play(clip: Clip, loop = true) {
        this.transitionClip = undefined
        this.backwards = false
        this.reset(clip.view)
        // Advance from Pixi's clock only. Leave the host's GSAP ticker alone.
        this.timeline = gsap.timeline({ paused: true, repeat: loop ? -1 : 0 })
        clip(this.joint, this.timeline)
        this.update(0)
    }
    /** Hold either end of a one-shot clip. Changing direction mid-clip keeps the current pose. */
    transition(clip: Clip, active: boolean, instant = false) {
        if (this.transitionClip !== clip) {
            this.play(clip, false)
            this.transitionClip = clip
        }
        this.backwards = !active
        if (instant) {
            this.timeline?.progress(active ? 1 : 0)
            this.update(0)
        }
    }
    showSkeleton(show: boolean) {
        this.debug = show
        this.overlay.visible = show
        this.update(0)
    }
    /** Advance by elapsed seconds. Mounted actors are advanced by Engine. */
    update(seconds: number) {
        const t = this.timeline
        if (t) t.totalTime(Math.max(0, t.totalTime() + (this.backwards ? -seconds : seconds)))
        if (this.effect) this.effect.totalTime(this.effect.totalTime() + seconds)
        if (!this.debug) return
        const g = this.overlay.clear()
        for (const { id, parent } of this.skin.bones) {
            const p = this.root.toLocal({ x: 0, y: 0 }, this.joint(id))
            if (parent) {
                const q = this.root.toLocal({ x: 0, y: 0 }, this.joint(parent))
                g.moveTo(q.x, q.y).lineTo(p.x, p.y).stroke({ color: 0x00dabc, width: 2 })
            }
            g.circle(p.x, p.y, 3).fill(0xffffff).stroke({ color: 0x006655, width: 1 })
        }
    }
    destroy() {
        this.timeline?.kill()
        this.effect?.kill()
        this.behind.detach(...this.behind.renderLayerChildren)
        this.root.destroy({ children: true })
    }
}

export class Engine {
    readonly app = new Application()
    speed = 1
    private actors = new Set<Actor>()
    private cache = new Map<string, GraphicsContext>()
    private disposed = false
    private running = true
    private visible = true
    private motion = matchMedia('(prefers-reduced-motion: reduce)')
    private observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting
        this.sync()
    })
    private sync = () => {
        if (this.disposed) return
        if (this.running && this.visible && !document.hidden && !this.motion.matches)
            this.app.start()
        else this.app.stop()
    }
    static async mount(host: HTMLElement, { fps = 60, resolution = 2 } = {}) {
        const engine = new Engine()
        const app = engine.app
        await app.init({
            resizeTo: host,
            backgroundAlpha: 0,
            autoDensity: true,
            antialias: true,
            resolution: Math.min(devicePixelRatio, resolution),
            autoStart: false,
        })
        host.appendChild(app.canvas)
        app.ticker.maxFPS = fps
        app.ticker.add(({ deltaMS }) => {
            for (const actor of engine.actors)
                if (actor.autoUpdate) actor.update((deltaMS * engine.speed) / 1000)
        })
        document.addEventListener('visibilitychange', engine.sync)
        engine.motion.addEventListener('change', engine.sync)
        engine.observer.observe(host)
        engine.sync()
        return engine
    }
    add(skin: Skin) {
        const actor = new Actor(skin, (svg) => {
            let context = this.cache.get(svg)
            if (!context) {
                context = new GraphicsContext()
                if (svg)
                    context.svg(
                        '<svg xmlns="http://www.w3.org/2000/svg">' + svgFragment(svg) + '</svg>',
                    )
                this.cache.set(svg, context)
            }
            return context
        })
        this.actors.add(actor)
        actor.root.once('destroyed', () => this.actors.delete(actor))
        this.app.stage.addChild(actor.root)
        return actor
    }
    remove(actor: Actor) {
        if (this.actors.has(actor)) actor.destroy()
    }
    /** Explicit pause state, independent of visibility and motion preferences. */
    get paused() {
        return !this.running
    }
    pause() {
        this.running = false
        this.sync()
    }
    resume() {
        this.running = true
        this.sync()
    }
    destroy() {
        if (this.disposed) return
        this.disposed = true
        this.observer.disconnect()
        document.removeEventListener('visibilitychange', this.sync)
        this.motion.removeEventListener('change', this.sync)
        for (const actor of this.actors) this.remove(actor)
        for (const context of this.cache.values()) context.destroy()
        this.app.destroy(true, { children: true })
    }
}
export { idle, wave, walk, sitDown } from './clips.js'
export { createAdult, type AdultOptions } from './adult.js'
export { walkLeft, walkRight, strideSpeed } from './sideWalk.js'
