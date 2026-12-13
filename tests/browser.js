import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'

const server = await preview({ base: '/MyHome/', preview: { host: '127.0.0.1', port: 4198 } })
let browser
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const $ = (id) => page.locator('#' + id)
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  const loaded = () => page.waitForFunction(() => document.querySelector('#photo').naturalWidth >= 1536)
  await loaded()
  for (const scene of ['living', 'kitchen', 'dining']) {
    await $('view').selectOption(scene)
    for (const [i, style] of ['oak', 'walnut', 'french'].entries()) {
      await page.locator('#styles button').nth(i).click()
      const image = await $('photo').evaluate(async (el) => {
        await el.decode()
        return [el.currentSrc.split('/').pop(), el.naturalWidth, el.naturalHeight, el.hidden]
      })
      assert.deepEqual(image, [scene + '-' + style + '.png', 1536, 1024, false])
    }
  }
  await $('view').selectOption('living')
  await page.locator('#styles button').first().click()
  await $('split').click()
  await $('slider').fill('32')
  assert.equal(await $('stage').evaluate((e) => e.style.getPropertyValue('--cut')), '32%')
  await $('other').selectOption('french')
  assert.match(await $('alternate').getAttribute('src'), /living-french/)
  await $('next').click()
  await loaded()
  assert.match(await $('photo').getAttribute('src'), /kitchen-oak/)
  await $('overlay').click()
  await $('alpha').fill('65')
  assert.equal(await $('photo').evaluate((e) => e.style.opacity), '0.35')
  await $('generate').click()
  assert.match(await $('prompt').inputValue(), /图二/)
  const downloading = page.waitForEvent('download')
  await $('guideSave').click()
  const download = await downloading
  assert.equal(readFileSync(await download.path()).readUInt32BE(16), 2400)
  await $('close').click()
  await $('view').selectOption('master')
  assert.ok(await $('photo').isHidden())
  await $('generate').click()
  await $('file').setInputFiles('plans/dimensions.jpg')
  await page.getByText(/回填失败/).waitFor()
  await $('file').setInputFiles('public/photos/kitchen-walnut.png')
  await $('dialog').waitFor({ state: 'hidden' })
  assert.ok(await $('check').isVisible())
  await page.reload({ waitUntil: 'networkidle' })
  await $('view').selectOption('master')
  await page.waitForFunction(() => !document.querySelector('#photo').hidden)
  assert.match(await $('photo').getAttribute('src'), /^blob:/)
  await $('generate').click()
  await $('restore').click()
  await $('dialog').waitFor({ state: 'hidden' })
  assert.ok(await $('photo').isHidden())
  await $('plans').click()
  await $('json').fill('{}')
  await $('apply').click()
  assert.ok(await $('error').textContent())
  const plan = JSON.parse(readFileSync('src/home.json'))
  plan.name = '测试'
  await $('json').fill(JSON.stringify(plan))
  await $('apply').click()
  assert.ok(await $('photo').isHidden())
  await $('plans').click()
  await $('reset').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.locator('#styles button').last().click()
  await loaded()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375)
  await $('expand').click()
  await $('full').click()
  await $('close').click()
  await $('view').selectOption('dining')
  await $('generate').click()
  assert.ok(await $('reference1').isVisible())
  await $('close').click()
  await $('custom').click()
  await $('customName').fill('林中树屋')
  await $('customBrief').fill('苔绿色织物')
  await $('useStyle').click()
  await $('prompt').waitFor()
  assert.match(await $('prompt').inputValue(), /苔绿色织物/)
  assert.equal(await $('view').inputValue(), 'dining')
  assert.ok(await $('photo').isHidden())
  await $('close').click()
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await page.locator('#styles button').count(), 4)
  assert.deepEqual(errors, [])
  console.log('子路径、切图、叠图、底图下载、回填持久化、切换户型和手机布局通过')
} finally {
  await browser?.close()
  server.httpServer.close()
}
