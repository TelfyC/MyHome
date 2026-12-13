import { doorPrompt } from '../src/kitchen.js'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { validate, promptFor, styles, references } from '../src/plan.js'
import { project } from '../src/projection.js'

const [id = 'living', styleId = 'oak', path] = process.argv.slice(2)
const plan = validate(JSON.parse(readFileSync(path || 'src/home.json')))
const view = plan.views.find((v) => v.id === id)
const style = styles.find((s) => s.id === styleId)
if (!view || !style) {
  console.error(
    '可选机位',
    plan.views.map((v) => v.id),
    '可选风格',
    styles.map((s) => s.id),
  )
  process.exit(1)
}
const key = id + '-' + styleId
const prompts = path ? {} : JSON.parse(readFileSync('src/prompts.json'))
const { width, height, pixels, visible } = project(plan, view, 2400)
const prompt = prompts[key]?.prompt ?? promptFor(view, style, Boolean(path), visible)
const refs = references(key, prompts)
mkdirSync('output', { recursive: true })
const folder = mkdtempSync('output/' + key + '-')
writeFileSync(folder + '/01-guide.png', PNG.sync.write({ width, height, data: Buffer.from(pixels) }))
refs.forEach((ref, i) =>
  copyFileSync('public/photos/' + ref + '.png', folder + '/0' + (2 + i) + '-' + ref + '.png'),
)
writeFileSync(folder + '/prompt.txt', prompt + (path ? '' : doorPrompt(view)) + '\n')
console.log('参考图与提示词已保存到', folder)
