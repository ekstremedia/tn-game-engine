import { Engine, idle, wave, walk } from './src/index.ts'
import { terje } from './src/terje.ts'
const find = (s) => document.querySelector(s)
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
for (const [name, clip] of Object.entries({ Idle: idle, Wave: wave, Walk: walk })) {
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
    find('select').add(new Option(face.replace('-', ' '), face))
find('select').onchange = (e) => {
    actor.express(e.target.value)
    app.render()
}
find('[type=checkbox]').onchange = (e) => {
    actor.showSkeleton(e.target.checked)
    app.render()
}
find('[type=range]').oninput = (e) => {
    engine.speed = Number(e.target.value)
    find('output').value = engine.speed + '×'
}
find('#pause').onclick = (e) => {
    if (app.ticker.started) {
        engine.pause()
        e.target.textContent = 'Resume'
    } else {
        engine.resume()
        e.target.textContent = 'Pause'
    }
}
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    find('#pause').disabled = true
    find('#pause').textContent = 'Reduced motion'
}
app.ticker.add(() => {
    if (app.ticker.lastTime % 500 < 20)
        find('span').textContent = Math.round(app.ticker.FPS) + ' FPS'
})
if (import.meta.hot) import.meta.hot.dispose(() => engine.destroy())
