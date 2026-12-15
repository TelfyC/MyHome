import { showMasterDoor, showWardrobe } from './wardrobe.js'
import { showStorage } from './storage-views.js'
import { showKitchenReview } from './kitchen-panel.js'
import { showMaterials } from './material-panel.js'
import { sceneFor } from './scene.js'
import { showServices } from './service-panel.js'
import { design, kitchenNote } from './design.js'
import home from './home.json'
import prompts from './prompts.json'
import source from '../plans/dimensions.jpg'
import { validate, styles as presets, promptFor, references, transcription } from './plan.js'
import { icon, planMap } from './ui.js'
import { project } from './projection.js'
import { enclosure, kitchenMap, doorColors, doorPrompt } from './kitchen.js'
import { gallery } from './storage.js'

const $ = (id) => document.getElementById(id)
for (const i of document.querySelectorAll('[data-icon]')) i.outerHTML = icon(i.dataset.icon)
const dialog = $('dialog'),
  guide = $('guide'),
  photo = $('photo')
const ids = ['single', 'split', 'overlay']
let plan, view, db, visible, timer
let styles = [...presets]
let style = styles[0],
  other = styles[1],
  mode = 'single'
const uploads = new Map()
let thumbnail
const key = (s) => view.id + '-' + s.id
const bundled = (id) =>
  plan === home && Object.hasOwn(prompts, id) ? import.meta.env.BASE_URL + 'photos/' + id + '.png' : ''
const imageUrl = (s) => uploads.get(key(s))?.url || bundled(key(s))

function toast(text) {
  clearTimeout(timer)
  $('toast').textContent = text
  $('toast').hidden = false
  timer = setTimeout(() => ($('toast').hidden = true), 4000)
}
function modal(title, content, type = '') {
  $('title').textContent = title
  $('content').innerHTML = content
  dialog.className = type
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}

function download(url, name) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
}
function saveGuide() {
  download(guide.toDataURL(), view.id + '-guide.png')
}
function saveImage(id) {
  const file = uploads.get(id)
  download(file?.url || bundled(id), file?.name || id + '.png')
}
$('save').onclick = () => (imageUrl(style) ? saveImage(key(style)) : saveGuide())
$('expand').onclick = () => {
  modal(view.name + ' · ' + $('tag').textContent, '<img id="full" alt="当前原图">', 'full')
  $('full').src = imageUrl(style) || guide.toDataURL()
  $('full').onclick = () => $('full').classList.toggle('zoom')
}

async function loadPlan(data, index = 0) {
  validate(data)
  db?.close()
  for (const item of uploads.values()) URL.revokeObjectURL(item.url)
  uploads.clear()
  plan = data
  db = null
  $('view').replaceChildren(...plan.views.map((v) => new Option(v.name, v.id)))
  selectView(index)
  try {
    const store = await gallery(data)
    if (plan !== data) return store.close()
    db = store
    await Promise.all(
      data.views.flatMap((v) =>
        styles.map(async (s) => {
          const id = v.id + '-' + s.id
          const file = await store.read(id)
          if (file && db === store) uploads.set(id, { url: URL.createObjectURL(file), name: file.name })
        }),
      ),
    )
    if (db === store) render()
  } catch {
    toast('浏览器本地图库不可用，回填图片仅本次有效')
  }
}

const relatedViews = [
  ['kitchen', 'across'],
  ['entry', 'arrival'],
  ['master', 'master-return', 'closet'],
  ['guest', 'guest-return'],
  ['study', 'study-entry'],
]

function relatedActions() {
  const bar = $('related')
  bar.replaceChildren()
  const group = relatedViews.find(ids => ids.includes(view.id))
  if (plan !== home) return
  function action(text, click) {
    const button = document.createElement('button')
    button.textContent = text
    button.onclick = click
    bar.append(button)
  }
  if (['wash', 'wok', 'kitchen', 'across', 'corridor', 'dining'].includes(view.id))
    action('厨房动线与收纳', () => showKitchenReview(home, style, modal))
  if (['wash', 'wok', 'kitchen', 'across', 'bathroom'].includes(view.id))
    action('全屋热水与流量试算', () => showServices(home, modal, download, 'water'))
  if (['study', 'study-entry'].includes(view.id)) action('查看行李柜', () => openStorage('luggage'))
  if (['kitchen', 'across'].includes(view.id)) action('查看餐边柜与扫地机', () => openStorage('bar'))
  if (!group) return
  for (const id of group) {
    if (id === view.id) continue
    const index = plan.views.findIndex(v => v.id === id)
    action(id === 'kitchen' ? '餐厅 · 纵放餐桌' : plan.views[index].name, () => selectView(index))
  }
  if (['master', 'guest'].includes(group[0]))
    action('查看柜内分区与容量', () => showWardrobe(home, group[0], modal))
  if (group[0] === 'master') action('核对主卧门洞、床与镜子', () => showMasterDoor(home, modal))
}

function selectView(index) {
  view = plan.views[(index + plan.views.length) % plan.views.length]
  $('view').value = view.id
  $('view').style.width = view.name.replaceAll(' ', '').length + 1.55 + 'em'
  const frame = project(plan, view, 2400)
  visible = frame.visible
  guide.width = frame.width
  guide.height = frame.height
  guide.getContext('2d').putImageData(new ImageData(frame.pixels, frame.width, frame.height), 0, 0)
  const thumb = document.createElement('canvas')
  thumb.width = 240
  thumb.height = 160
  thumb.getContext('2d').drawImage(guide, 0, 0, 240, 160)
  thumbnail = thumb.toDataURL()
  relatedActions()
  $('idea').hidden = plan !== home
  $('reason').textContent = plan === home ? design[view.id] : ''
  $('assumption').textContent = plan === home && ['wash', 'wok'].includes(view.id) ? kitchenNote : ''
  $('tour').hidden = plan !== home
  $('services').hidden = plan !== home
  $('kitchenDoors').hidden = plan !== home || !doorPrompt(view)
  $('map').innerHTML = planMap(plan, view)
  render()
}
$('services').onclick = () => showServices(home, modal, download)
function openStorage(area) {
  showStorage(view, style, presets, modal, area, (id, finish) => {
    dialog.close()
    style = finish
    mode = 'single'
    selectView(plan.views.findIndex(v => v.id === id))
    $('stage').scrollIntoView({ block: 'nearest' })
  })
}
$('storage').onclick = () => openStorage()
$('materials').onclick = () => showMaterials(view.id, style, modal, download)
$('tour').onclick = () => {
  const pictures = plan.views.map((v) => {
    const id = v.id + '-' + style.id
    const src = uploads.get(id)?.url || bundled(id)
    return `<button aria-pressed="${v === view}">${src ? `<img alt="" loading="lazy" src="${src}">` : '<span>待出图</span>'}${v.name}</button>`
  })
  modal('全屋总览 · ' + style.name, `<div id="gallery">${pictures.join('')}</div>`, 'album')
  Array.from($('gallery').children).forEach((button, i) => {
    button.onclick = () => {
      dialog.close()
      selectView(i)
    }
  })
}
$('prev').onclick = () => selectView(plan.views.indexOf(view) - 1)
$('next').onclick = () => selectView(plan.views.indexOf(view) + 1)
$('view').onchange = (event) => selectView(event.target.selectedIndex)
$('openMap').onclick = () =>
  modal(
    view.name,
    `<div class="large-map">${planMap(plan, view)}</div><p>镜头高度 ${view.level} m　水平视角 ${view.fov}°　绿色区域表示拍摄方向</p>`,
  )
$('kitchenDoors').onclick = () => {
  const scene = sceneFor(plan, view)
  const { gap } = enclosure(scene, true)
  modal(
    '厨房移门 · ' + view.name,
    `
    <div class="row door-options">
      <div class="modes row"><button id="park">平时收起</button><button id="seal">做饭合拢</button></div>
      <div class="door-key">${['餐厅侧 · 5 扇', '玄关侧 · 4 扇', '固定玻璃'].map((name, i) => `<span style="color:${doorColors[i]}">■ ${name}</span>`).join('')}</div>
    </div>
    <div class="door-pair">
      <div class="door-view"><img id="doorPhoto" alt="当前机位"/><canvas id="mask" aria-label="玻璃门位置示意"></canvas></div>
      <div id="doorMap"></div>
    </div>
    <p id="doorNote" aria-live="polite"></p>
    <small>彩色轮廓按户型坐标投影，底图保持不变。桌沿到门线约 ${Math.round(gap * 100)} cm，未扣除门框和五金。窗侧门框接厨房实墙转角，转角接缝和实际挡烟效果需现场确认。</small>
  `,
    'kitchen-detail',
  )
  $('doorPhoto').src = imageUrl(style) || guide.toDataURL()
  function draw(closed) {
    $('park').setAttribute('aria-pressed', !closed)
    $('seal').setAttribute('aria-pressed', closed)
    $('doorMap').innerHTML = kitchenMap(scene, closed)
    $('doorNote').textContent = closed
      ? '两组门在厨房转角相接。浅绿色区域为围合范围，餐桌和通往客厅的过道都在门外。'
      : '餐厅侧叠收在窗边，玄关侧叠收在转角。平面图虚线表示吊轨，两条轨道都不经过餐桌。'
    const canvas = $('mask')
    const frame = project(plan, view, 1536, closed ? 'closed' : 'open')
    canvas.width = frame.width
    canvas.height = frame.height
    canvas.getContext('2d').putImageData(new ImageData(frame.pixels, frame.width, frame.height), 0, 0)
  }
  $('park').onclick = () => draw(false)
  $('seal').onclick = () => draw(true)
  draw(true)
}
$('slider').oninput = () => $('stage').style.setProperty('--cut', $('slider').value + '%')
$('alpha').oninput = () => {
  photo.style.opacity = 1 - $('alpha').value / 100
  $('percent').value = $('alpha').value + '%'
}
$('other').onchange = () => {
  other = styles.find((s) => s.id === $('other').value)
  render()
}
for (const id of ids)
  $(id).onclick = () => {
    mode = id
    render()
  }

function customStyle(name, brief) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 8 ||
    /[<>&"']/.test(name) ||
    presets.some((s) => s.name === name) ||
    typeof brief !== 'string' ||
    !brief.trim() ||
    brief.length > 400
  )
    throw Error('请填写不同于预设的名称和风格描述。')
  return {
    name,
    brief,
    colors: [],
    id: 'custom-' + encodeURIComponent(name) + '-' + encodeURIComponent(brief),
  }
}

$('custom').onclick = () => {
  const custom = styles[presets.length]
  modal(
    '自定义风格',
    `
    <p>填写颜色、材质和灯具偏好。会保留三种预设，另存一套自定义风格。更改名称或描述会切换到独立的本地图库。</p>
    <input id="customName" type="text" aria-label="风格名称" maxlength="8" placeholder="风格名称，例如林中树屋">
    <textarea id="customBrief" aria-label="风格描述" maxlength="400" placeholder="例如深色木地板、苔绿色织物、暖白漫射光，减少高光金属。"></textarea>
    <p id="error" role="alert"></p>
    <button class="primary" id="useStyle">使用并准备出图</button>`,
  )
  $('customName').value = custom?.name || ''
  $('customBrief').value = custom?.brief || ''
  $('useStyle').onclick = async () => {
    try {
      const next = customStyle($('customName').value.trim(), $('customBrief').value.trim())
      localStorage.setItem('myhome.style', JSON.stringify({ name: next.name, brief: next.brief }))
      styles = [...presets, next]
      style = next
      const index = plan.views.indexOf(view)
      dialog.close()
      await loadPlan(plan, index)
      $('generate').click()
    } catch (e) {
      $('error').textContent = e.message
    }
  }
}
function render() {
  const url = imageUrl(style)
  const options = styles.filter((s) => s !== style && imageUrl(s))
  if (!url || (!options.length && mode === 'split')) mode = 'single'
  if (options.length && !options.includes(other)) other = options[0]
  const split = mode === 'split',
    overlay = mode === 'overlay'
  for (const id of ids) $(id).setAttribute('aria-pressed', mode === id)
  $('overlay').disabled = !url
  $('split').disabled = !url || !options.length
  $('check').hidden = !overlay
  for (const id of ['alternate', 'otherTag', 'slider', 'divider', 'comparison']) $(id).hidden = !split
  $('tag').textContent = url ? style.name : '结构底图'
  photo.hidden = !url
  photo.style.opacity = 1
  photo.style.clipPath = split ? 'inset(0 calc(100% - var(--cut)) 0 0)' : ''
  $('resolution').textContent = guide.width + ' × ' + guide.height
  if (url) {
    photo.alt = view.name + ' · ' + style.name
    const size = () => ($('resolution').textContent = photo.naturalWidth + ' × ' + photo.naturalHeight)
    photo.onload = size
    photo.onerror = () => {
      photo.hidden = true
      $('note').textContent = '效果图加载失败，当前显示结构底图。'
    }
    if (photo.getAttribute('src') !== url) photo.src = url
    else if (photo.complete) size()
  }
  if (split) {
    $('other').replaceChildren(...options.map((s) => new Option(s.name, s.id, false, s === other)))
    $('alternate').src = imageUrl(other)
    $('alternate').alt = other.name
    $('otherTag').textContent = other.name
    $('slider').oninput()
  }
  if (overlay) $('alpha').oninput()
  $('note').textContent = !url
    ? '这个机位尚无该风格的效果图，可在出图工作台下载底图。'
    : split
      ? '拖动分界线，比较同一机位的材质和配色。'
      : overlay
        ? '对照墙角、门窗和家具轮廓，检查位置偏差。'
        : uploads.has(key(style))
          ? '本地导入 · 请核对空间结构。'
          : view.id === 'bathroom' && presets.includes(style)
            ? '洗漱、洗烘和淋浴区地面通铺浅暖灰哑光砖'
            : style.brief
  // Preserve keyboard focus and click targets while loading another shot.
  const list = $('styles')
  styles.forEach((s, i) => {
    const button = list.children[i] ?? list.appendChild(document.createElement('button'))
    button.setAttribute('aria-pressed', s === style)
    const state = imageUrl(s) ? (s.colors.length ? '' : '自定义') : '待出图'
    if (button.dataset.style !== s.id || button.dataset.state !== state) {
      button.dataset.style = s.id
      button.dataset.state = state
      const swatches = s.colors.map((c) => `<b style="background:${c}"></b>`).join('')
      button.innerHTML = `<img alt=""><span>${s.name}<small>${swatches}${state}</small></span>${icon('tick')}`
    }
    const src = imageUrl(s) || thumbnail
    if (button.firstChild.getAttribute('src') !== src) button.firstChild.src = src
    button.onclick = () => {
      if (s === other) other = style
      style = s
      render()
    }
  })
}

async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = '已复制'
  } catch {
    button.textContent = '请手动复制'
    button.closest('div').parentElement.querySelector('textarea')?.select()
  }
}
$('plans').onclick = () => {
  modal(
    plan.name + ' · 户型资料',
    `
    <div class="large-map">${planMap(plan, view)}</div>
    <p>层高 ${plan.height} m · 墙厚 ${plan.thickness} m · ${plan.views.length} 个机位</p>
    ${plan === home ? `<p>客厅主段 3.30 × 4.60 m，餐厅含上方阳台进深 3.45 m。厨房移门对齐餐厅窗边的实墙转角。层高、墙厚及洞口位置为估算。</p><a target="_blank" href="${source}">查看原始手写尺寸图 ↗</a>` : '<button id="reset">返回栖光户型</button>'}
    <hr><h3>换一张尺寸图</h3>
    <p>将尺寸图和转录说明一起交给能读图的模型。核对标注后，把返回的 JSON 粘贴到下方。图片本身不会上传到本站。</p>
    <details><summary>查看转录说明</summary><textarea id="instructions" readonly></textarea></details>
    <div class="actions"><button id="copyPlan">复制转录说明</button><button id="export">导出当前 JSON</button></div>
    <textarea id="json" aria-label="户型 JSON" placeholder="粘贴已核对的户型 JSON"></textarea>
    <p id="error" role="alert"></p><button class="primary" id="apply">使用这个户型</button>`,
  )
  $('instructions').value = transcription
  $('copyPlan').onclick = () => copy(transcription, $('copyPlan'))
  $('export').onclick = () =>
    download(
      'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(plan, null, 2)),
      plan.name + '.json',
    )
  $('apply').onclick = () => {
    try {
      const data = validate(JSON.parse($('json').value))
      localStorage.setItem('myhome.plan', JSON.stringify(data))
      dialog.close()
      loadPlan(data)
    } catch (e) {
      $('error').textContent = e.message
    }
  }
  if ($('reset'))
    $('reset').onclick = () => {
      localStorage.removeItem('myhome.plan')
      dialog.close()
      loadPlan(home)
    }
}
$('generate').onclick = () => {
  const id = key(style)
  const currentPlan = plan
  const custom = style.id.startsWith('custom-')
  const anchor = view.id + '-oak'
  const refs = custom && bundled(anchor) ? [anchor] : plan === home ? references(id, prompts) : []
  modal(
    view.name + ' · ' + style.name,
    `
    <img class="preview" alt="透视底图" src="${guide.toDataURL()}" />
    <h3>1　准备参考图</h3>
    <p>图一固定机位和遮挡。${refs.length ? (custom ? '图二提供同机位构图参考。' : '图二提供同户型的家具和材质参考。') : ''}${refs.length > 1 ? '图三用于核对相邻空间的细节或配色。' : ''}请按顺序把图片和提示词交给支持参考图的生图模型。</p>
    <div class="actions"><button id="guideSave">下载图一 · 结构底图</button>${refs.map((_, i) => `<button id="reference${i}">下载图${i ? '三 · 细节参考' : '二 · 参考图'}</button>`).join('')}</div>
    <h3>2　调整提示词</h3>
    <textarea id="prompt" aria-label="出图提示词"></textarea>
    <div class="actions"><button id="copy" class="primary">复制提示词</button></div>
    <h3>3　回填并核对</h3>
    <p>选择 3:2 横图，建议至少 1536 × 1024。回填会替换此机位的本地版本，保留项目样图。请另存原文件。</p>
    <input type="file" id="file" accept="image/png,image/jpeg,image/webp">
    <p role="alert" id="error"></p>
    ${uploads.has(id) ? '<button id="restore">移除本地版本</button>' : ''}`,
  )
  $('guideSave').onclick = saveGuide
  refs.forEach((ref, i) => ($('reference' + i).onclick = () => download(bundled(ref), ref + '.png')))
  $('prompt').value = bundled(id) ? prompts[id].prompt : promptFor(view, style, plan !== home, visible)
  if (custom && refs.length)
    $('prompt').value +=
      ' 图一固定空间结构，图二为同机位原木样图，请保持图二物体位置，仅按上述要求更换装修风格。'
  if (plan === home) $('prompt').value += doorPrompt(view)
  $('copy').onclick = () => copy($('prompt').value, $('copy'))
  $('file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        Math.abs(img.naturalWidth / img.naturalHeight - 1.5) > 0.005
      )
        throw Error('请使用横向 3:2 的 PNG、JPEG 或 WebP，避免叠图变形。')
      if (currentPlan !== plan) return URL.revokeObjectURL(url)
      await db?.save(id, file)
      if (currentPlan !== plan) return URL.revokeObjectURL(url)
      if (uploads.has(id)) URL.revokeObjectURL(uploads.get(id).url)
      uploads.set(id, { url, name: file.name })
      if (key(style) !== id) return
      mode = 'overlay'
      dialog.close()
      render()
      if (img.naturalWidth < 1536) toast('原图宽度不足 1536 像素，细节可能不清晰。')
    } catch (error) {
      URL.revokeObjectURL(url)
      $('error').textContent = '回填失败。' + error.message
    }
  }
  if ($('restore'))
    $('restore').onclick = async () => {
      await db?.remove(id)
      URL.revokeObjectURL(uploads.get(id).url)
      uploads.delete(id)
      dialog.close()
      render()
    }
}

let initial = home
try {
  const extra = JSON.parse(localStorage.getItem('myhome.style'))
  if (extra) styles.push(customStyle(extra.name, extra.brief))
  const saved = localStorage.getItem('myhome.plan')
  if (saved) initial = validate(JSON.parse(saved))
} catch {
  toast('未能读取本地户型，已打开栖光。')
}
function openLink() {
  if (plan !== home) return
  if (location.hash === '#kitchen-review') return showKitchenReview(home, style, modal)
  if (location.hash === '#materials') return $('materials').click()
  if (location.hash === '#storage' || location.hash.startsWith('#storage-'))
    return openStorage(location.hash.slice('#storage-'.length))
  if (location.hash === '#water') return showServices(home, modal, download, 'water')
  if (location.hash === '#services') return $('services').click()
  const index = plan.views.findIndex((v) => location.hash === '#' + v.id)
  if (index >= 0 || location.hash === '#tour') {
    if (dialog.open) dialog.close()
    if (index >= 0) selectView(index)
    else $('tour').click()
    return
  }
  if (location.hash !== '#kitchen-doors') return
  if ($('kitchenDoors').hidden) selectView(0)
  $('kitchenDoors').click()
}
window.addEventListener('hashchange', openLink)
loadPlan(initial).then(openLink)
