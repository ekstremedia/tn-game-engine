/** The viewBox frames the standalone preview. Preserve joint-local coordinates in Pixi. */
export function svgFragment(source: string) {
    const start = source.indexOf('<svg')
    if (start < 0) return source
    return source.slice(source.indexOf('>', start) + 1, source.lastIndexOf('</svg>'))
}
