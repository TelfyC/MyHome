import { styles } from './plan.js'
import { choicesFor, materialCsv, palettes, rooms } from './materials.js'
import { comparisons, checks, sources } from './material-references.js'
import { icon } from './ui.js'
import './material-panel.css'

function links(keys) {
  return '<div class="mat-refs">' + keys.map(key => {
    const [label, url] = sources[key]
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
  }).join('') + '</div>'
}

function itemCard(item, style, expanded) {
  return `<details class="mat-item" ${expanded ? 'open' : ''}>
    <summary><strong>${item.name}</strong><span>${item[style.id]}</span></summary>
    <dl>
      <dt>易踩坑</dt><dd>${item.risk}</dd>
      <dt>写进报价</dt><dd>${item.quote}</dd>
      <dt>到场核对</dt><dd>${item.inspect}</dd>
    </dl>
    ${links(item.refs)}
  </details>`
}

export function showMaterials(viewId, selectedStyle, modal, download) {
  const initial = rooms.find(room => room.views.includes(viewId)) ?? rooms[0]
  let room = initial
  let style = styles.find(s => s.id === selectedStyle.id) ?? styles[0]
  let section = '按房间选材'
  const sections = ['按房间选材', '材料对照', '签单验收']
  let topic = '板材'
  const buttons = (attribute, options) => options.map(value =>
    `<button data-${attribute}="${value}">${value}</button>`).join('')

  modal('选材避坑', `<div class="mat-layout">
    <div class="mat-preview">
      <div class="modes row" aria-label="参考风格">${buttons('palette', styles.map(s => s.name))}</div>
      <div id="matSample"></div>
      <button class="primary" id="exportMaterials">${icon('download')}导出全屋报价清单</button>
      <small>按内置效果图建议选材，实际树种、颜色和规格以签字封样为准。</small>
    </div>
    <div class="mat-guide">
      <div class="mat-sections">${buttons('section', sections)}</div>
      <div id="matRooms">${buttons('room', rooms.map(r => r.name))}</div>
      <div id="matTopics" hidden>${buttons('topic', Object.keys(comparisons))}</div>
      <div id="matList"></div>
      <small>资料核对至 2026 年 12 月 · 中国大陆。地方指南和合同范本供参考，施工按所在地要求和产品说明复核。</small>
    </div>
  </div>`, 'material-dialog')
  const root = document.querySelector('.material-dialog')
  const list = root.querySelector('#matList')
  function update(styleOnly = false) {
    const { colors, title, advice } = palettes[style.id]
    const preview = room === initial ? viewId : room.views[0]
    const photo = import.meta.env.BASE_URL + 'photos/' + preview + '-' + style.id + '.png'
    const sample = root.querySelector('#matSample')
    if (sample.dataset.photo !== photo) {
      sample.dataset.photo = photo
      sample.innerHTML = `<div><img src="${photo}" alt="${style.name} · ${room.name}">
          <div class="mat-swatches">${colors.map(color => `<i style="background:${color}"></i>`).join('')}</div>
        </div><div><h3>${title}</h3><p>${advice}</p></div>`
    }
    for (const button of root.querySelectorAll('.mat-layout button:not(#exportMaterials)')) {
      const { palette, section: tab, room: area, topic: subject } = button.dataset
      button.setAttribute('aria-pressed', palette === style.name || tab === section || area === room.name || subject === topic)
    }
    root.querySelector('#matRooms').hidden = section !== sections[0]
    root.querySelector('#matTopics').hidden = section !== sections[1]
    if (section === sections[0]) {
      const items = choicesFor(room, preview)
      if (styleOnly) {
        list.querySelectorAll('summary span').forEach((text, i) => { text.textContent = items[i][style.id] })
        return
      }
      list.innerHTML = items.map((item, i) => itemCard(item, style, i === 0)).join('')
    } else if (section === sections[1]) {
      const { intro, notes, refs } = comparisons[topic]
      list.innerHTML = `<p>${intro}</p>
        ${notes.map(([name, text]) => `<article><h3>${name}</h3><p>${text}</p></article>`).join('')}
        ${links(refs)}`
    } else {
      list.innerHTML = checks.map(step =>
        `<article><h3>${step.title}</h3><p>${step.text}</p>${links(step.refs)}</article>`).join('')
    }
    root.scrollTop = 0
  }
  root.querySelectorAll('[data-palette]').forEach((button, i) => {
    button.onclick = () => { style = styles[i]; update(true) }
  })
  root.querySelectorAll('[data-room]').forEach((button, i) => {
    button.onclick = () => { room = rooms[i]; update() }
  })
  root.querySelectorAll('[data-topic]').forEach(button => {
    button.onclick = () => { topic = button.dataset.topic; update() }
  })
  root.querySelectorAll('[data-section]').forEach((button, i) => {
    button.onclick = () => { section = sections[i]; update() }
  })
  root.querySelector('#exportMaterials').onclick = () =>
    download('data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeff' + materialCsv(style, sources)),
      '栖光-' + style.name + '-全屋报价清单.csv')
  update()
}
