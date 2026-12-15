import { floorMap } from './ui.js'

// Nominal allocations in centimetres. The elevations are viewed from the
// accessible side of each wardrobe, not through the back visible from bed.
export const wardrobes = {
  master: {
    room: '主卧',
    bays: [
      { width: 60, zones: [['长挂', 164], ['抽屉', 44]] },
      { width: 58, zones: [['短挂', 104], ['短挂', 104]] },
      { width: 56, zones: [['短挂', 104], ['叠放', 52], ['抽屉', 52]] },
    ],
    access: '中间两根短杆各用一根，右列加一根共用短杆。叠衣和床单分放在右下格、132 × 48 cm 配饰浅柜，浅柜不计入挂衣数。',
    clearance: '床侧到柜背约 72.5 cm，床尾到对墙约 108 cm。穿衣镜在主柜中间移门，移动时保持与主卧门垂直。主卧门洞按 90 cm 居中，两端各留约 6.5 cm 实墙收口。图中为门洞宽，门套与开启净宽需实测。',
  },
  guest: {
    room: '次卧',
    bays: [
      { width: 85, zones: [['长挂', 160], ['抽屉', 46]] },
      { width: 85, zones: [['短挂', 106], ['叠放', 50], ['抽屉', 50]] },
    ],
    access: '衣柜和长桌都留给未来的孩子。顶柜收被褥，低层放日用衣物和玩具筐，床底留空方便清扫。挂衣量单独计算。',
    clearance: '床尾到柜前约 55 cm，采用推拉门。下部抽屉先核对可拉出深度，必要时改成搁板或抽拉篮。',
  },
}

export function capacity(bays, spacing) {
  // Set aside 4 cm per bay for partitions and fittings.
  let long = 0, short = 0
  for (const { width, zones } of bays) {
    const count = Math.floor((width - 4) / spacing)
    for (const [name] of zones) {
      if (name === '长挂') long += count
      if (name === '短挂') short += count
    }
  }
  return { long, short }
}

export function showMasterDoor(plan, modal) {
  const [x, top, , bottom] = plan.doors[2]
  const span = Math.round((bottom - top) * 100)
  const [, bx, bz, bw, bd] = plan.furniture.find(([id]) => id === 'master-bed')
  const [, mx, mz, mw] = plan.fixtures.find(([id]) => id === 'dressing-mirror')
  const map = floorMap({ ...plan, labels: [] }, '主卧门洞、床头实墙、镜面朝向与衣帽区平面', `
    <g fill="#34453d" font-size=".145" text-anchor="middle">
      <text x="1.39" y="5.85">主柜 · 取衣面朝衣帽区</text>
      <text x="1.39" y="6.48">床侧约 72.5 cm</text>
      <path d="M${mx-mw/2} ${mz}h${mw}" stroke="#296787" stroke-width=".06"/>
      <path d="M${mx} ${mz}v-1.17l-.08 .11m.08-.11 .08 .11" stroke="#296787" stroke-width=".025" fill="none"/>
      <text x=".96" y="5.25" fill="#296787">穿衣镜</text>
      <path d="M${bx-bw/2+.07} ${bz-bd/2}v${bd}" stroke="#996b44" stroke-width=".115"/>
      <g fill="#fffdfa" stroke="#c7b8a6" stroke-width=".016">
        <rect x=".24" y="6.95" width=".41" height=".68" rx=".08"/>
        <rect x=".24" y="7.9" width=".41" height=".68" rx=".08"/>
      </g>
      <text x="1.38" y="7.72">床头靠左墙</text>
      <text x="1.38" y="7.98">床下留空</text>
      <text x="1.43" y="9.17">窗侧约 72.5 cm</text>
      <text x="2.71" y="7.72">床尾</text>
      <text x="2.71" y="7.98">108 cm</text>
      <text transform="translate(.3 4.87) rotate(-90)">配饰浅柜</text>
      <text x="1.91" y="4.84">衣帽区</text>
      <text x="3.58" y="4.63">过道</text>
      <text x="2.43" y="4.6" fill="#007d79">${span} cm</text>
      <path d="M${x} ${top}V${bottom}" stroke="#007d79" stroke-width=".065"/>
      <path d="M${x-.11} ${top}h.22M${x-.11} ${bottom}h.22" stroke="#a65321" stroke-width=".045"/>
      <path d="M2.58 6.28V5.12l-.12 .15m.12-.15 .12 .15" stroke="#007d79" stroke-width=".032" fill="none"/>
      <text x="2.78" y="6.49">从床边进入</text>
    </g>`, false, '-.23 3.73 4.13 6.04')
  modal('主卧 · 门洞与衣帽区', `<div class="large-map master-layout">${map}</div>
    <p>棕色床头靠实墙，蓝色箭头指向镜面朝向的内墙，原浅柜处挂画。绿色门线两端的棕色短线是门框位置。上端接次卧横墙，下端补齐到电竞房转角。两侧横墙之间净距约 103 cm，门洞居中后两端各留约 6.5 cm 墙垛。</p>
    <small>门洞宽度尚未扣除门框。门套、开关位置与门扇开向需现场确认。</small>`)
}

function elevation(bays, height) {
  const width = bays.reduce((n, bay) => n + bay.width, 0)
  function zone(x, y, w, h, label) {
    const hang = label.endsWith('挂')
    const drawer = label === '抽屉'
    return `<g transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" fill="${hang ? '#e7efe8' : drawer ? '#ddc7a8' : '#f4eadb'}" stroke="#906f50" stroke-width="1"/>
      ${hang ? `<path d="M4 10H${w-4}" stroke="#456650" stroke-width="2"/>` : ''}
      ${drawer ? `<path d="M${w/2-7} 6h14" stroke="#735638" stroke-width="2"/>` : ''}
      <text x="${w/2}" y="${h/2}" dy="3">${label}</text>
    </g>`
  }
  let x = 0
  const columns = bays.map(({ width: w, zones }) => {
    let y = 40
    const shapes = zones.map(([label, h]) => {
      const shape = zone(x, y, w, h, label)
      y += h
      return shape
    })
    const note = `<text x="${x+w/2}" y="${height+14}">${w} cm</text>`
    x += w
    return shapes.join('') + note
  })
  return `<svg class="elevation" viewBox="-3 -3 ${width + 6} ${height + 22}" role="img" aria-label="衣柜内部正立面，分格标注为名义宽度" fill="#433d33" font-size="8" text-anchor="middle">
    ${zone(0, 0, width, 40, '顶柜 · 换季被褥')}${columns.join('')}</svg>`
}

export function showWardrobe(plan, id, modal) {
  const { room, bays, access, clearance } = wardrobes[id]
  const [, , , w, d, h] = plan.furniture.find(([key]) => key === id + '-wardrobe')
  const cm = n => Math.round(n * 100)
  modal(room + ' · 衣柜分区与容量', `
    <div class="wardrobe-layout">
      ${elevation(bays, cm(h))}
      <div>
        <h3>宽 ${cm(w)} × 深 ${cm(d)} × 高 ${cm(h)} cm</h3>
        <p>${access}</p>
        <label for="spacing">单件挂衣占宽</label>
        <select id="spacing">
          <option value="3">薄衫 · 3 cm</option>
          <option value="4" selected>日常 · 4 cm</option>
          <option value="6">厚衣 · 6 cm</option>
        </select>
        <output id="estimate" aria-live="polite"></output>
        <p>${clearance}</p>
        <small>按每列扣除 4 cm 板材和五金余量估算。顶柜高约 40 cm。分区为建议，实际容量随衣架、叠放方式及柜体尺寸变化。</small>
      </div>
    </div>`, 'wardrobe')
  const spacing = document.getElementById('spacing')
  function refresh() {
    const { long, short } = capacity(bays, Number(spacing.value))
    document.getElementById('estimate').textContent = `长挂约 ${long} 件　短挂约 ${short} 件　合计约 ${long + short} 件`
  }
  spacing.onchange = refresh
  refresh()
}
