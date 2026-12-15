// Plan coordinates use metres. The appliance planner and cabinet drawings use centimetres.
const cm = value => Math.round(value * 1000) / 10
const find = (rows, id) => rows.find(([key]) => key === id)

export const cabinets = [
  [
    { width: 63, label: '碗盘三抽', notes: '上抽分格放筷勺、小工具和带护套的刀具，加童锁。中抽靠前放两人日用碗，后排放客用碗。下抽分两摞放平盘、浅碟。洗碗机卸下即可归位。' },
    { width: 45, label: '洗碗机', notes: '预留整机位，按实机复核门板和开门长度。碗碟抽屉在旁边，先等门板放稳再取放。' },
    { width: 75, label: '水槽柜', notes: '先扣水槽、下水和净水设备，余位放垃圾桶、上锁清洁盒。湿砧板在台面立架晾干，柜内不放餐具。' },
  ],
  [
    { width: 30, label: '锅盖', notes: '装盘台下用软隔片竖放炒锅盖和雪平锅盖，按含提钮厚度试装。砂锅盖随锅放，避免陶盖与金属盖碰撞。上抽放锅铲、汤勺和隔热垫。' },
    { width: 18, label: '调味', notes: '灶边双层拉篮，下层放日用小瓶油、酱油、醋，上层放盐糖和香料。备货移到餐边食品格。先量最高瓶和篮筐内宽。' },
    { width: 87, label: '锅具深抽', notes: '先留出灶底、管线、通风和检修空间。下层左放炒锅，柄沿柜宽，右放带盖砂锅，分区不叠压。上层留给雪平锅、滤篮和套盆。先量砂锅含盖高度、双耳宽度和炒锅柄长。' },
  ],
]

export function kitchenSizes(plan) {
  const [, fx, fz, fw, fd] = find(plan.furniture, 'refrigerator')
  const [, nx, nz, nw, nd] = find(plan.furniture, 'north-counter')
  const [, sx, sz, sw, sd] = find(plan.furniture, 'south-cook-counter')
  const [, sinkX, , sinkW] = find(plan.fixtures, 'sink')
  const [, hobX, , hobW] = find(plan.fixtures, 'hob')
  const wall = plan.thickness / 2
  const right = Math.max(...plan.outline.map(([x]) => x)) - wall
  const left = nx - nw/2
  const stoveEdge = sz - sd/2
  return {
    sinkX: cm(sinkX - left), sinkWidth: cm(sinkW), hobCenter: cm(hobX - left),
    span: cm(right - left), opening: cm(right - nx - nw/2),
    leftGap: cm(fx - fw/2 - nx - nw/2), rightGap: cm(right - fx - fw/2),
    fridgeX: cm(fx - fw/2 - left), fridgeWidth: cm(fw), installed: cm(fz + fd/2 - wall),
    counter: cm(nw), prep: cm(sinkX - sinkW/2 - left), counterDepth: cm(nz + nd/2 - wall),
    stove: cm(sw), stoveX: cm(sx - sw/2 - left), stoveY: cm(stoveEdge - wall), stoveDepth: cm(sd),
    hobX: cm(hobX - hobW/2 - left), hobWidth: cm(hobW),
    aisle: cm(stoveEdge - nz - nd/2),
  }
}

// Width what-if only. Keep the plan’s side gaps and the dishwasher/sink modules.
// The 63 cm drawer bank absorbs any extra width. This does not alter the saved plan.
export function fridgeOption(k, width) {
  const extra = width - k.fridgeWidth
  return {
    ...k, fridgeWidth: width, fridgeX: k.fridgeX - extra, opening: k.opening + extra,
    counter: k.counter - extra, prep: k.prep - extra, sinkX: k.sinkX - extra,
    drawer: k.counter - extra - cabinets[0][1].width - cabinets[0][2].width,
  }
}

export function clearance(sizes, installed, extension) {
  // The gap is at the door tip, before allowing for people and handles.
  return sizes.stoveY - installed - extension
}

export function microwaveFit(plan) {
  const [, mx, mz, depth, width, bottom, top] = find(plan.fixtures, 'microwave')
  const [, bx, bz, bd, bw] = find(plan.furniture, 'coffee-sideboard')
  const [, , ez, , ew] = find(plan.fixtures, 'espresso')
  const shelf = find(plan.fixtures, 'coffee-shelf')
  const rearWall = plan.windows[2][0] + plan.thickness/2
  return {
    width: cm(width), depth: cm(depth), height: cm(top - bottom), counterHeight: cm(bottom),
    windowGap: cm(mz - width/2 - (plan.windows[2][1] + plan.thickness/2)),
    rear: cm(mx - depth/2 - rearWall), front: cm(bx + bd/2 - mx - depth/2),
    above: cm(shelf[5] - top), landing: cm(ez - ew/2 - mz - width/2),
    withinTop: Math.abs(mz - bz) + width/2 <= bw/2 && Math.abs(mx - bx) + depth/2 <= bd/2,
  }
}
