import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { project, direction } from '../src/projection.js'
import { enclosure } from '../src/kitchen.js'
import { validate, styles } from '../src/plan.js'

const plan = JSON.parse(readFileSync('src/home.json'))
const prompts = JSON.parse(readFileSync('src/prompts.json'))
const view = (id) => plan.views.find((v) => v.id === id)
const visible = (id) => project(plan, view(id), 600).visible

test('手写尺寸和已确认的餐厨关系', () => {
  validate(plan)
  assert.equal(plan.outline.length, 20)
  assert.equal(plan.windows.length, 9)
  assert.equal(plan.doors.length, 5)
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6)
  const [x, z, right] = plan.windows[2]
  const [stackX, bottom] = plan.stacks[1]
  near(right - x - plan.thickness, 2.5)
  near(bottom - z - plan.thickness, 3.45)
  near(right - stackX, 0.5)
  near(Math.max(...plan.outline.map((p) => p[0])) - right - plan.thickness, 2.62)
  const [left, , end, step] = plan.windows[6]
  near(end - left - plan.thickness, 1.95)
  near(right - left - plan.thickness, 3.3)
  near(step - (1.8 + plan.thickness) - bottom - plan.thickness, 4.6)
  for (const [i, a] of plan.furniture.entries()) {
    for (const b of plan.furniture.slice(i + 1))
      assert.ok(
        Math.abs(a[1] - b[1]) >= (a[3] + b[3]) / 2 - 0.001 ||
          Math.abs(a[2] - b[2]) >= (a[4] + b[4]) / 2 - 0.001,
        a[0] + ' / ' + b[0],
      )
  }
})

test('从客厅确实能看到餐厨两窗、长凳、咖啡柜和厨房，卫浴内部被门挡住', () => {
  const far = visible('living'),
    close = visible('kitchen')
  for (const id of [
    'window-2',
    'window-3',
    'dining-table',
    'dining-bench',
    'coffee-sideboard',
    'north-counter',
    'glass',
  ]) {
    assert.ok(far.get(id) > 200, id)
    assert.ok(close.get(id) > 200, id)
  }
  assert.ok(close.get('dining-table') > far.get('dining-table') * 5)
  assert.ok(far.has('door-1') && !far.has('washer') && !far.has('basin'))
  assert.ok(!close.has('living-sofa'))
  assert.ok(direction(view('living'), 1)[0] > 0 && direction(view('dining'), 1)[0] < 0)
})

test('真正的实墙必须挡住餐厅，后排物件不可穿墙', () => {
  const copy = structuredClone(plan)
  copy.walls.push([6, 4.1, 12, 4.1])
  const frame = project(copy, view('living'), 480)
  assert.ok(frame.visible.has('living-sofa') && !frame.visible.has('dining-table'))
  assert.ok(!frame.visible.has('window-2'))
})

test('拒绝无效机位、斜墙、错误窗高及 HTML 标签', () => {
  for (const edit of [
    (p) => (p.views[0].eye = [-8, 0]),
    (p) => (p.views[0].eye = [6.33, 6]),
    (p) => (p.views[0].eye = p.views[0].target),
    (p) => p.walls.push([0, 1, 2, 3]),
    (p) => (p.windows[0][4] = 2.6),
    (p) => (p.labels[0][0] = '<img>'),
    (p) => p.views.push(p.views[0]),
  ]) {
    const copy = structuredClone(plan)
    edit(copy)
    assert.throws(() => validate(copy))
  }
})

test('各机位可独立投影，样图齐全且原图分辨率与画幅合格', () => {
  for (const v of plan.views) assert.ok(visible(v.id).size > 3)
  assert.deepEqual(
    readdirSync('public/photos')
      .filter((f) => f.endsWith('.png'))
      .sort(),
    Object.keys(prompts)
      .map((id) => id + '.png')
      .sort(),
  )
  for (const scene of ['living', 'kitchen', 'dining'])
    for (const style of styles) {
      const key = scene + '-' + style.id
      const png = readFileSync('public/photos/' + key + '.png')
      assert.equal(png.toString('ascii', 1, 4), 'PNG')
      const w = png.readUInt32BE(16),
        h = png.readUInt32BE(20)
      assert.ok(w >= 1536 && 2 * w === 3 * h)
      assert.ok(prompts[key].includes('图一'))
    }
})

test('反向机位只看到阅读角端窗和侧窗，客餐厅左右关系翻转', () => {
  const back = visible('dining')
  assert.deepEqual([...back.keys()].filter((k) => k.startsWith('window')).sort(), ['window-5', 'window-6'])
  const sofa = plan.furniture.find(([id]) => id === 'living-sofa')
  const tv = plan.furniture.find(([id]) => id === 'tv-console')
  for (const id of ['living', 'dining']) {
    const [dx, dz] = direction(view(id))
    const side = -dz * (sofa[1] - tv[1]) + dx * (sofa[2] - tv[2])
    assert.equal(side > 0, id === 'living')
  }
})

test('新户型不能重复在窗户位置堆墙', () => {
  const copy = structuredClone(plan)
  copy.walls.push([9.85, -1.01, 7.13, -1.01])
  assert.throws(() => validate(copy), /重叠/)
})

test('两组移门在厨房转角闭合，桌椅、咖啡柜和客餐通道留在外面', () => {
  const closed = enclosure(plan, true)
  const open = enclosure(plan, false)
  assert.deepEqual(open.panels.flat(), plan.stacks)
  const [side, entry] = closed.panels
  assert.deepEqual([side.length, entry.length], [5, 4])
  const spans = [...side, ...entry, closed.fixed]
  for (let i = 1; i < spans.length; i++) assert.deepEqual(spans[i - 1].slice(2), spans[i].slice(0, 2))
  assert.deepEqual(side[0].slice(0, 2), [9.35, -0.9])
  assert.deepEqual(entry[0].slice(0, 2), [9.35, 2.66])
  assert.deepEqual(closed.fixed, [11.23, 2.66, 11.72, 2.66])
  assert.equal(closed.sillHeight, 0.88)
  assert.ok(Math.abs(closed.gap - 0.92) < 0.001)
  for (const [id, x, z, width, depth] of plan.furniture) {
    if (id.startsWith('dining-') || id === 'coffee-sideboard') assert.ok(x + width / 2 < side[0][0], id)
    if (id.includes('counter') || id === 'refrigerator') {
      assert.ok(x - width / 2 > side[0][0] && z + depth / 2 < entry[0][1], id)
    }
  }
  for (const v of ['living', 'kitchen', 'dining']) {
    const a = project(plan, view(v), 600, 'open').visible
    const b = project(plan, view(v), 600, 'closed').visible
    assert.ok(b.get('glass') > a.get('glass'))
    for (const id of ['dining-table', 'dining-bench', 'dining-chair-south', 'coffee-sideboard'])
      assert.equal(b.get(id), a.get(id), v + '/' + id)
  }
})
