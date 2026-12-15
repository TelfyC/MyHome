import { cabinets, clearance, fridgeOption, kitchenSizes, microwaveFit } from './kitchen-review.js'
import { styles } from './plan.js'
import './kitchen-panel.css'

const modes = [
  ['关门', '一人洗菜、一人炒菜可以错位站，尽量不在两人之间穿行。', () => 0],
  ['双门 90°', '门扇本身没有扫到灶台，但取物人正站在主厨背后。开火前一次取齐，两人错时进出。', k => k.fridgeWidth/2],
  ['整扇 90°', '整宽单扇会挤占灶前站位，不建议选这种开门方式。', k => k.fridgeWidth],
  ['下抽全拉', '按抽屉前伸 50 cm 试算，蹲下取物还要身位。炒菜期间先别拉冷冻抽。', () => 50],
]

function fridgeGraphic(k, mode, depth, extension, gap) {
  const x = k.fridgeX, w = k.fridgeWidth, end = depth + extension
  const custom = extension !== modes[mode][2](k)
  const block = (x, y, w, h, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" />`
  const label = (x, y, value, color = '#30473b') => `<text x="${x}" y="${y}" fill="${color}">${value}</text>`
  // Quarter-circle swing from the closed face. Actual hinges may offset the pivot.
  const swing = (pivot, sign) => `<path d="M${pivot} ${depth} h${extension * sign} a${extension} ${extension} 0 0 ${sign === 1 ? 1 : 0} ${-extension * sign} ${extension} Z" fill="#f9debb" stroke="#b4682a" stroke-width=".7" stroke-dasharray="2 2"/>
    <path d="M${pivot} ${depth} V${end}" stroke="#a55a24" stroke-width="3"/>`
  const color = gap > 0 ? '#924621' : '#ad3131'
  const middle = x + w/2
  return `<svg viewBox="-6 -6 ${k.span + 12} ${k.stoveY + k.stoveDepth + 12}" role="img" aria-label="${modes[mode][0]}，灶前余量 ${gap} 厘米" text-anchor="middle" font-size="9">
    ${block(0, 0, k.span, k.stoveY + k.stoveDepth, '#f6f4ed')}
    ${block(0, 0, k.counter, k.counterDepth, '#e1d4bd')}
    ${block(k.prep, 10, k.sinkWidth, 42, '#f9f8f3')}
    ${label(k.prep/2, 34, '切配 ' + k.prep)}
    ${label(k.sinkX, 34, '水槽')}
    ${block(x, 0, w, depth, '#bcd6cc')}
    ${label(middle, 28, '冰箱 ' + w)}
    ${label(middle, 43, '墙到门 ' + depth)}
    ${block(k.stoveX, k.stoveY, k.stove, k.stoveDepth, '#e1d4bd')}
    ${block(k.hobX, k.stoveY + 10, k.hobWidth, 42, '#c0b49e')}
    ${label((k.stoveX+k.hobX)/2, k.stoveY + 34, '装盘')}
    ${label(k.hobX+k.hobWidth/2, k.stoveY + 34, '双眼灶')}
    ${custom ? block(x, depth, w, extension, '#f9debb') :
      mode === 1 ? swing(x, 1) + swing(x + w, -1) : mode === 2 ? swing(x + w, -1) : ''}
    ${mode === 3 && !custom ? block(x, depth, w, extension, '#efcc9e') + label(middle, depth + extension/2 + 3, '抽屉') : ''}
    <path d="M143 ${k.counterDepth}h10m-5 0v${k.aisle}m-5 0h10" stroke="#678579" fill="none"/>
    ${label(123, 127, k.aisle + ' cm')}
    <path d="M${middle-6} ${end}h12m-6 0V${k.stoveY}m-6 0h12" stroke="${color}" fill="none"/>
    ${block(middle-20, (end+k.stoveY)/2-8, 40, 16, '#fff9ee')}
    ${label(middle, (end+k.stoveY)/2+3, gap + ' cm', color)}
    ${label(46, 129, '← 餐厅', '#7b8079')}
    ${label(67, k.stoveY+35, '玄关 ↓', '#7b8079')}
  </svg>`
}

function fridgeTab(root, plan) {
  const base = kitchenSizes(plan)
  root.innerHTML = `<div id="fridgeMap"></div>
    <div><h3>开冰箱时，灶前还剩多少？</h3>
      <div class="cook-modes">${modes.map(([name]) => `<button>${name}</button>`).join('')}</div>
      <label>双开门机身宽度 <output id="fridgeWidthValue"></output>
        <input id="fridgeWidth" type="range" min="70" max="95" value="${base.fridgeWidth}"></label>
      <label>背墙到关门外沿 <output id="installedValue"></output>
        <input id="installed" type="range" min="58" max="95" value="${base.installed}"></label>
      <label>门或抽屉前伸 <output id="reachValue"></output>
        <input id="reach" type="range" step="0.5" min="0" max="90"></label>
      <output class="cook-result" aria-live="polite"></output>
      <p id="fridgeFit"></p>
      <small>原位总宽 ${base.opening} cm。试排固定左 ${base.leftGap}、右 ${base.rightGap} cm，不代表厂家要求。按<a href="https://www.mi.com/mijia-fridge-pro-508l-silvery/specs" target="_blank" rel="noopener">安装尺寸图示例</a>核对总宽、散热和贴墙开门，现场试拉抽屉再定柜。橙色为开合范围，自定义前伸按整宽示意。双门默认等宽，非对称门请改用较宽门的实际前伸。</small>
    </div>`
  const buttons = root.querySelectorAll('.cook-modes button')
  const width = root.querySelector('#fridgeWidth')
  const depth = root.querySelector('#installed'), reach = root.querySelector('#reach')
  let mode = 1
  function draw() {
    const k = fridgeOption(base, Number(width.value))
    root.querySelector('#fridgeWidthValue').textContent = k.fridgeWidth + ' cm'
    root.querySelector('#fridgeFit').textContent = k.fridgeWidth === base.fridgeWidth
      ? `图示占位宽 ${k.fridgeWidth} cm，关门时水槽和灶心横向错开 ${k.hobCenter - k.sinkX} cm。洗菜人站在水槽偏左，炒菜人靠右。先取齐食材，开火时避免在身后开冰箱或放下洗碗机门。`
      : `试排需 ${k.opening} cm，超过现有预留 ${k.opening - base.opening} cm。若保留两侧间距、洗碗机与水槽，需同步改顶柜和移动水槽。碗柜减到 ${k.drawer} cm，切配剩 ${k.prep} cm，原分格须重排。仅作试算。`
    const d = Number(depth.value), r = Number(reach.value)
    const gap = clearance(k, d, r)
    root.querySelector('#installedValue').textContent = d + ' cm'
    root.querySelector('#reachValue').textContent = r + ' cm'
    root.querySelector('#fridgeMap').innerHTML = fridgeGraphic(k, mode, d, r, gap)
    const result = root.querySelector('.cook-result')
    const adjusted = r !== modes[mode][2](k)
    result.textContent = gap <= 0 ? '开合范围触及灶台，需换机或调整布置。' :
      `灶前余 ${gap} cm。${adjusted ? '按自定义前伸试算，须另留取物和炒菜的身位。' : modes[mode][1]}`
  }
  function select(index) {
    mode = index
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === mode))
    reach.value = modes[mode][2](fridgeOption(base, Number(width.value)))
    reach.disabled = mode === 0
    draw()
  }
  buttons.forEach((b, i) => { b.onclick = () => select(i) })
  width.oninput = () => select(mode)
  depth.oninput = reach.oninput = draw
  select(mode)
}

function cabinetTab(root) {
  root.innerHTML = `<div class="cook-wide">
    <h3>日常两人，备六套餐具和三口常用锅</h3>
    <p>按原图 70 cm 冰箱试排，两排都从玻璃门往侧墙读。标注为分配宽度（厘米），需从中扣掉板厚、滑轨和收边。点柜格查看具体用法。</p>
    ${cabinets.map((row, i) => `<section>
      <h4>${i ? '灶台侧 · 135 cm' : '洗切侧 · 183 cm'}</h4>
      <div class="cook-bays" style="grid-template-columns:${row.map(b => b.width+'fr').join(' ')}">
        ${row.map(b => `<button><strong>${b.width}</strong>${b.label}</button>`).join('')}
      </div><p aria-live="polite"></p>
    </section>`).join('')}
    <div class="cook-result">碗盘抽目标净宽 54、深 45 cm。中抽前排放 2 只日用碗，后排备 4 只饭碗和叠放汤碗。下抽按两摞直径 24 cm 的盘子试排，6 只平盘和 4 只小碟可分开叠。核对叠高和抽轨承重。</div>
    <p>锅具抽目标净宽 77、深 45 cm，先用最长带柄锅试拉。炒锅直径暂按 32 cm、砂锅含耳宽 26 cm，锅身并排可放，炒锅柄要错开砂锅。若下抽高度不够或锅柄冲突，砂锅带盖独放在餐边柜中列下层，替换一件闲置家电。雪平锅单放。客用大汤盆可套叠，额外蒸锅不计入容量。冰箱顶柜只收轻餐盒，热水器专柜不储物。</p>
  </div>`
  root.querySelectorAll('section').forEach((section, i) => {
    const buttons = section.querySelectorAll('button')
    buttons.forEach((button, j) => {
      button.onclick = () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button))
        section.querySelector('p').textContent = cabinets[i][j].notes
      }
    })
    buttons[i ? 2 : 0].click()
  })
}

function microwaveTab(root, plan, style) {
  const m = microwaveFit(plan)
  const width = kitchenSizes(plan).prep
  root.innerHTML = `<div>
      <img alt="微波炉放在靠窗台面，下面保留扫地机基站">
      <div class="cook-modes">${styles.map(s => `<button>${s.name}</button>`).join('')}</div>
      <p>咖啡机靠餐桌，微波炉靠窗，中间约 ${m.landing} cm 用来落热盘。下方 95 cm 放食品和闲置小家电，55 cm 留扫地机。电饭煲和水壶轮用，避开搁板与微波炉排汽。</p>
    </div>
    <div><h3>推荐餐边柜靠窗端，台面明放</h3>
      <p>以 <a href="https://www.mi.com/global/support/faq/details/KA-100586/" target="_blank" rel="noopener">小米 20 L 台式机说明</a>试排，宽 ${m.width} × 深 ${m.depth} × 高 ${m.height} cm。餐边柜 150 × 50 cm，台高 ${m.counterHeight} cm。</p>
      <table><thead><tr><th>净空</th><th>示例要求</th><th>图上约有</th></tr></thead>
      <tbody>${[['背后',10,m.rear],['顶部',20,m.above],['窗侧',5,m.windowGap],['咖啡机侧',5,m.landing]].map(([name, need, value]) =>
        `<tr><td>${name}</td><td>≥ ${need} cm</td><td>${value} cm</td></tr>`).join('')}</tbody></table>
      <p><b>厨房放得下，但会挤占备菜区。</b>洗切侧 ${width} cm 扣掉机宽与左右各 5 cm，只剩约 ${Math.round(width-m.width-10)} cm，且上方是热水器柜。灶侧 55 cm 留给装盘。</p>
      <p><b>不沿窗再接一排柜。</b>餐窗窗台高 60 cm，接 92 cm 同高柜会挡下沿约 32 cm。即使做矮柜，也会占用扫地机正前方的回充路线。保持玻璃前方通透。</p>
      <small>示例机仅限台面，不能装进封闭格。按选定说明书核散热、窗扇、窗帘、机脚、门把和可拔插电源。蒸烤一体机需重新核算。</small>
    </div>`
  const buttons = root.querySelectorAll('button')
  buttons.forEach((b, i) => {
    b.onclick = () => {
      buttons.forEach(btn => btn.setAttribute('aria-pressed', b === btn))
      root.querySelector('img').src = import.meta.env.BASE_URL + 'storage/microwave-' + styles[i].id + '.png'
    }
  })
  buttons[Math.max(0, styles.indexOf(style))].click()
}

export function showKitchenReview(plan, style, modal) {
  const tabs = [fridgeTab, cabinetTab, microwaveTab]
  const topics = ['冰箱开门', '锅碗收纳', '微波炉与窗边']
  modal('厨房动线与收纳', `<div class="cook-modes">${topics.map(t => `<button>${t}</button>`).join('')}</div>
    <div id="kitchenReview"></div>`, 'cook-dialog')
  const root = document.getElementById('kitchenReview')
  const buttons = root.closest('dialog').querySelectorAll('.cook-modes button')
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button))
      tabs[i](root, plan, style)
      root.closest('dialog').scrollTop = 0
    }
  })
  buttons[0].click()
}
