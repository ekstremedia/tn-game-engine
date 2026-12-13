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
    await page.locator('#expression').selectOption('happy')
    await page.locator('input[type=checkbox]').check()
    await t.test('pause records user intent even when the stage is offscreen', async () => {
        await page.locator('#stage').evaluate(
            (stage) =>
                new Promise<void>((resolve) => {
                    stage.style.transform = 'translateX(-200vw)'
                    const observer = new IntersectionObserver(([entry]) => {
                        if (entry.isIntersecting) return
                        observer.disconnect()
                        resolve()
                    })
                    observer.observe(stage)
                }),
        )
        const button = page.locator('#pause')
        await button.click()
        await page.locator('#stage').evaluate((stage) => (stage.style.transform = ''))
        assert.equal(await button.textContent(), 'Resume')
    })
    await t.test('reduced motion changes preserve manual pause without a reload', async () => {
        const button = page.locator('#pause')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.getByText('Reduced motion').waitFor({ timeout: 1500 })
        assert.ok(await button.isDisabled())
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.getByText('Resume', { exact: true }).waitFor()
        assert.ok(await button.isEnabled())
    })
    const canvas = page.locator('canvas')
    assert.deepEqual(await canvas.screenshot(), await canvas.screenshot())
    const scrub = page.getByRole('slider', { name: 'Scene timeline' })
    const seek = async (seconds: number) =>
        scrub.evaluate((input: HTMLInputElement, t) => {
            input.valueAsNumber = t
            input.dispatchEvent(new Event('input'))
        }, seconds)
    await t.test(
        'scene plays, scrubs through the shutter and restores the paused character',
        async () => {
            const tab = page.getByRole('tab', { name: 'Photo scene' })
            await tab.click()
            await page.waitForFunction(
                () => document.querySelector<HTMLInputElement>('#scrub')!.valueAsNumber > 0.05,
            )
            await page.getByRole('button', { name: 'Pause' }).click()
            await seek(4.75)
            await page.getByText('Pick up the camera').waitFor()
            const pickup = await canvas.screenshot()
            await seek(6.67)
            await page.getByText('Take a photo').waitFor()
            assert.notDeepEqual(await canvas.screenshot(), pickup)
            await seek(8.4)
            await page.getByText('Smile').waitFor()
            await seek(4.75)
            assert.deepEqual(await canvas.screenshot(), pickup)
            await page.getByLabel('Photographer').selectOption('Nova')
            assert.equal(await scrub.inputValue(), '4.75')
            assert.notDeepEqual(await canvas.screenshot(), pickup)
            await page.getByRole('button', { name: 'Replay' }).click()
            await page.getByText('Walk to the table').waitFor()
            await tab.press('ArrowLeft')
            await page.getByRole('button', { name: 'Resume' }).waitFor()
            assert.equal(await page.locator('#expression').inputValue(), 'happy')
            assert.equal(await canvas.count(), 1)
        },
    )
    await t.test(
        'each role can change at the high five, including matching characters',
        async () => {
            await page.getByRole('tab', { name: 'High five' }).click()
            await seek(3.46)
            const left = page.getByLabel('Left character')
            const right = page.getByLabel('Right character')
            const poses = new Set<string>()
            for (const first of ['Terje', 'Nova']) {
                for (const second of ['Nova', 'Terje']) {
                    await left.selectOption(first)
                    await right.selectOption(second)
                    assert.equal(await scrub.inputValue(), '3.46')
                    assert.equal(await page.locator('#play-scene').textContent(), 'Play')
                    poses.add((await canvas.screenshot()).toString('base64'))
                }
            }
            assert.equal(poses.size, 4)
            await page.getByRole('tab', { name: 'Photo scene' }).click()
            assert.equal(await page.getByLabel('Photographer').inputValue(), 'Nova')
            await page.getByRole('tab', { name: 'Character', exact: true }).click()
            await page.locator('#character').selectOption('Nova')
            assert.equal(await canvas.count(), 1)
        },
    )
    await page.getByText('Resume', { exact: true }).click()
    await page.locator('#expression').selectOption('crying')
    for (const direction of ['left', 'right', 'down']) {
        await page.getByRole('button', { name: 'Walk ' + direction }).click()
        assert.equal(await page.locator('#expression').inputValue(), 'crying')
    }
    await page.setViewportSize({ width: 375, height: 760 })
    await page.waitForFunction(() => document.querySelector('canvas')!.clientWidth < 375)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 375))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await page.getByText('Reduced motion').waitFor()
    await t.test('small screens allow manual scene previews with reduced motion', async () => {
        await page.getByRole('tab', { name: 'Photo scene' }).click()
        assert.ok(await page.locator('#play-scene').isDisabled())
        assert.equal(await page.locator('#scrub').inputValue(), '0')
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await page.getByRole('tab', { name: 'Character' }).click()
    })
    const standing = await canvas.screenshot()
    await page.getByRole('button', { name: 'Sit down' }).click()
    assert.notDeepEqual(await canvas.screenshot(), standing)
    await page.getByRole('button', { name: 'Get up' }).click()
    await page.getByRole('button', { name: 'Sit down' }).waitFor()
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
                if (i === 0) engine.remove(a)
                else {
                    a.showSkeleton(true)
                    a.destroy()
                    b.play(wave)
                    const ticker = engine.app.ticker
                    ticker.update(performance.now() + 100)
                    if (b.joint('rightArm').angle >= -20)
                        throw Error('Surviving actor did not advance')
                }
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
    await t.test('the bent knee has an unbroken outer contour in both directions', async () => {
        await page.evaluate(async () => {
            const { Engine, walkLeft, walkRight } = await import('/dist/index.js')
            const { terje } = await import('/dist/terje.js')
            const host = document.createElement('div')
            host.style.cssText = 'width:320px;height:360px'
            document.body.append(host)
            const engine = await Engine.mount(host, { resolution: 1 })
            const actor = engine.add(terje)
            actor.root.position.set(160, 330)
            actor.joint('leftArm').visible = false
            const canvas = document.createElement('canvas')
            canvas.width = 320
            canvas.height = 360
            const ctx = canvas.getContext('2d')!
            for (const clip of [walkLeft, walkRight]) {
                actor.play(clip)
                actor.update(0.75)
                engine.app.render()
                ctx.clearRect(0, 0, 320, 360)
                ctx.drawImage(engine.app.canvas, 0, 0)
                // Sample the ink along the exposed arc from thigh to shin.
                const thigh = actor.joint('leftThigh')
                const shin = actor.joint('leftShin')
                for (let i = 0; i <= 12; i++) {
                    const angle = (shin.rotation * i) / 12
                    const { x, y } = thigh.toGlobal({
                        x: 18 * Math.cos(angle),
                        y: shin.y + 18 * Math.sin(angle),
                    })
                    const [red, , , alpha] = ctx.getImageData(x, y, 1, 1).data
                    if (alpha < 240 || red > 40) throw Error('Broken knee outline at sample ' + i)
                }
            }
            engine.destroy()
            host.remove()
        })
    })
    assert.deepEqual(errors, [])
})
