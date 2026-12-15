import { sceneFor } from './scene.js'
import { enclosure } from './kitchen.js'
import { direction } from './projection.js'

const icons = {
  samples: 'M3 3h6v15a3 3 0 0 1-6 0ZM9 10l6-6 5 5-11 11m6-6h6v7H6m0-3h.01',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  close: 'M5 5l14 14M5 19L19 5',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  plan: 'M3 3h18v18H3ZM3 12h6m3-9v8h9m-9 5v5',
  spark: 'M10 3Q10 12 2 13q8 1 8 9 1-8 9-9-8-1-9-10ZM19 2v6m-3-3h6',
  image: 'M3 4h18v16H3ZM3 16l5-5 4 4 3-3 6 6M16 8h.2',
  split: 'M9 4H3v16h6m6 0h6V4h-6m-3-2v20',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  tick: 'M5 12l4 4L19 6',
}
export function icon(name) {
  return `<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
}

export function planMap(plan, view) {
  let swing = ''
  if (view.openDoor !== undefined) {
    const [a, b, , end] = plan.doors[view.openDoor]
    const r = end - b
    swing = `<path d="M${a} ${end}a${r} ${r} 0 0 1 ${-r} ${-r}" stroke="#926c44" stroke-width=".04" stroke-dasharray=".09 .055" fill="none"/>`
  }
  plan = sceneFor(plan, view)
  const [x, z] = view.eye
  // Clip the plan cone at the first wall, door or exterior window at eye level.
  const edges = [
    ...plan.walls.filter((w) => (w[4] ?? plan.height) > view.level),
    ...plan.doors,
    ...plan.windows,
  ]
  const rays = Array.from({ length: 241 }, (_, i) => {
    const [dx, dz] = direction(view, i / 120 - 1)
    let end = Infinity
    for (const [a, b, c, d] of edges) {
      const horizontal = b === d
      const t = horizontal ? (b - z) / dz : (a - x) / dx
      const u = horizontal ? (x + t * dx - a) / (c - a) : (z + t * dz - b) / (d - b)
      if (t > 0 && t < end && u >= 0 && u <= 1) end = t
    }
    if (!Number.isFinite(end)) end = 2
    return [(x + dx * end).toFixed(3), (z + dz * end).toFixed(3)]
  })
  return floorMap(plan, '平面图，绿色扇形表示拍摄方向', `
    <polygon points="${view.eye} ${rays.join(' ')}" fill="#5c9779" opacity=".23"/>
    ${swing}
    <circle cx="${x}" cy="${z}" r=".28" fill="#265b47" stroke="white" stroke-width=".10"/>
`, view.closed)
}

export function floorMap(plan, label, overlay, closed = false, crop) {
  const glass = closed && enclosure(plan, true)
  const lines = (group, width, color) =>
    group
      .map(
        ([x, z, u, v]) =>
          `<line x1="${x}" y1="${z}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}"/>`,
      )
      .join('')
  const xs = plan.outline.map((p) => p[0]),
    zs = plan.outline.map((p) => p[1])
  const l = Math.min(...xs) - 0.5,
    t = Math.min(...zs) - 0.5
  const w = Math.max(...xs) - l + 0.5,
    h = Math.max(...zs) - t + 0.5
  return `<svg role="img" aria-label="${label}" viewBox="${crop ?? [l, t, w, h].join(' ')}">
    <polygon points="${plan.outline.join(' ')}" fill="#ffffff"/>
    ${plan.furniture.map(([, x, z, w, d]) => `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}" rx=".04" fill="#f0ebdf" stroke="#d3cbbc" stroke-width=".035"/>`).join('')}
    ${lines(plan.walls, plan.thickness, '#696a61')}
    ${lines(plan.windows, 0.09, '#87a2aa')}${lines(glass ? glass.panels.flat() : plan.stacks, 0.12, '#9aa4a2')}
    ${lines(plan.doors, 0.06, '#b29e86')}
    ${plan.labels.map(([name, x, z]) => `<text x="${x}" y="${z}" text-anchor="middle" dominant-baseline="middle" font-size=".43" fill="#45493f">${name}</text>`).join('')}
    ${overlay}
  </svg>`
}
