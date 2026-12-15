import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cabinets, clearance, fridgeOption, kitchenSizes, microwaveFit } from '../src/kitchen-review.js'
import { layers } from '../src/services.js'
import { sceneFor } from '../src/scene.js'

const plan = JSON.parse(readFileSync('src/home.json'))
const sizes = kitchenSizes(plan)

test('开门余量从冰箱正面量到灶台，机身突出和门板前伸分开算', () => {
  assert.deepEqual([sizes.opening, sizes.leftGap, sizes.rightGap], [79, 4, 5])
  assert.equal(sizes.aisle, 119)
  assert.equal(sizes.installed, 73)
  assert.deepEqual([0, 35, 70, 50].map(r => clearance(sizes, sizes.installed, r)), [109, 74, 39, 59])
  assert.equal(clearance(sizes, 63, 35), 84)
  assert.ok(clearance(sizes, 95, 90) < 0)
})

test('两排分柜合计不超过台面，水槽和灶具各落在指定柜内', () => {
  const totals = cabinets.map(row => row.reduce((sum, bay) => sum + bay.width, 0))
  assert.deepEqual(totals, [sizes.counter, sizes.stove])
  assert.ok(sizes.prep >= sizes.counter - cabinets[0][2].width)
  assert.ok(sizes.prep + 60 <= sizes.counter)
  assert.ok(sizes.hobX >= sizes.stoveX + sizes.stove - cabinets[1][2].width)
  assert.ok(sizes.hobX + sizes.hobWidth <= sizes.stoveX + sizes.stove)
})

test('20 升微波炉在台面上满足示例净距，留有落盘位，两种餐桌朝向均避开开门区域', () => {
  const m = microwaveFit(plan)
  assert.ok(m.withinTop && m.counterHeight >= 85)
  assert.ok(m.above >= 20 && m.rear >= 10 && m.windowGap >= 5 && m.landing >= 50)
  assert.equal(m.front, 4.3)
  const [, x, z, depth, width, bottom] = plan.fixtures.find(([id]) => id === 'microwave')
  const [, , dockZ, , , , dockTop] = plan.fixtures.find(([id]) => id === 'robot-dock')
  assert.ok(Math.abs(z - dockZ) < width/2 && bottom > dockTop)
  for (const view of plan.views.filter(v => ['kitchen', 'across'].includes(v.id))) {
    for (const [key, cx, cz, w, d] of sceneFor(plan, view).furniture.filter(([id]) => id.startsWith('dining-')))
      assert.ok(cz - d/2 > z + width/2 || cx - w/2 > x + depth/2 + width, key)
  }
  const sockets = layers.power.points.filter(p => p[4].includes('微波炉'))
  assert.equal(sockets.length, 1)
  assert.ok(sockets[0][2] > z + width/2 && sockets[0][3] === 1)
})

test('加宽双开门冰箱时同步扣减碗柜与切配面，错位双人站位保留', () => {
  assert.equal(sizes.hobCenter - sizes.sinkX, 73)
  for (const width of [70, 85, 90, 95]) {
    const k = fridgeOption(sizes, width)
    assert.equal(k.opening + k.counter, sizes.span)
    assert.equal(k.drawer + 45 + 75, k.counter)
    assert.equal(k.prep + k.sinkWidth/2, k.sinkX)
    assert.equal(k.fridgeX + width + k.rightGap, sizes.span)
  }
  const wide = fridgeOption(sizes, 90)
  assert.deepEqual([wide.opening, wide.drawer, wide.prep], [99, 43, 92])
  assert.equal(clearance(wide, wide.installed, wide.fridgeWidth/2), 64)
  assert.equal(sizes.fridgeWidth, 70)
})
