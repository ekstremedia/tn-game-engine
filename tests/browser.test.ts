import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

test('Terje playground and standalone package', async (t) => {
    const server = await createServer({ server: { port: 0 } })
    await server.listen()
    t.after(() => server.close())
    const browser = await chromium.launch({ executablePath: process.env.CHROME })
    t.after(() => browser.close())
    const page = await browser.newPage()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(6000)
    await page.goto(server.resolvedUrls!.local[0])
    await page.getByText('Wave', { exact: true }).click()
    await page.locator('select').selectOption('happy')
    await page.locator('input[type=checkbox]').check()
    await page.getByText('Pause', { exact: true }).click()
    const canvas = page.locator('canvas')
    assert.deepEqual(await canvas.screenshot(), await canvas.screenshot())
    await page.getByText('Resume', { exact: true }).click()
    await page.locator('select').selectOption('crying')
    for (const direction of ['left', 'right', 'down']) {
        await page.getByRole('button', { name: 'Walk ' + direction }).click()
        assert.equal(await page.locator('select').inputValue(), 'crying')
    }
    await page.setViewportSize({ width: 375, height: 760 })
    await page.waitForFunction(() => document.querySelector('canvas')!.clientWidth < 375)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 375))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await page.getByText('Reduced motion').waitFor()
    assert.equal(
        await page.evaluate(async () => {
            const { Engine, wave } = await import('/dist/index.js')
            const { terje } = await import('/dist/terje.js')
            const host = document.createElement('div')
            host.style.cssText = 'width:320px;height:360px'
            document.body.append(host)
            for (let i = 0; i < 2; i++) {
                const engine = await Engine.mount(host)
                if (engine.app.ticker.started) throw Error('Reduced motion ignored')
                const a = engine.add(terje)
                const b = engine.add(terje)
                a.play(wave, false)
                a.update(0.5)
                if (a.joint('rightArm').angle > -70) throw Error('Missing wave')
                engine.remove(a)
                if (!a.root.destroyed || b.root.destroyed) throw Error('Incorrect cleanup')
                for (const face in terje.faces) {
                    b.express(face)
                    engine.app.render()
                }
                engine.destroy()
                engine.destroy()
            }
            return host.childElementCount
        }),
        0,
    )
    assert.deepEqual(errors, [])
})
