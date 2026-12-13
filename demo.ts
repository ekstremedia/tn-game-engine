import { Engine, idle, sitDown, wave, walk, walkLeft, walkRight } from './src/index.js'
import { picker, sceneTabs, type Scene } from './demo/cast.js'
function find<T extends HTMLElement = HTMLElement>(selector: string) {
    const element = document.querySelector<T>(selector)
    if (!element) throw Error('Missing playground control ' + selector)
    return element
}
const character = find<HTMLSelectElement>('#character')
const selected = picker(character)
const expression = find<HTMLSelectElement>('#expression')
const skeleton = find<HTMLInputElement>('[type=checkbox]')
const speed = find<HTMLInputElement>('#character-controls [type=range]')
const pause = find<HTMLButtonElement>('#pause')
const engine = await Engine.mount(find('#stage'))
let actor = engine.add(selected())
const { app } = engine
let scene: Scene | undefined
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
function loadExpressions() {
    const skin = selected()
    expression.replaceChildren()
    for (const face of Object.keys(skin.faces))
        expression.add(new Option(face.replace('-', ' '), face))
    expression.value = skin.initial
}
loadExpressions()
character.onchange = () => {
    engine.remove(actor)
    actor = engine.add(selected())
    loadExpressions()
    actor.showSkeleton(skeleton.checked)
    buttons[0].button.click()
    layout()
}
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

const createScenes = sceneTabs(find('.tabs'), find('.cast'), () => {
    mountScene()
    showFrame(elapsed)
    app.render()
})
const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[role=tab]'))
let activeTab = 0
const play = find<HTMLButtonElement>('#play-scene')
const replay = find<HTMLButtonElement>('#replay')
const scrub = find<HTMLInputElement>('#scrub')
const time = find<HTMLOutputElement>('#time')
const phase = find('#phase')

let elapsed = 0
let playing = false
let characterPaused = false

function showFrame(seconds: number) {
    if (!scene) return
    const { duration } = scene
    elapsed = Math.min(seconds, duration)
    scene.seek(elapsed)
    scrub.value = String(elapsed)
    time.value = elapsed.toFixed(2) + ' / ' + duration.toFixed(2) + ' s'
    const description = scene.phase(elapsed)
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
function mountScene() {
    scene?.destroy()
    const current = createScenes[activeTab - 1](engine)
    find('#scene-title').textContent = current.title
    scene = current.scene
    scrub.max = String(scene.duration)
    scene.resize()
}
function switchTab(index: number) {
    if (activeTab === index) return
    if (activeTab === 0) characterPaused = engine.paused
    activeTab = index
    const active = index !== 0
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
        find('#scene-controls').setAttribute('aria-labelledby', tabs[index].id)
        mountScene()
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
        const next = (i + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length
        tabs[next].focus()
        switchTab(next)
    }
})
scrub.oninput = () => {
    setPlaying(false)
    showFrame(scrub.valueAsNumber)
    app.render()
}
play.onclick = () => {
    if (elapsed === scene?.duration) startScene()
    else setPlaying(!playing)
}
replay.onclick = startScene
app.ticker.add(({ deltaMS }) => {
    if (scene && playing) showFrame(elapsed + deltaMS / 1000)
})
