import { Engine, idle, wave, walk, walkLeft, walkRight } from './src/index.js'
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
for (const [name, clip] of Object.entries({
    Idle: idle,
    Wave: wave,
    'Walk down': walk,
    'Walk left': walkLeft,
    'Walk right': walkRight,
})) {
    const button = document.createElement('button')
    button.textContent = name
    button.ariaPressed = String(clip === idle)
    button.onclick = () => {
        for (const b of find('nav').children) b.ariaPressed = String(b === button)
        actor.play(clip)
        app.render()
    }
    find('nav').append(button)
}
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
pause.onclick = () => {
    if (app.ticker.started) {
        engine.pause()
        pause.textContent = 'Resume'
    } else {
        engine.resume()
        pause.textContent = 'Pause'
    }
}
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pause.disabled = true
    pause.textContent = 'Reduced motion'
}
app.ticker.add(() => {
    if (app.ticker.lastTime % 500 < 20)
        find('span').textContent = Math.round(app.ticker.FPS) + ' FPS'
})
if (import.meta.hot) import.meta.hot.dispose(() => engine.destroy())
