import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { project, direction } from '../src/projection.js'
import { layers, total, schedule } from '../src/services.js'
import { sceneFor } from '../src/scene.js'
import { capacity, wardrobes } from '../src/wardrobe.js'
import { doorPrompt, enclosure, kitchenMap } from '../src/kitchen.js'
import { design } from '../src/design.js'
import { inside, validate, styles, references } from '../src/plan.js'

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
  near(right, stackX)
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
    (p) => (p.fixtures = null),
    (p) => (p.fixtures[0][0] = p.furniture[0][0]),
    (p) => (p.fixtures[1][5] = p.fixtures[1][6]),
    (p) => (p.fixtures[1][6] = 3.5),
    (p) => (p.fixtures[2][1] = '3'),
    (p) => (p.views[0].openDoor = 0),
    (p) => (p.views[0].openDoor = -1),
    (p) => (p.views[0].placements = [['unknown', 1, 1, 1, 1, 1]]),
    (p) => (p.views[0].placements = [p.furniture[0], p.furniture[0]]),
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
  assert.equal(plan.views.length, 17)
  assert.equal(Object.keys(prompts).length, plan.views.length * styles.length)
  for (const { id: scene } of plan.views)
    for (const style of styles) {
      const key = scene + '-' + style.id
      const png = readFileSync('public/photos/' + key + '.png')
      assert.equal(png.toString('ascii', 1, 4), 'PNG')
      const w = png.readUInt32BE(16),
        h = png.readUInt32BE(20)
      assert.ok(w >= 1536 && 2 * w === 3 * h)
      assert.ok(design[scene] && prompts[key].prompt.includes('图一'))
      const refs = references(key, prompts)
      assert.ok(refs.length <= 2)
      for (const ref of refs) assert.ok(ref !== key && Object.hasOwn(prompts, ref))
      if (style.id !== 'oak') assert.equal(refs[0], scene + '-oak')
    }
})

test('反向机位只看到多功能区端窗和侧窗，客餐厅左右关系翻转', () => {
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
  assert.deepEqual(side[0].slice(0, 2), [9.85, 0])
  assert.deepEqual(entry[0].slice(0, 2), [9.85, 2.66])
  assert.deepEqual(closed.fixed, [11.23, 2.66, 11.72, 2.66])
  assert.equal(closed.sillHeight, 0.88)
  assert.ok(Math.abs(closed.gap - 1.42) < 0.001)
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

test('洗切、爆炒分列两边，烟机留在固定玻璃旁的实墙范围内', () => {
  const item = (id) => [...plan.fixtures, ...plan.furniture].find(([key]) => key === id)
  const wash = visible('wash'),
    wok = visible('wok')
  for (const id of ['refrigerator', 'sink', 'tap', 'pantry', 'north-counter']) assert.ok(wash.has(id), id)
  for (const id of ['hob', 'hood', 'south-cook-counter', 'window-4'])
    assert.ok(wok.has(id) && !wash.has(id), id)
  const [, x, z, w, d] = item('north-counter')
  const [, cx, cz, cw, cd] = item('south-cook-counter')
  const [, sx, , sw] = item('sink')
  const [, hx, , hw] = item('hob')
  const [, mx, , mw] = item('hood')
  const cm = (n) => Math.round(n * 100)
  assert.equal(cm(cz - cd / 2 - z - d / 2), 119)
  assert.equal(cm(sx - sw / 2 - x + w / 2), 112)
  assert.equal(cm(hx - hw / 2 - cx + cw / 2), 55)
  assert.ok(mx - mw / 2 >= enclosure(plan, true).fixed[2])
  assert.ok(mx + mw / 2 <= cx + cw / 2)
  assert.ok(mx - mw / 2 <= hx - hw / 2 && mx + mw / 2 >= hx + hw / 2)
})

test('卧室、衣帽区、电竞和卫浴各有独立有效视角，旧版不带 fixtures 的户型可导入', () => {
  for (const [id, items] of Object.entries({
    entry: ['door-4', 'entry-storage'],
    reading: ['reading-light', 'lift-table', 'nook-bench', 'pouf', 'window-5', 'window-6'],
    master: ['master-bed', 'window-7'],
    closet: ['master-wardrobe', 'dressing-mirror'],
    guest: ['guest-bed', 'guest-desk', 'guest-chair', 'guest-shelf'],
    study: ['monitor', 'gaming-chair', 'gaming-desk', 'display-cabinet'],
    bathroom: ['mirror-cabinet', 'toilet', 'washer', 'dryer', 'shower', 'basin'],
  })) {
    const shot = visible(id)
    for (const item of items) assert.ok(shot.has(item), id + ' ' + item)
  }
  const legacy = structuredClone(plan)
  delete legacy.fixtures
  validate(legacy)
})

test('走廊底图默认为合门，厨房仍可透过玻璃看见', () => {
  const v = view('corridor')
  assert.equal(v.closed, true)
  const shut = visible(v.id)
  const open = project(plan, { ...v, closed: false }, 600).visible
  assert.ok(shut.get('glass') > open.get('glass'))
  for (const key of ['dining-table', 'door-4', 'refrigerator', 'north-counter', 'south-cook-counter'])
    assert.ok(shut.has(key), key)
  assert.match(doorPrompt(v), /合拢/)
  assert.doesNotMatch(doorPrompt(v), /收起/)
  assert.match(doorPrompt(view('living')), /收起/)
  assert.deepEqual(plan.windows.slice(5, 7).map(w => w[4]), [0.45, 0.45])
})

test('全屋点位在户型内，网口不含吸顶 AP，风口和透视模型位置一致', () => {
  assert.equal(total(layers.data), 10)
  const rooms = {}
  for (const [room, , , count] of layers.data.points) rooms[room] = (rooms[room] || 0) + count
  assert.deepEqual(rooms, { 客厅: 2, 电竞房: 4, 次卧: 2, 主卧: 1, 窗边: 1 })
  const rows = Object.values(layers).flatMap(l => l.points)
  for (const [room, x, z, count, place] of rows) {
    assert.ok(inside([x, z], plan.outline), room + place)
    assert.ok(Number.isInteger(count) && count > 0)
  }
  assert.equal(schedule().split('\r\n').length, rows.length + 1)
  for (const [, x, z, , name, , target] of layers.air.points) {
    const item = plan.fixtures.find(([, a, b]) => a === x && b === z)
    assert.ok(item, name)
    if (target) {
      assert.ok(inside(target, plan.outline))
      assert.match(item[0], /^supply-/)
    }
  }
})

test('横放机位只旋转桌椅，玻璃门收口接到厨房窗边实墙，纵放机位不受影响', () => {
  const across = sceneFor(plan, view('across'))
  const item = (p, id) => p.furniture.find(([k]) => k === id)
  assert.deepEqual(view('across').eye, view('kitchen').eye)
  assert.deepEqual(item(across, 'dining-table').slice(3, 5), [1.2, 0.7])
  assert.deepEqual(item(plan, 'dining-table').slice(3, 5), [0.7, 1.2])
  assert.equal(Math.round(enclosure(across, true).gap * 100), 103)
  assert.match(kitchenMap(across, true), /103 cm/)
  assert.match(kitchenMap(plan, false), /142 cm/)
  const [x, z] = enclosure(across, true).tracks[0]
  assert.ok(plan.walls.some(([a, b, c]) => a === x && b === z && c > a))
  assert.ok(plan.walls.some(([a, b, c, d]) => a === x && b < z && c === x && d === z))
  for (const id of ['coffee-shelf', 'cup-shelf', 'espresso', 'dining-chair-south', 'dining-chair-north'])
    assert.ok(visible('across').has(id))
  for (const [i, a] of across.furniture.entries())
    for (const b of across.furniture.slice(i + 1))
      assert.ok(Math.abs(a[1]-b[1]) >= (a[3]+b[3])/2 - 0.001 ||
        Math.abs(a[2]-b[2]) >= (a[4]+b[4])/2 - 0.001, a[0] + ' / ' + b[0])
})

test('门框两端均有墙垛，床上能看见门和柜子，门槛机位向内开门', () => {
  const [x, start, , end] = plan.doors[2]
  assert.ok(plan.walls.some(([a, , c, d]) => a === x && c === x && d === start))
  assert.ok(plan.walls.some(([a, b, c]) => a === x && b === end && c === x))
  assert.ok(plan.walls.some(([a, b, c, d]) => a === x && b === 5.17 && c === 3.36 && b === d))
  for (const [room, i] of [['master', 2], ['guest', 0]]) {
    const shot = visible(room + '-return')
    assert.ok(shot.has('door-' + i) && shot.has(room + '-bed') && shot.has(room + '-wardrobe'))
    const [, , , w, , h] = plan.furniture.find(([key]) => key === room + '-wardrobe')
    const { bays } = wardrobes[room]
    assert.equal(bays.reduce((sum, b) => sum+b.width, 0), Math.round(w*100))
    for (const { zones } of bays)
      assert.equal(zones.reduce((sum, [, height]) => sum+height, 40), Math.round(h*100))
    assert.ok(capacity(bays, 3).short > capacity(bays, 6).short)
  }
  const arrival = sceneFor(plan, view('arrival'))
  assert.equal(arrival.doors[4][1], arrival.doors[4][3])
  assert.equal(plan.doors[4][0], plan.doors[4][2])
  for (const id of ['door-4', 'entry-storage', 'door-2', 'dining-table', 'tv-console'])
    assert.ok(visible('arrival').has(id))
})

test('洗烘塔同占地，单独预留两个电源且移除旧吊柜', () => {
  const washer = plan.furniture.find(([id]) => id === 'washer')
  const dryer = plan.fixtures.find(([id]) => id === 'dryer')
  assert.deepEqual(dryer.slice(1, 5), washer.slice(1, 5))
  assert.ok(dryer[5] > washer[5] && dryer[6] < plan.height)
  assert.ok(!plan.fixtures.some(([id]) => id === 'laundry-cabinet'))
  assert.equal(layers.power.points.find(p => p[4] === '洗烘塔侧方')[3], 2)
  assert.equal(total(layers.power), 69)
})
