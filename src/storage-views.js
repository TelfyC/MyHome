// Alternate close-ups for the built-in plan. The closed-room photos and their
// projection guides stay paired even when a drawer or the mattress is raised.
export const storageViews = [
  {
    id: 'camp', name: '窗边坐榻', rooms: ['reading', 'dining', 'living'],
    title: '两只大抽屉收轻露营装备',
    size: '坐榻 178 × 52 cm，含垫高 42 cm',
    placement: '左抽放两把折叠椅，右抽放双人帐篷、薄地布和配件。茶具用完收回餐边柜。',
    check: '每抽目标净空 78 × 40 × 22 cm。圆桌离抽面约 4 cm，取物前先移开小桌和软凳。长杆和推车另量。',
  },
  {
    id: 'study', name: '电竞房储物', rooms: ['study', 'study-entry'],
    title: '门边高柜分层收纳，桌下留给两台主机',
    size: '展示柜宽 80 cm，储物柜宽 50、深 50、高 185 cm',
    placement: '高柜上层放整包备用纸品，中层用分类盒收线材、手柄和耳机，下层放备用键盘和工具箱。可调层板配实门，展柜留给收藏品。',
    check: '储物层板按净宽、净深各约 45 cm 试放。靠桌的展柜用移门，靠门高柜用窄对开门，核对门扇、灯控与椅子间距。',
  },
  {
    id: 'hang', name: '主卧衣柜', rooms: ['closet', 'master-return', 'master'],
    title: '一组长挂，三组短挂',
    size: '主柜 174 × 60 × 248 cm',
    placement: '两人分用中间的上下短杆，右列再加一根共用短杆。顶柜放被芯，叠衣和床单分放在右下格和配饰浅柜。穿衣镜在主柜中间移门，柜内图移去门板，正对卧室门的浅柜挂画。',
    check: '按每件占宽 4 cm，长挂约 14 件、短挂约 39 件。精确分格见房间下方的「查看柜内分区与容量」。次卧留给孩子。',
  },
  {
    id: 'luggage', name: '行李柜', rooms: ['study', 'study-entry'],
    title: '电竞桌对面，箱子直接推入',
    size: '矮柜宽 120 × 深 42 × 高 84 cm',
    placement: '靠客厅一侧实墙，距窗墙约 15 cm。两格落地无门槛，行李箱竖放，登机箱可套入大箱。柜内图省去门板，日常关门。',
    check: '每格目标净宽 56、深 36、高 80 cm，按含轮外廓试放。桌沿到柜面约 153 cm，取箱先把椅子移到门侧。核对铰链和窗帘收拢空间。',
  },
  {
    id: 'bar', name: '餐边柜', rooms: ['kitchen', 'across', 'wash', 'wok', 'corridor'],
    title: '靠窗上放微波炉，下留扫地机',
    size: '柜体 150 × 50 cm，靠窗分出 55 cm',
    placement: '咖啡机和微波炉分居两端。中间留出放热盘的位置。柜下左侧两格共 95 cm，分放密封干货和闲置家电。右侧基站直接落地，侧边单留回充插座。',
    check: '开口目标净宽 51、深 50、高 86 cm，正前方约 199 cm 留空。按手动换水基站预留，订柜前核对进出、开盖、抽水箱和插头余量。左两格为展示内部省去门板。',
  },
  {
    id: 'shoe', name: '玄关鞋柜', rooms: ['entry', 'arrival'],
    title: '可调鞋架留出换鞋凳',
    size: '总宽 155 cm，鞋柜约 80 cm，凳区约 75 cm',
    placement: '中下层放日常鞋，长靴区可拆层板。凳下放拖鞋，通风设备格单独留给光猫、路由器和交换机。',
    check: '五层每层三双、凳下两双时约 17 双。柜外深 35 cm，先量最长鞋底和门板内净深。长靴占两层时减量。',
  },
]

export function showStorage(view, style, presets, modal, initial, openRoom) {
  let area = storageViews.find(v => v.id === initial) ??
    storageViews.find(v => v.rooms.includes(view.id)) ?? storageViews[0]
  let finish = presets.includes(style) ? style : presets[0]
  modal('全屋收纳', `
    <div class="storage-tabs">${storageViews.map(v =>
      `<button data-storage="${v.id}">${v.name}</button>`).join('')}</div>
    <div class="storage-layout">
      <a id="storageLink" target="_blank" rel="noopener" title="打开原图"><img id="storagePhoto"></a>
      <div>
        <div class="modes row">${presets.map(s =>
          `<button data-finish="${s.id}">${s.name}</button>`).join('')}</div>
        <button id="barVariant" hidden></button>
        <div id="storageNote" aria-live="polite"></div>
        <button class="primary" id="storageRoom">查看所在房间</button>
      </div>
    </div>`, 'storage-dialog')
  let showMicrowave = true
  const variant = document.getElementById('barVariant')
  variant.onclick = () => { showMicrowave = !showMicrowave; update() }
  const areas = document.querySelectorAll('[data-storage]')
  const finishes = document.querySelectorAll('[data-finish]')
  const img = document.getElementById('storagePhoto')
  document.getElementById('storageRoom').onclick = () => openRoom(area.rooms[0], finish)
  function update() {
    for (const b of areas) b.setAttribute('aria-pressed', b.dataset.storage === area.id)
    for (const b of finishes) b.setAttribute('aria-pressed', b.dataset.finish === finish.id)
    const folder = area.id === 'study' ? 'photos' : 'storage'
    variant.hidden = area.id !== 'bar'
    variant.textContent = showMicrowave ? '对照原咖啡吧' : '查看微波炉方案'
    const photo = area.id === 'bar' && showMicrowave ? 'microwave' : area.id
    img.src = import.meta.env.BASE_URL + folder + '/' + photo + '-' + finish.id + '.png'
    img.alt = finish.name + ' · ' + area.name + (area.id === 'bar' ? (showMicrowave ? ' · 微波炉方案' : ' · 原咖啡吧') : '')
    document.getElementById('storageLink').href = img.src
    document.getElementById('storageNote').innerHTML = `
      <h3>${area.title}</h3><strong>${area.size}</strong>
      <p>${area.placement}</p><small>${area.check}</small>`
  }
  areas.forEach((b, i) => b.onclick = () => { area = storageViews[i]; update() })
  finishes.forEach((b, i) => b.onclick = () => { finish = presets[i]; update() })
  update()
}
