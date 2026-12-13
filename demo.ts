import { photoScene, duration, scenePhase } from './demo/scene.js'
import { Engine, idle, sitDown, wave, walk, walkLeft, walkRight } from './src/index.js'
import { terje } from './src/terje.js'
function find<T extends HTMLElement = HTMLElement>(selector: string) {
    const element = document.querySelector<T>(selector)
    if (!element) throw Error('Missing playground control ' + selector)
    return element
}
const expression = find<HTMLSelectElement>('select')
const skeleton = find<HTMLInputElement>('[type=checkbox]')
const speed = find<HTMLInputElement>('#character-controls [type=range]')
const pause = find<HTMLButtonElement>('#pause')
const engine = await Engine.mount(find('#stage'))
const actor = engine.add(terje)
const { app } = engine
let scene: ReturnType<typeof photoScene> | undefined
function layout() {
    scene?.resize()
    const { width, height } = app.screen
    actor.root.scale.set(Math.min(height / 380, width / 300))
    actor.root.position.set(width / 2, height * 0.865)
    app.render()
}
app.renderer.on('resize', layout)
actor.play(idle)
layout()
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const nav = find('nav')
const motions = {
    Idle: idle,
    Wave: wave,
    'Walk down': walk,
    'Sit down': sitDown,
    'Walk left': walkLeft,
    'Walk right': walkRight,
}
let seated = false
const buttons = Object.entries(motions).map(([name, clip]) => {
    const button = document.createElement('button')
    button.textContent = name
    button.ariaPressed = String(clip === idle)
    button.onclick = () => {
        seated = clip === sitDown && !seated
        for (const item of buttons) {
            if (item.clip === sitDown) item.button.textContent = seated ? 'Get up' : 'Sit down'
            item.button.ariaPressed = String(item.clip === clip && (clip !== sitDown || seated))
        }
        if (clip === sitDown) actor.transition(sitDown, seated, reducedMotion.matches)
        else actor.play(clip)
        app.render()
    }
    nav.append(button)
    return { button, clip }
})
for (const face of Object.keys(terje.faces))
    expression.add(new Option(face.replace('-', ' '), face))
expression.value = terje.initial
expression.onchange = () => {
    actor.express(expression.value)
    app.render()
}
skeleton.onchange = () => {
    actor.showSkeleton(skeleton.checked)
    app.render()
}
speed.oninput = () => {
    engine.speed = speed.valueAsNumber
    find<HTMLOutputElement>('#character-controls output').value = engine.speed + '×'
}
function syncPauseButton() {
    if (scene) return setPlaying(playing)
    pause.disabled = reducedMotion.matches
    const label = engine.paused ? 'Resume' : 'Pause'
    pause.textContent = reducedMotion.matches ? 'Reduced motion' : label
}
pause.onclick = () => {
    if (engine.paused) engine.resume()
    else engine.pause()
    syncPauseButton()
}
reducedMotion.addEventListener('change', syncPauseButton)
syncPauseButton()
app.ticker.add(() => {
    if (app.ticker.lastTime % 500 < 20)
        find('#fps').textContent = Math.round(app.ticker.FPS) + ' FPS'
})
import.meta.hot?.dispose(() => {
    reducedMotion.removeEventListener('change', syncPauseButton)
    scene?.destroy()
    engine.destroy()
})

const tabs = [find('button#character-tab'), find('button#scene-tab')]
const play = find<HTMLButtonElement>('#play-scene')
const replay = find<HTMLButtonElement>('#replay')
const scrub = find<HTMLInputElement>('#scrub')
const time = find<HTMLOutputElement>('#time')
const phase = find('#phase')
scrub.max = String(duration)
let elapsed = 0
let playing = false
let characterPaused = false

function showFrame(seconds: number) {
    elapsed = Math.min(Math.round(seconds * 10000) / 10000, duration)
    scene?.seek(elapsed)
    scrub.value = String(elapsed)
    time.value = elapsed.toFixed(2) + ' / ' + duration.toFixed(2) + ' s'
    const description = scenePhase(elapsed)
    if (phase.textContent !== description) phase.textContent = description
    if (elapsed === duration) setPlaying(false)
}
function setPlaying(enabled: boolean) {
    playing = enabled && !reducedMotion.matches
    if (playing) engine.resume()
    else engine.pause()
    play.textContent = playing ? 'Pause' : 'Play'
    play.disabled = reducedMotion.matches
    replay.textContent = reducedMotion.matches ? 'Reset' : 'Replay'
}
function startScene() {
    showFrame(0)
    setPlaying(true)
    app.render()
}
function switchTab(index: number) {
    const active = index === 1
    if (active === Boolean(scene)) return
    tabs.forEach((tab, i) => {
        tab.ariaSelected = String(i === index)
        tab.tabIndex = i === index ? 0 : -1
    })
    find('article').classList.toggle('scene', active)
    find('#character-controls').hidden = active
    find('#scene-controls').hidden = !active
    actor.root.visible = !active
    actor.autoUpdate = !active
    if (active) {
        characterPaused = engine.paused
        scene = photoScene(engine)
    } else {
        scene?.destroy()
        scene = undefined
        if (characterPaused) engine.pause()
        else engine.resume()
        syncPauseButton()
    }
    app.resize()
    layout()
    if (active) startScene()
}
tabs.forEach((tab, i) => {
    tab.onclick = () => switchTab(i)
    tab.onkeydown = (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        tabs[1 - i].focus()
        switchTab(1 - i)
    }
})
scrub.oninput = () => {
    setPlaying(false)
    showFrame(scrub.valueAsNumber)
    app.render()
}
play.onclick = () => {
    if (elapsed === duration) startScene()
    else setPlaying(!playing)
}
replay.onclick = startScene
app.ticker.add(({ deltaMS }) => {
    if (scene && playing) showFrame(elapsed + deltaMS / 1000)
})
