import type { Engine, Skin } from '../src/index.js'
import { photoScene } from './scene.js'
import { highFive } from './highFive.js'

// Each file contributes one compatible skin to every role. Names come from filenames.
const skins = new Map<string, Skin>()
for (const [path, skin] of Object.entries(
    import.meta.glob<Skin>('./characters/*.ts', { eager: true, import: 'default' }),
)) {
    skins.set(path.split('/').pop()!.slice(0, -3), skin)
}

export function picker(field: HTMLSelectElement, initial = 'Terje') {
    for (const name of skins.keys()) field.add(new Option(name, name))
    field.value = initial
    return () => skins.get(field.value)!
}

export interface Scene {
    duration: number
    phase(time: number): string
    seek(time: number): void
    resize(): void
    destroy(): void
}

interface Definition {
    tab: string
    title: string
    roles: { label: string; initial: string }[]
    create(engine: Engine, ...cast: Skin[]): Scene
}

const scenes: Definition[] = [
    {
        tab: 'Photo scene',
        title: 'Photo time',
        roles: [{ label: 'Photographer', initial: 'Terje' }],
        create: photoScene,
    },
    {
        tab: 'High five',
        title: 'High five',
        roles: [
            { label: 'Left character', initial: 'Terje' },
            { label: 'Right character', initial: 'Nova' },
        ],
        create: highFive,
    },
]

/** Keep each role's selection when switching tabs, even when two roles use the same skin. */
export function sceneTabs(list: HTMLElement, cast: HTMLElement, change: () => void) {
    return scenes.map(({ tab, title, roles, create }, i) => {
        const button = document.createElement('button')
        button.textContent = tab
        button.id = 'scene-tab-' + i
        button.role = 'tab'
        button.ariaSelected = 'false'
        button.setAttribute('aria-controls', 'scene-controls')
        button.tabIndex = -1
        list.append(button)
        const fields = roles.map(({ label, initial }) => {
            const wrapper = document.createElement('label')
            wrapper.textContent = label
            const field = document.createElement('select')
            field.onchange = change
            wrapper.append(field)
            return { wrapper, skin: picker(field, initial) }
        })
        return (engine: Engine) => {
            if (cast.firstElementChild !== fields[0]?.wrapper)
                cast.replaceChildren(...fields.map((field) => field.wrapper))
            return { title, scene: create(engine, ...fields.map((field) => field.skin())) }
        }
    })
}
