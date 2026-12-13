import { Engine, idle, sitDown, wave, walk, walkLeft, walkRight } from './src/index.js'
import { terje } from './src/terje.js'
function find<T extends HTMLElement = HTMLElement>(selector: string) {
    const element = document.querySelector<T>(selector)
    if (!element) throw Error('Missing playground control ' + selector)
    return element
}
const expression = find<HTMLSelectElement>('select')
const skeleton = find<HTMLInputElement>('[type=checkbox]')
const speed = find<HTMLInputElement>('[type=range]')
const pause = find<HTMLButtonElement>('#pause')
const engine = await Engine.mount(find('#stage'))
const actor = engine.add(terje)
const { app } = engine
function layout() {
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
    find<HTMLOutputElement>('output').value = engine.speed + '×'
}
function syncPauseButton() {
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
        find('span').textContent = Math.round(app.ticker.FPS) + ' FPS'
})
import.meta.hot?.dispose(() => {
    reducedMotion.removeEventListener('change', syncPauseButton)
    engine.destroy()
})
