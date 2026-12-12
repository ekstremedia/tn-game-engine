export const ink = '#20151f'
export function path(d: string, fill = 'none', width = 4, stroke = ink) {
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
}
