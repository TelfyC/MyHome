// Both sliding banks start at their parking end. The entry bank starts
// where the dining bank ends. The low wall carries the last fixed pane.
export function enclosure(plan, closed) {
  const [side, front] = plan.stacks
  if (!front || side[0] !== side[2] || front[1] !== front[3] || side[0] !== front[0]) return null
  const [x, z] = front
  const sill = plan.walls.find(
    ([a, b, c, d, h]) => b === z && d === z && a >= front[2] && c > a && h > 0 && h < plan.height,
  )
  if (
    !sill ||
    sill[4] >= plan.height - 0.08 ||
    !plan.furniture.some(([id]) => ['south-prep-counter', 'south-cook-counter'].includes(id))
  )
    return null
  const fixed = sill.slice(0, 4)
  const tracks = [
    [x, side[1], x, z],
    [x, z, sill[0], z],
  ]
  const panels = tracks.map(([a, b, c, d], i) => {
    if (!closed) return [plan.stacks[i]]
    const count = i === 0 ? 5 : 4
    const point = (n) => [a + ((c - a) * n) / count, b + ((d - b) * n) / count]
    return Array.from({ length: count }, (_, j) => [...point(j), ...point(j + 1)])
  })
  const table = plan.furniture.find(([id]) => id === 'dining-table')
  const gap = table ? x - table[1] - table[3] / 2 : null
  return { tracks, panels, fixed, sillHeight: sill[4], gap }
}

export const doorColors = ['#007d79', '#c45c16', '#455b76']

export function doorPrompt(view) {
  const joint = '餐厅侧吊轨在大窗右侧的厨房实墙转角贴墙收口，门框不跨窗，不留空隙。'
  if (view.closed)
    return ' 厨房两组通顶透明玻璃移门完全合拢，餐厅侧五扇与玄关侧四扇在转角垂直接合，末端连接矮墙上方固定玻璃。无缺口，餐桌和走廊留在门外。' + joint
  if (!['living', 'dining', 'kitchen', 'wash', 'wok', 'entry', 'arrival', 'across'].includes(view.id)) return ''
  return ' 两组玻璃移门均收起，顶部两条吊轨只沿厨房的餐厅侧与玄关侧呈直角相接。餐厅侧五扇叠在实墙转角，玄关侧四扇叠在厨房转角。玄关侧另一端接矮墙上方固定玻璃。餐桌、长凳、咖啡柜均在门外，客厅到餐桌之间不出现门扇、横梁或轨道。' + joint
}

// Detail crop of the same floor plan (metres, drawing orientation).
export function kitchenMap(plan, closed) {
  const { tracks, panels, fixed, gap } = enclosure(plan, closed)
  const [x, z] = tracks[1]
  const line = ([a, b, c, d], color, width, attr = '') =>
    `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="${width}" ${attr}/>`
  function bank(group, i) {
    return group
      .map((s) => {
        const [a, b, c, d] = s
        return (
          line(s, doorColors[i], closed ? 0.07 : 0.13) +
          `<circle cx="${a}" cy="${b}" r=".047" fill="${doorColors[i]}" stroke="white" stroke-width=".016"/>
         <circle cx="${c}" cy="${d}" r=".047" fill="${doorColors[i]}" stroke="white" stroke-width=".016"/>`
        )
      })
      .join('')
  }
  const counter = plan.furniture.find(([id]) => id === 'north-counter')
  const stove = plan.furniture.find(([id]) => id === 'south-cook-counter')
  const front = counter[2] + counter[4] / 2
  const width = stove[2] - stove[4] / 2 - front
  const table = x - gap
  const limit = Math.max(...plan.outline.map(([a]) => a))
  const sink = plan.fixtures.find(([id]) => id === 'sink')
  const left = counter[1] - counter[3] / 2
  const prep = sink[1] - sink[3] / 2 - left
  const tableX = plan.furniture.find(([id]) => id === 'dining-table')[1]
  const aisle = x - gap / 2
  return `<svg viewBox="6.91 -1.25 6.02 5.12" role="img" aria-label="餐桌和通道在厨房外。两组玻璃门在厨房左下角相接。" font-size=".21" text-anchor="middle" fill="#34453d">
    <rect x="6.91" y="-1.25" width="6.02" height="5.12" fill="#f8f7f2"/>
    <polygon points="${plan.outline.join(' ')}" fill="#fff"/>
    ${closed ? `<polygon points="${x},${z} ${x},${tracks[0][1]} ${limit},${tracks[0][1]} ${limit},${z}" fill="#dcf2eb"/>` : ''}
    ${plan.furniture
      .filter(([, a, b]) => a > 7 && b < 3.8)
      .map(
        ([, a, b, w, d]) =>
          `<rect x="${a - w / 2}" y="${b - d / 2}" width="${w}" height="${d}" rx=".045" stroke="#b8ab98" stroke-width=".018" fill="#efe7db"/>`,
      )
      .join('')}
    ${plan.walls.map((s) => line(s, '#686c65', 0.15)).join('')}
    ${plan.windows.map((s) => line(s, '#90a9b7', 0.07)).join('')}
    ${tracks.map((s, i) => line(s, doorColors[i], 0.038, 'stroke-dasharray=".075 .055"')).join('')}
    <path d="M${x} 0l.33 -.47h1.1" stroke="#007d79" stroke-width=".025" fill="none"/>
    <text x="10.69" y="-.56" fill="#007d79" font-size=".17">实墙转角收口</text>
    ${panels.map(bank).join('')}
    ${line(fixed, doorColors[2], 0.115)}
    <path d="M${table} 1.62v.14m0-.07h${gap}m0-.07v.14" stroke="#65716b" fill="none" stroke-width=".018"/>
    <text x="${x - gap / 2}" y="1.54" font-size=".172">${Math.round(gap * 100)} cm</text>
    <path d="M${aisle} 3.57V2.13m-.1 .13 .1-.13 .1 .13" stroke="#6f756c" stroke-width=".033" fill="none"/>
    <text x="${aisle}" y="3.78">至客厅</text>
    <text x="${tableX}" y="1.67">餐桌</text><text x="8.1" y="3.22" font-weight="600">餐厅</text>
    <text x="10.88" y="1.47" font-weight="600">厨房</text>
    <text x="10.78" y="3.37">玄关</text>
    <g font-size=".17">
      <text x="${left + prep / 2}" y=".5" font-size=".14">切配 ${Math.round(prep * 100)} cm</text>
      <text x="11.38" y=".5">单槽</text>
      <text x="12.18" y=".5">冰箱</text>
      <text x="11.52" y="2.32">装盘</text>
      <text x="12.1" y="2.32">爆炒</text>
      <path d="M11.57 ${front}v${width}m-.08-.1 .08.1 .08-.1M11.49 ${front + 0.1}l.08-.1 .08.1" stroke="#65716b" stroke-width=".019" fill="none"/>
      <text x="12.05" y="1.4">${Math.round(width * 100)} cm</text>
    </g>
    <text x="7.5" y="-.05" font-size=".16" transform="rotate(-90 7.5 -.05)">咖啡柜</text>
  </svg>`
}
