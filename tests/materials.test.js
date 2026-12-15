import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { styles } from '../src/plan.js'
import { choicesFor, materials, materialCsv, palettes, rooms } from '../src/materials.js'
import { checks, comparisons, sources } from '../src/material-references.js'

const plan = JSON.parse(readFileSync('src/home.json'))

test('每个机位只属于一个选材空间，重点项目按当前视角展开', () => {
  assert.deepEqual(rooms.flatMap(r => r.views).sort(), plan.views.map(v => v.id).sort())
  for (const room of rooms) {
    for (const view of room.views) {
      const items = choicesFor(room, view)
      assert.ok(items.length)
      const focus = materials.find(m => m.focus?.includes(view))
      if (focus) assert.equal(items[0], focus)
    }
  }
  for (const m of materials) {
    for (const area of m.areas) assert.ok(rooms.some(r => r.name === area))
    for (const view of m.focus ?? []) assert.ok(plan.views.some(v => v.id === view))
    assert.ok(m.quote && m.inspect && m.risk)
  }
})

test('每种风格均有独立选材和全屋报价表，跨房间项目只导出一次', () => {
  for (const m of materials)
    assert.equal(new Set(styles.map(s => m[s.id])).size, styles.length)
  for (const s of styles) {
    assert.ok(palettes[s.id].advice)
    const rows = materialCsv(s, sources).split('\r\n')
    assert.equal(rows.length, materials.length + 1)
    for (const [i, m] of materials.entries()) {
      assert.ok(m[s.id] && rows[i + 1].includes(m[s.id]))
      assert.equal(rows[i + 1].split('","').length, rows[0].split('","').length)
    }
    assert.equal(rows.filter(line => line.includes('"木地板"')).length, 1)
  }
})

test('选材、对照和签单建议均附可访问的外部资料地址', () => {
  for (const item of [...materials, ...Object.values(comparisons), ...checks]) {
    assert.ok(item.refs.length)
    for (const key of item.refs) {
      const [name, url] = sources[key]
      assert.ok(name && new URL(url).protocol === 'https:')
    }
  }
})
