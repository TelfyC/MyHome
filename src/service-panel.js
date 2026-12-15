import { waterPath, waterSizing } from './hot-water.js'
import { layers, schedule, total } from './services.js'
import { floorMap } from './ui.js'

function markerColor([, , , , place]) {
  if (place.startsWith('回风')) return '#526995'
  if (place.startsWith('排')) return '#a14f28'
  return 'var(--ink)'
}

function pointMap(plan, points) {
  const water = points === layers.water.points
  const arrows = points.map(([, x, z, , , , target]) => target ?
    `<path d="M${x} ${z} L${target.join(' ')}" stroke="var(--ink)" stroke-width=".065" marker-end="url(#flow)"/>` : '')
  const pins = points.map((p, i) => `
    <g data-pin="${i}" transform="translate(${p[1]} ${p[2]})" fill="${markerColor(p)}">
      <title>${p[0]} · ${p[4]}</title>
      <circle r=".255" stroke="white" stroke-width=".035"/>
      <text text-anchor="middle" y=".105" font-size=".30" font-weight="600" fill="white">${i + 1}</text>
    </g>`)
  return floorMap(plan, '全屋点位示意图，编号对应下方清单', `
    <defs><marker id="flow" orient="auto" markerWidth="5" markerHeight="6" refX="4" refY="3">
      <path d="M0 0 L5 3 L0 6Z" fill="var(--ink)"/></marker></defs>
    ${water ? waterPath(points) : arrows.join('')}${pins.join('')}`, true, water ? '4.94 -1.23 8 5.52' : undefined)
}

export function showServices(plan, modal, download, initial = 'power') {
  modal('全屋点位 · 方案核对', `
    <div id="layers">${Object.entries(layers).map(([id, l]) =>
      `<button data-layer="${id}">${l.title}<small>${total(l)} ${l.unit}</small></button>`).join('')}</div>
    <div class="service-grid">
      <div>
        <div class="point-tools row">
          <small id="mapKey"></small><button id="mapZoom" aria-pressed="false">放大图纸</button>
        </div>
        <div id="points"></div>
        <div id="selection" aria-live="polite"></div>
      </div>
      <div id="waterSizing" hidden></div>
      <div>
        <p id="serviceNote"></p>
        <div id="schedule"></div>
      </div>
    </div>
    <div class="service-footer row"><small>图号按类别独立编号，位置为示意。施工前请由电气、暖通和柜体设计人员现场复核。</small>
      <button class="primary" id="exportPoints">导出全屋清单 CSV</button></div>`, 'services')
  const byId = id => document.getElementById(id)
  const list = byId('schedule')
  waterSizing(byId('waterSizing'))
  const tabs = byId('layers').querySelectorAll('button')
  function draw(key) {
    byId('waterSizing').hidden = key !== 'water'
    const { color, note, points, unit } = layers[key]
    byId('content').querySelector('.service-grid').style.setProperty('--ink', color)
    tabs.forEach(tab => tab.setAttribute('aria-pressed', tab.dataset.layer === key))
    byId('mapKey').innerHTML = key === 'air'
      ? '<span style="color:var(--ink)">↗ 送风</span>　<span style="color:#526995">● 回风</span>　<span style="color:#a14f28">● 排风</span>'
      : '点编号或清单查看用途'
    byId('points').innerHTML = pointMap(plan, points)
    byId('serviceNote').textContent = note
    list.innerHTML = points.map((p, i) => `
      <button data-index="${i}"><b style="background:${markerColor(p)}">${i + 1}</b>
      <span>${p[0]} · ${p[4]} ${p[3] > 1 ? '× ' + p[3] : ''}<small>${p[5]}</small></span></button>`).join('')
    const pins = byId('points').querySelectorAll('[data-pin]')
    const rows = list.querySelectorAll('button')
    function select(index) {
      const [room, , , count, name, use] = points[index]
      byId('selection').innerHTML = `<strong>${index + 1}　${room} · ${name}　${count} ${unit}</strong><br>${use}`
      pins.forEach((pin, i) => pin.classList.toggle('selected', i === index))
      rows.forEach((row, i) => row.setAttribute('aria-pressed', i === index))
    }
    pins.forEach((pin, i) => pin.onclick = () => {
      select(i)
      list.scrollTop = rows[i].offsetTop
    })
    rows.forEach((row, i) => row.onclick = () => {
      select(i)
      pins[i].scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
    list.scrollTop = 0
    select(0)
  }
  byId('mapZoom').onclick = e => {
    const large = byId('points').classList.toggle('large')
    e.currentTarget.setAttribute('aria-pressed', large)
    e.currentTarget.textContent = large ? '还原图纸' : '放大图纸'
    if (large) byId('points').querySelector('.selected').scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  tabs.forEach(tab => tab.onclick = () => draw(tab.dataset.layer))
  byId('exportPoints').onclick = () =>
    download('data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeff' + schedule()), '栖光-全屋点位.csv')
  draw(initial)
}
