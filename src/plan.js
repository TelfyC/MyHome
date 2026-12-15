import { sceneFor } from './scene.js'
import { blocks } from './projection.js'

export function inside([x, z], outline) {
  let result = false
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = outline[i],
      [c, d] = outline[(i + 1) % outline.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) result = !result
  }
  return result
}

export function validate(plan) {
  function check(condition, message) {
    if (!condition) throw new Error(message)
  }
  const numbers = (a, length) =>
    Array.isArray(a) && a.length === length && a.every((n) => Number.isFinite(n) && Math.abs(n) <= 1000)
  const text = (s) => typeof s === 'string' && s.length > 0 && s.length <= 40 && !/[<>&"']/.test(s)
  const ids = new Set()
  function unique(id) {
    check(
      typeof id === 'string' && /^[a-z][a-z0-9-]{0,48}$/.test(id) && !ids.has(id),
      '标识需为不重复的小写英文、数字或短横线',
    )
    ids.add(id)
  }
  check(
    text(plan?.name) &&
      numbers([plan.height, plan.thickness], 2) &&
      plan.height > 1 &&
      plan.height < 10 &&
      plan.thickness > 0 &&
      plan.thickness < 1,
    '请核对户型名称、层高及墙厚',
  )
  for (const k of ['outline', 'walls', 'windows', 'doors', 'stacks', 'furniture', 'labels', 'views'])
    check(Array.isArray(plan[k]) && plan[k].length <= 300, '请核对 ' + k + ' 数组')
  check(
    plan.outline.length >= 4 && plan.outline.every((p) => numbers(p, 2)) && plan.walls.length > 0,
    '请核对外轮廓和墙线',
  )
  for (const [k, n] of Object.entries({ walls: 4, windows: 6, doors: 5, stacks: 4 })) {
    for (const s of plan[k]) {
      check(numbers(s, n) || (k === 'walls' && numbers(s, 5)), k + ' 参数数量或数值错误')
      const [x, z, u, v, low, high] = s
      check((x === u) !== (z === v), k + ' 必须是非零水平或垂直线段')
      if (low !== undefined)
        check(
          low >= 0 &&
            low <= (high ?? plan.height) &&
            (high ?? low) <= plan.height &&
            (high ?? low) > 0 &&
            low !== high,
          k + ' 高度超出范围',
        )
    }
  }
  // A door/window must replace its wall span. Drawing both would hide the aperture.
  const overlaps = (a, b, c, d) =>
    Math.min(Math.max(a, b), Math.max(c, d)) - Math.max(Math.min(a, b), Math.min(c, d)) > 0.001
  const openings = [...plan.windows, ...plan.doors]
  for (const [i, [x, z, u, v]] of openings.entries()) {
    for (const [a, b, c, d] of [...plan.walls, ...openings.slice(0, i)]) {
      const conflict =
        x === u ? a === c && x === a && overlaps(z, v, b, d) : b === d && z === b && overlaps(x, u, a, c)
      check(!conflict, '门窗与墙或其他洞口重叠，请在洞口处分段')
    }
  }
  function checkFurniture([id, ...params]) {
    check(
      numbers(params, 5) && params.slice(2).every((n) => n > 0) && params[4] <= plan.height,
      '请核对家具尺寸 ' + id,
    )
  }
  const furnitureIds = new Set()
  for (const item of plan.furniture) {
    unique(item[0])
    checkFurniture(item)
    furnitureIds.add(item[0])
  }
  if (plan.fixtures !== undefined) {
    check(Array.isArray(plan.fixtures) && plan.fixtures.length <= 300, '请核对 fixtures 数组')
    for (const fixture of plan.fixtures) {
      check(Array.isArray(fixture), '请核对设备格式')
      const [id, ...params] = fixture
      unique(id)
      const [, , w, d, low, high] = params
      check(
        numbers(params, 6) && w > 0 && d > 0 && low >= 0 && high > low && high <= plan.height,
        '请核对设备尺寸或高度 ' + id,
      )
    }
  }
  for (const [name, ...point] of plan.labels) check(text(name) && numbers(point, 2), '请核对房间名称和位置')
  const defaultParts = blocks(plan)
  check(plan.views.length, '至少需要一个机位')
  for (const v of plan.views) {
    unique(v.id)
    check(
      text(v.name) &&
        (v.closed === undefined || typeof v.closed === 'boolean') &&
        numbers(v.eye, 2) &&
        numbers(v.target, 2) &&
        numbers([v.fov, v.level], 2) &&
        v.level > 0 &&
        v.level < plan.height &&
        v.fov >= 30 &&
        v.fov <= 105,
      '请核对机位参数 ' + v.id,
    )
    if (v.placements !== undefined) {
      check(Array.isArray(v.placements) && v.placements.length <= plan.furniture.length, '机位家具格式错误')
      const available = new Set(furnitureIds)
      for (const item of v.placements) {
        check(Array.isArray(item) && available.delete(item[0]), '机位家具标识不存在或重复')
        checkFurniture(item)
      }
    }
    if (v.openDoor !== undefined) {
      const door = plan.doors[v.openDoor]
      check(Number.isInteger(v.openDoor) && door && door[0] === door[2] && door[3] > door[1], '请核对开启的门')
    }
    const [x, z] = v.eye
    check(
      inside(v.eye, plan.outline) && Math.hypot(x - v.target[0], z - v.target[1]) > 0.05,
      '机位越界或朝向无效 ' + v.id,
    )
    const parts = v.placements || v.openDoor !== undefined ? blocks(sceneFor(plan, v)) : defaultParts
    const hit = parts.find(
      (b) =>
        x >= b.left && x <= b.right && z >= b.near && z <= b.far && v.level >= b.low && v.level <= b.high,
    )
    check(!hit, v.name + ' 与 ' + hit?.id + ' 相交')
  }
  return plan
}

export const styles = [
  {
    id: 'oak',
    name: '日光原木',
    colors: ['#f5eedc', '#be8653', '#75432a', '#385338'],
    brief: '自然白日光，墙面、顶面和吊顶统一用象牙白，奶白柜门搭配蜜色橡木与栗棕木',
  },
  {
    id: 'walnut',
    name: '日式中古',
    colors: ['#674732', '#646036', '#bb7842'],
    brief: '胡桃木、深橄榄绿灯芯绒、焦糖皮革与黄铜灯具',
  },
  {
    id: 'french',
    name: '轻法复古',
    colors: ['#eee3d2', '#7a3333', '#9ba5a3'],
    brief: '石膏细线、蜂蜜色人字拼地板、酒红织物、黄铜与灰蓝柜门',
  },
]

const details = {
  kitchen: '餐边柜靠窗端台面放微波炉，下面保留扫地机，咖啡机居另一端。',
  across: '餐边柜靠窗端台面放微波炉，桌面长边与窗平行，窗边长凳，近景两椅并排，厨房侧留通道。',
  arrival: '门扇打开靠右，左侧鞋柜凹位，右侧玻璃移门和餐区，过道直达主卧门。',
  'master-return': '从床上斜望入口，前景仅露少量被面，左侧是衣柜木饰背板，右侧为床尾通道与实墙，入口侧墙只露门框，窗户不入画。',
  'guest-return': '床上视角，左侧书桌，门在衣柜左边，柜门面向床脚。',
  corridor: '走廊望厨房，餐桌在左，入户门在右，厨房转角两面玻璃合拢。',
  dining: '近处是餐桌，向客厅看，左边沙发、右边电视，远端保留收窄的多功能区和两面低窗。',
  wash: '依次为抽屉、洗碗机、窗下单槽、冰箱。窗左为同色热水器专柜，双门闭合，设备隐藏，左侧保留连续切配台，灶和烟机在背后。',
  wok: '右边为中式双眼灶、炒锅、近吸烟机、不锈钢背板和出菜台，左边只露冰箱和水槽边，尽端窗下留空。',
  entry: '保留入户门、鞋柜和嵌入式换鞋位，左侧只露出厨房固定玻璃。',
  closet: '穿衣镜嵌在画面左侧通顶主柜中间移门，朝向衣帽区内墙。正对卧室门的浅柜用哑光背板和植物画，右侧无镜。',
  reading: '客厅尽头收窄至1.95米宽的多功能区。端窗与左侧窄窗窗台均高45厘米。端窗下带抽屉的坐榻连软垫高42厘米，搭配亚麻靠垫、针织毯、单柱升降小圆桌、陶茶具与可移动软凳。右墙设浅书架、充电面板和暖光壁灯，不放高背椅。',
  guest: '有脚床在图纸左侧，床底留空，长桌靠右，保留端窗。不要新增侧窗。',
  master: '普通有脚床旋转九十度，床头靠画面右侧无窗实墙。唯一的窗户在画面左侧床边，床头上方挂画。床底留空。',
  study: '左墙一张260厘米双人长桌，两台显示器、两套键鼠、两把椅子，桌下两端各一台主机。80厘米展柜旁为50厘米宽封闭储物高柜，端窗在背后。',
  'study-entry': '门口向内看，正前方端窗，右墙一张260厘米长桌，两台显示器、两套键鼠、两把椅子，桌下两端各放一台主机。左墙近窗是一组关门的矮行李柜，中间留通道。',
  bathroom: '淋浴玻璃门外侧顶面有长方形风暖浴霸。台盆旁为下洗上烘的叠放塔，台面在机侧截止，右侧通行，远端是淋浴区和高窗。洗漱、洗烘和淋浴区地面通铺同款浅暖灰哑光砖，禁用木地板。',
}
export function promptFor(view, style, custom, visible) {
  const objects = [...visible]
    .filter(([, n]) => n > 500)
    .map(([id]) => id)
    .join('、')
  return `以附图的灰模透视为构图基准，生成一张「${view.name}」住宅空间实景照片。横向 3:2，尽可能高分辨率，窗外不过曝，近景与远景都清晰。镜头高度 ${view.level} 米，水平视角 ${view.fov}°。保留画幅、透视、墙角、门窗位置、家具占位、通道及前后遮挡，不补画不可见房间，不增加门窗，不加文字和人物。
底图可见对象编号为 ${objects}。${custom ? '' : (details[view.id] ?? '')}
${style.name}，${style.brief}。只替换材质、灯具与软装。`
}

export const transcription = `请将所附户型尺寸图转录为一个 JSON 对象。以米为单位，x 向图右、z 向图下，墙线取中心线。先核对手写尺寸和不规则凹口，不能用照片像素直接量取长度。如有冲突先向我列出待确认项，确认后再输出纯 JSON。仅支持正交墙，层高、墙厚与未标尺寸如需估算请逐项注明并等我确认。除 fixtures 外的数组均必需，无内容用 []。格式如下
name 为户型名，height 层高，thickness 墙厚，outline 为顺序排列的外轮廓点 [x,z] 数组。
walls 每项 [x1,z1,x2,z2]，在门窗处断开，windows 每项 [x1,z1,x2,z2,窗台高,窗顶高]，doors 每项 [x1,z1,x2,z2,门高]，stacks 为收拢的透明移门段 [x1,z1,x2,z2]。
furniture 每项 [唯一英文标识,中心x,中心z,宽,深,高]，fixtures 可选，每项 [唯一英文标识,中心x,中心z,宽,深,底高,顶高]，用于吊柜等悬空物件。labels 每项 [房间名,x,z]。
views 每项 {"id":"living","name":"客厅望向餐厅","eye":[x,z],"target":[x,z],"level":1.4,"fov":80}，可选字段 closed 为布尔值，true 表示两组厨房移门合拢。可选 placements 数组按 furniture 格式仅在此机位替换同名家具。可选 openDoor 为 doors 中从 0 开始的下标，仅用于从上到下的竖向门，门扇从上端向左打开 90°。使用室内可站立或坐卧的机位，优先跨房间视线。标识以英文小写开头，只含小写英文、数字、短横线。`

export function references(key, prompts) {
  return prompts[key]?.refs ?? []
}
