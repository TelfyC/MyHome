import { sceneFor } from './scene.js'
import { enclosure, doorColors } from './kitchen.js'

// Plan coordinates are metres, x to the right and z down the paper.
// Split each opening into its real sill, lintel and frame before projection.
export function blocks(plan, doorState, closed = false) {
  const parts = []
  const { height, thickness } = plan
  let id
  function box(x, z, w, d, low, high, color) {
    if (low < high)
      parts.push({ id, left: x - w / 2, right: x + w / 2, near: z - d / 2, far: z + d / 2, low, high, color })
  }
  function line([x, z, u, v], low, high, color, width = thickness) {
    box((x + u) / 2, (z + v) / 2, Math.abs(u - x) || width, Math.abs(v - z) || width, low, high, color)
  }
  id = 'wall'
  for (const wall of plan.walls) line(wall, 0, wall[4] ?? height, 238)
  function opening(segment, bottom, top, fill) {
    const [x, z, u, v] = segment
    line(segment, 0, bottom, 238)
    line(segment, top, height, 238)
    if (fill) line(segment, bottom, top, fill, 0.035)
    for (const t of bottom && Math.hypot(u - x, v - z) > 1 ? [0, 0.5, 1] : [0, 1]) {
      box(x + (u - x) * t, z + (v - z) * t, 0.055, 0.055, bottom, top, 67)
    }
    line(segment, top - 0.04, top, 67, 0.06)
    if (bottom) line(segment, bottom, bottom + 0.04, 67, 0.06)
  }
  plan.windows.forEach((s, i) => {
    id = 'window-' + i
    opening(s, s[4], s[5], 255)
  })
  plan.doors.forEach((s, i) => {
    id = 'door-' + i
    if (plan.openFrame?.index === i) {
      opening(plan.openFrame.frame, 0, s[4], null)
      line(s, 0, s[4] - 0.04, 175, 0.035)
    } else opening(s, 0, s[4], 175)
  })
  id = 'glass'
  const kitchen = enclosure(plan, doorState ? doorState === 'closed' : closed)
  if (kitchen) {
    const top = height - 0.08
    // In a normal guide glass is transparent. In the inspection overlay,
    // depth-test each pane against the same furniture and wall geometry.
    const mark = (segment, low, bank) => {
      const from = parts.length
      const [x, z, u, v] = segment
      line(segment, low, low + 0.025, 80, 0.03)
      line(segment, top - 0.03, top, 80, 0.03)
      for (const [a, b] of [
        [x, z],
        [u, v],
      ])
        box(a, b, 0.029, 0.029, low, top, 65)
      if (doorState) {
        for (const part of parts.slice(from)) part.bank = bank
        line(segment, low, top, 0, 0.009)
        Object.assign(parts.at(-1), { bank, pane: true })
      }
    }
    kitchen.tracks.forEach((track, i) => {
      line(track, top, height, 182, 0.09)
      parts.at(-1).bank = i
      for (const panel of kitchen.panels[i]) mark(panel, 0, i)
    })
    line(kitchen.fixed, top, height, 182, 0.09)
    parts.at(-1).bank = 2
    mark(kitchen.fixed, kitchen.sillHeight, 2)
  } else {
    for (const s of plan.stacks) opening(s, 0, height - 0.08, null)
  }

  const tableZ = plan.furniture.find(([key]) => key === 'dining-table')?.[2]
  for (const [key, x, z, w, d, low, high] of plan.fixtures ?? []) {
    id = key
    if (key === 'bath-heater') {
      box(x, z, w, d, low, high, 212)
      box(x, z, w * 0.88, d * 0.6, low - 0.008, low, 112)
      box(x, z + d * 0.39, w * 0.88, d * 0.09, low - 0.008, low, 72)
      continue
    }
    if (key === 'heater-cabinet') {
      box(x, z, w, d, low, high, 199)
      for (const y of [low + 0.08, high - 0.08])
        box(x, z + d/2, w * 0.86, 0.01, y, y + 0.035, 135)
      continue
    }
    if (key === 'microwave') {
      box(x, z, w, d, low, high, 212)
      box(x + w/2, z + d*0.08, 0.008, d*0.71, low + 0.03, high - 0.03, 53)
      continue
    }
    if (key === 'robot-dock') {
      box(x, z, w, d, low + 0.13, high, 213)
      box(x - w * 0.39, z, w * 0.22, d, low, low + 0.13, 72)
      continue
    }
    if (/^(supply|return|extract)-/.test(key)) {
      box(x, z, w, d, low, high, 72)
      box(x, z, w, d, high, height, 224)
      continue
    }
    box(x, z, w, d, low, high, { hood: 91, hob: 50, sink: 90, monitor: 43, 'monitor-2': 43, 'pc-1': 67, 'pc-2': 67, pegboard: 127 }[key] ?? 192)
    if (key === 'hood') box(x, z - 0.03, w, 0.46, low, low + 0.24, 45)
  }
  for (const [key, x, z, w, d, h] of plan.furniture) {
    id = key
    const slab = (low, high, color) => box(x, z, w, d, low, high, color)
    if (key === 'sofa-plant') {
      slab(0, 0.42, 174)
      box(x, z, 0.06, 0.06, 0.42, h, 90)
      slab(0.85, h, 98)
    } else if (key === 'lift-table') {
      slab(h - 0.045, h, 135)
      box(x, z, 0.08, 0.08, 0, h - 0.045, 97)
    } else if (key.includes('table') || key.endsWith('desk') || key.startsWith('dining-')) {
      const chair = key.includes('chair')
      const seat = chair ? 0.46 : h
      slab(seat - 0.065, seat, 128)
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          box(x + i * (w / 2 - 0.055), z + j * (d / 2 - 0.055), 0.052, 0.052, 0, seat - 0.065, 107)
      if (chair) {
        const side = z < tableZ ? -1 : 1
        box(x, z + side * (d / 2 - 0.03), w, 0.06, seat, h, 143)
      }
    } else if (key === 'living-sofa') {
      slab(0.08, 0.46, 197)
      box(x + w / 2 - 0.13, z, 0.26, d, 0.46, h, 198)
      for (const side of [-1, 1]) box(x - 0.13, z + side * (d / 2 - 0.09), w - 0.26, 0.18, 0.46, 0.69, 188)
    } else if (key === 'reading-chair') {
      slab(0.12, 0.5, 185)
      box(x, z - d / 2 + 0.09, w, 0.18, 0.5, h, 171)
      for (const side of [-1, 1]) box(x + side * (w / 2 - 0.045), z + 0.09, 0.09, d - 0.18, 0.5, 0.68, 142)
    } else if (key === 'reading-lamp') {
      slab(0, 0.05, 94)
      box(x, z, 0.025, 0.025, 0.05, h, 90)
      box(x + 0.09, z, 0.2, 0.07, h - 0.06, h, 126)
    } else if (key === 'tv-console') {
      slab(0.09, h, 150)
      box(x - 0.1, z, 0.055, 1.45, h + 0.08, h + 0.9, 45)
    } else if (key === 'luggage-cabinet') {
      slab(0, h, 148)
      for (const side of [-1, 1])
        box(x - w/2, z + side*d/4, 0.02, d/2 - 0.012, 0.015, h - 0.02, 176)
    } else if (key.endsWith('-bed')) {
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          box(x + i * (w/2 - 0.09), z + j * (d/2 - 0.08), 0.055, 0.055, 0, 0.15, 137)
      slab(0.15, 0.27, 156)
      slab(0.27, 0.54, 204)
      if (key === 'master-bed' && w > d) box(x - w/2 + 0.06, z, 0.12, d, 0.54, h, 165)
      else box(x, z + (key === 'guest-bed' ? -1 : 1) * (d / 2 - 0.06), w, 0.12, 0.54, h, 165)
    } else if (key === 'entry-storage') {
      slab(0.36, 0.43, 161)
      slab(1.79, h, 194)
      const seat = w * 75 / 155
      box(x + seat / 2, z, w - seat, d, 0, 1.79, 175)
      box(x - (w - seat) / 2, z + 0.15, seat, 0.035, 0, 1.79, 135)
    } else if (key === 'coffee-sideboard') {
      // Keep the window bay open all the way down to the floor.
      const bay = 0.55, end = z - d/2, span = (d - bay)/2
      slab(h - 0.04, h, 211)
      box(x, end + 0.01, w, 0.02, 0, h - 0.04, 168)
      box(x, z + bay/2, w, d - bay, 0, h - 0.04, 95)
      for (const i of [0.5, 1.5])
        box(x + w/2, end + bay + i*span, 0.02, span - 0.012, 0.055, h - 0.04, 168)
    } else if (key === 'nook-bench') {
      slab(0, h - 0.08, 95)
      for (const side of [-1, 1])
        box(x + side*w/4, z - d/2, w/2 - 0.012, 0.02, 0.035, h - 0.08, 168)
      slab(h - 0.08, h, 211)
    } else if (key === 'guest-chair' || key.startsWith('gaming-chair')) {
      slab(0.38, 0.47, 122)
      box(x + (key === 'guest-chair' ? -1 : 1) * (w / 2 - 0.05), z, 0.1, d, 0.47, h, 116)
      box(x, z, 0.11, 0.11, 0, 0.38, 75)
    } else if (key === 'toilet') {
      slab(0, 0.43, 215)
      box(x - w / 2 + 0.09, z, 0.18, d, 0.43, h, 211)
    } else if (key === 'shower') {
      slab(0, 0.04, 210)
      for (const side of [-1, 0, 1]) box(x + side * (w / 2 - 0.02), z + d / 2, 0.033, 0.035, 0.04, h, 66)
      box(x, z + d / 2, w, 0.035, h - 0.03, h, 66)
    } else {
      slab(0, key.includes('counter') ? h - 0.04 : h, 169)
      if (key.includes('counter')) slab(h - 0.04, h + 0.01, 211)
    }
  }
  return parts
}

export function direction({ eye: [x, z], target: [u, v], fov }, offset = 0) {
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const slope = offset * Math.tan((fov * Math.PI) / 360)
  return [dx - dz * slope, dz + dx * slope]
}

// One horizontal ray per image column. Each rectangle covers an interval
// of depths. Depth-test the vertical face and exposed top/bottom separately.
export function project(plan, view, width = 1920, doorState) {
  plan = sceneFor(plan, view)
  const height = Math.round((width * 2) / 3)
  const pixels = new Uint8ClampedArray(width * height * 4)
  const owners = new Uint16Array(width * height)
  const depth = new Float32Array(height)
  const parts = blocks(plan, doorState, view.closed)
  const [x, z] = view.eye,
    eye = view.level
  const focal = width / 2 / Math.tan((view.fov * Math.PI) / 360)
  const horizon = height * 0.45
  const elevation = Array.from({ length: height }, (_, y) => (horizon - y - 0.5) / focal)
  for (let col = 0; col < width; col++) {
    let [dx, dz] = direction(view, ((col + 0.5) * 2) / width - 1)
    dx ||= 1e-12
    dz ||= 1e-12
    depth.fill(Infinity)
    for (let i = 0; i < parts.length; i++) {
      const b = parts[i]
      const a = (b.left - x) / dx,
        c = (b.right - x) / dx,
        e = (b.near - z) / dz,
        f = (b.far - z) / dz
      const tx = Math.min(a, c),
        tz = Math.min(e, f)
      const start = Math.max(0.015, tx, tz),
        end = Math.min(Math.max(a, c), Math.max(e, f))
      if (start >= end) continue
      const top = b.high - eye,
        bottom = b.low - eye
      const y0 = Math.max(0, Math.ceil(horizon - 0.5 - (focal * top) / (top < 0 ? end : start)))
      const y1 = Math.min(height, Math.ceil(horizon - 0.5 - (focal * bottom) / (bottom > 0 ? end : start)))
      for (let y = y0; y < y1; y++) {
        const level = elevation[y]
        const t = level * start < bottom ? bottom / level : level * start > top ? top / level : start
        if (t >= depth[y]) continue
        depth[y] = t
        const idx = y * width + col
        owners[idx] = i + 1
        const shade = t > start ? (top < 0 ? 1.09 : 0.72) : tx > tz ? (dx > 0 ? 0.86 : 0.77) : 0.96
        pixels[4 * idx] = b.color === 255 ? 255 : b.color * shade
      }
    }
  }
  const inks = doorColors.map((hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((c) => parseInt(c, 16)),
  )
  const visible = new Map()
  for (let i = 0; i < owners.length; i++) {
    const owner = owners[i]
    let gray = owner ? pixels[4 * i] : i / width < horizon ? 222 : 185
    if (owner) {
      const id = parts[owner - 1].id
      visible.set(id, (visible.get(id) || 0) + 1)
    }
    if (doorState) {
      const part = parts[owner - 1]
      const ink = inks[part?.bank]
      if (ink) {
        pixels.set(ink, 4 * i)
        pixels[4 * i + 3] = part.pane ? 78 : 255
      } else pixels[4 * i] = 0
      continue
    }
    if ((i % width && owner !== owners[i - 1]) || (i >= width && owner !== owners[i - width])) gray *= 0.62
    pixels[4 * i] = pixels[4 * i + 1] = pixels[4 * i + 2] = gray
    pixels[4 * i + 3] = 255
  }
  return { width, height, pixels, visible }
}
