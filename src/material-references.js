export const sources = {
  floor: ['GB/T 18103-2022 实木复合地板', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=0A088216304F91DABA8B96F00BB718B7'],
  floorBuy: ['上海市监 · 实木复合地板选购', 'https://scjgj.sh.gov.cn/1072/20210122/2c9bf2f675e566b40175e57e6fef2917.html'],
  timber: ['上海市监 · 木家具选购', 'https://scjgj.sh.gov.cn/1072/20210525/2c9bf2f6799dd58b0179a12448ab1552.html'],
  species: ['美国阔叶木外销委员会 · 树种手册（英文）', 'https://www.americanhardwood.org/sites/default/files/publications/download/2024-05/AHEC_Species_Guide_2024_2ndEdition_English.pdf#page=27'],
  contract: ['市场监管总局合同库 · 浙江全屋定制范本', 'https://htsfwb.samr.gov.cn/View?id=eb70112b-103d-47ec-97b0-01abbabeb18b'],
  contract2: ['增城市监 · 定制消费提示', 'https://www.zc.gov.cn/gzzcscjg/gkmlpt/content/10/10706/post_10706863.html'],
  board: ['GB 18580-2025 甲醛限量', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=BB55AC7172734FF926715718629F77A0'],
  grade: ['GB/T 39600-2021 释放量分级', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=F5BCAEB886FB1417F12395B61AFDB178'],
  gradeInfo: ['国家林草局 · 制品范围与分级', 'https://www.forestry.gov.cn/c/www/gglcgy/633233.jhtml'],
  limit: ['国家林草局 · 限量解读', 'https://www.forestry.gov.cn/c/www/gglcgy/665900.jhtml'],
  furniture: ['GB 18584-2024 家具有害物质', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=EDD0806C77509639A8CF71A08588AFE8'],
  kids: ['GB 28007-2024 儿童家具', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=1F3910E089378480AED28E14CA392840'],
  air: ['GB/T 18883-2022 室内空气', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=6188E23AE55E8F557043401FC2EDC436'],
  paint: ['GB 30981.1-2025 建筑涂料', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=966B75BEF330F86EF85133BC00175C25'],
  paintBuy: ['新疆市监 · 墙面涂料选购', 'https://scjgj.xinjiang.gov.cn/xjaic/tzgg/202512/fa1482524618467394f03689ffcb0313.shtml'],
  quartz: ['JG/T 463-2014 人造石英石板', 'https://std.samr.gov.cn/hb/search/stdHBDetailedCNF?id=8B1827F18430BB19E05397BE0A0AB44A'],
  tile: ['GB/T 4100-2015 陶瓷砖', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=757E5DDDBCFAEA2C643AF265B60C0F53'],
  tileGuide: ['新疆市监 · 瓷砖标识与吸水率', 'https://scjgj.xinjiang.gov.cn/xjaic/tzgg/202406/f54d96c6c8124867a2c6ce824e970dbe.shtml'],
  tileBuy: ['上海市监 · 陶瓷砖消费提示', 'https://scjgj.sh.gov.cn/1072/20230803/2c984a7289b5d5330189babde8fd249a.html'],
  slip: ['GB/T 35153-2017 防滑陶瓷砖', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=88115B47C8A1A85ECB20EB7EE1110AD5'],
  water: ['北京住建委 · 住宅防水参考', 'https://zjw.beijing.gov.cn/bjjs/xxgk/zcwj2024/qtzcwj/xxyx13/436473157/index.shtml'],
  shower: ['市场监管总局 · 淋浴房消费提示', 'https://www.samr.gov.cn/xw/mtjj/art/2023/art_1c731e1fafd043f4881cd57a4ad67a2e.html'],
  ccc: ['上海市监 · 核验安全玻璃', 'https://scjgj.sh.gov.cn/923/20261202/2c984a72a21a8de301a235a9067640bc.html'],
  glass: ['GB/T 15763.2-2025 钢化玻璃', 'https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=81BDCD812A9AB95F77554C262F3A9B8F'],
  sofa: ['济南市监 · 沙发选购', 'https://amr.jinan.gov.cn/cms_files/complat3/48725/attach/20261/cc917737ce21431391392fbe68743cb9.pdf#page=5'],
  panelTypes: ['国家林业局 · 板材分类（附件一）', 'https://www.forestry.gov.cn/uploadfile/gfxwj/201342/6fdd1559-d056-4b77-a21b-f34003a4f146.pdf#page=4'],
  gas: ['燃气工程项目规范', 'https://www.jingtai.gov.cn/zfxxgk/bmhxzxxgk/xzfzcbmzsjgml/xzjj/fdzdgknr/lzyj/zcfg/art/2025/art_3d1bfff86a94436483c1dcd3d14cba3d.html'],
  heater: ['海尔 · 允许入柜的机型示例', 'https://www.haier.com/water_heaters/rqrsq/20230111_205018.shtml'],
}

// Prices, species and finishes in the guide are design choices, not requirements of these standards.
const boardNotes = [
  ['刨花板（颗粒板）', '木质刨花等压制成板。干区衣柜、鞋柜可先报双面浸渍胶膜纸饰面刨花板。问清背板是否同规格，铰链孔和现场切口怎么处理。'],
  ['胶合板（多层板）', '常见做法是多层木单板交错胶合。水槽柜和浴室柜可选有耐湿用途说明的产品。问胶合性能、内芯空洞和封孔方式，保留防漏检修空间。'],
  ['中密度纤维板（MDF）', '木纤维等压制成板。轻法风的浅框、铣型涂装门可用，重点查正背涂层、边角与孔位。临水处单核耐湿适用性。'],
  ['定向刨花板（OSB）', '较长刨片按方向铺装。若商家建议替换普通柜板，先说明用在哪、解决什么问题，附产品等级和同尺寸报价。不要按“欧松”两个字加价。'],
  ['天然木皮与木纹纸', '木皮是薄木，覆在基材表面。木纹纸靠印刷呈现纹理。要看剖面，分开记基材、贴面、封边。写“生态板”“免漆板”仍需补芯材名称。'],
  ['PET、涂装与封边', 'PET 膜和烤漆描述表面做法。让商家交同款门板样，写明基材、背面平衡层、封边材料与工艺。看侧光下的胶线，摸转角，现场改尺寸也要补封。'],
]

export const checks = [
  {
    title: '签约前 · 用同一张图算总价',
    text: '逐个空间列尺寸和数量。让商家说明按投影、展开还是套餐计价，把见光板、背板升级、抽屉、灯带、五金、收口、切割、搬运和安装分别填上。约定增项先书面确认，写清返工、质保和尾款条件。',
    refs: ['contract', 'contract2'],
  },
  {
    title: '查报告 · 先看送检的是什么',
    text: 'GB 18580-2025 自 2026 年 6 月 1 日实施。按该标准的产品分类，人造板甲醛释放量限值为 E1（≤ 0.124 mg/m³），人造板制品如饰面人造板、适用的木质地板为 E0（≤ 0.050 mg/m³）。按 GB/T 39600-2021 约定 ENF 时为 ≤ 0.025 mg/m³。核对报告的样品名称、生产单位、型号、方法和结果，问清 ENF 承诺覆盖哪些部件。',
    refs: ['board', 'grade', 'gradeInfo', 'limit'],
  },
  {
    title: '定样 · 家具和涂料各要一份资料',
    text: '索取适用成品家具的有害物质报告，儿童家具再看适用年龄和安全资料。墙面漆看建筑涂料对应类别。把地板截面、门板、五金、漆样与砖样编号拍照，双方签字留样。约定换材须先确认。',
    refs: ['furniture', 'kids', 'paint'],
  },
  {
    title: '进场到交付 · 留下能复核的记录',
    text: '拆包前核批次、色号和封样。封板前记录管线、支撑、防水和试验，按所在地要求验收后再覆盖。完工带着报价表核数量、试开合排水，列整改和复验日期。入住前如需评价室内空气，另按室内空气标准委托检测，板材等级无法推算整屋浓度。',
    refs: ['water', 'air'],
  },
]

export const comparisons = {
  木材: {
    intro: '先确定树种，再选实木、木皮或仿木纹。拍下木样背面的编号，跟商家确认哪一面会用到它。',
    notes: [
      ['白橡木', '日光原木风首选，浅色地板保留纹理，电视柜用同树种擦深。让商家在同一块样板上做两档颜色，区分橡木与橡胶木。'],
      ['黑胡桃木', '中古风建议用在餐桌、电视柜门等视觉重点。美洲黑胡桃木可核对 Juglans nigra。接受浅色边材的范围、拼板宽度和木皮对纹都先留样。'],
      ['白蜡木', '用于有脚床和桌腿，木纹明显。做深色时要看着色后的样块，合同仍写白蜡木，另列涂装颜色。'],
      ['地板怎么选', '实木地板确认整板树种与铺法。实木复合看木质表层、芯材和层数。强化地板看装饰层、耐磨性能和基材。要真木触感先比前两类，预算紧再比同花色强化地板含安装价。'],
    ],
    refs: ['timber', 'species', 'floor', 'floorBuy'],
  },
  板材: {
    intro: '把一块门板拆成三项问清楚，里面用什么芯材，表面贴什么，四边怎么封。',
    notes: boardNotes,
    refs: ['panelTypes', 'contract', 'board'],
  },
  瓷砖: {
    intro: '按铺设部位选。先问墙用还是地用，再查吸水率、表面工艺和防滑测试。',
    notes: [
      ['瓷质砖与陶质砖', '瓷质砖的吸水率不超过 0.5%。商家说的“双零”仍有吸水率。厨卫地面选明确标注地用的瓷质砖，另看防滑性。陶质釉面内墙砖可用于适配的墙面，铺贴按产品要求选材料。'],
      ['有釉、无釉与“柔光”', '釉面和无釉描述表层，亮光、柔光和哑光描述光泽。选厨房砖带回样片试油污，淋浴砖另核湿态防滑报告。'],
      ['大砖与小砖', '大砖接缝少，先算搬运、切割和边料。淋浴区用小规格或按地漏分割同款砖，先画坡向。墙地对缝要提前核对实际尺寸和缝宽。'],
      ['瓷砖之外的钱', '报价分列找平、防水、粘结材料、异形切割、阳角处理、美缝和上楼费。确认整箱退补规则、破损责任和同批备用砖。'],
    ],
    refs: ['tile', 'tileGuide', 'tileBuy', 'slip', 'water'],
  },
}
