// Run with Node 24+ from any directory. Always start from the unbound v3 asset.
import { constants, copyFileSync, readFileSync, renameSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { key } from '../src/catalog/search.ts'

const asset = (name) => fileURLToPath(new URL('../assets/' + name, import.meta.url))
const stories = JSON.parse(
  readFileSync(new URL('../../docs/film-stories-curated-v2.json', import.meta.url), 'utf8'),
).stories
// Slug, brand, name, speed, process, reading note.
const additions =
  `portra-160|kodak|Kodak Portra 160|160|c41|日光下拍浅色衣料，细颗粒给布纹留出余地，柔和的反差也适合近距离看肤色。
portra-800|kodak|Kodak Portra 800|800|c41|婚宴上从窗边走到厅内，这卷高速人像片能让快门多留一点余量。
ektar-100|kodak|Kodak Ektar 100|100|c41|低感光度和鲜明的色彩适合晴天的街景，放大后还可以细看招牌上的小字。
ultramax-400|kodak|Kodak UltraMax 400|400|c41|一卷从日光拍进树荫，四百度给定焦袖珍机提供了更宽的快门选择。
colorplus-200|kodak|Kodak ColorPlus 200|200|c41|日光型家用彩卷，晴天拍合影可以收小光圈，让前后两排人都清楚。
proimage-100|kodak|Kodak Pro Image 100|100|c41|为人像与社交摄影设计的低速彩卷，户外婚礼里常能同时遇到白裙与深色西装。
tmax-100|kodak|Kodak T-MAX 100|100|bw|片状卤化银晶体带来细密的颗粒，适合把建筑立面的线条放大来看。
tmax-400|kodak|Kodak T-MAX 400|400|bw|在手持快门与放大倍率之间留出选择，片边的 TMY-2 可以辨认新版。
double-x-5222|kodak|Kodak EASTMAN Double-X 5222|日光 EI 250 · 灯光 EI 200|bw|三十五毫米黑白电影负片，《灯塔》用滤镜改变了它对红光的响应。
ektachrome-e100|kodak|Kodak Ektachrome E100|100|e6|复出的日光型反转片，直接观看透明正像时，灰色与白色也值得细看。
vision3-50d-5203|kodak|Kodak VISION3 50D 5203|日光 EI 50|ecn2|日光平衡的低速电影负片，明亮外景里可以细看天空和墙面的微小色差。
vision3-500t-5219|kodak|Kodak VISION3 500T 5219|灯光 EI 500|ecn2|以 3200 K 钨丝灯为基准，夜外景里常用来保留街灯之间的暗部层次。
fp4-plus|ilford|ILFORD FP4 Plus|125|bw|一百二十五度的中速全色片，适合把静物从亮面到背光面的灰阶慢慢印出来。
delta-100|ilford|ILFORD Delta 100 Professional|100|bw|低速细颗粒黑白片，侧光下的纤维和雕刻纹路都经得起放大。
delta-400|ilford|ILFORD Delta 400 Professional|400|bw|把细颗粒带到四百度，阴天下手持拍人像仍能给快门留出余量。
delta-3200|ilford|ILFORD Delta 3200 Professional|EI 3200|bw|常按三千二百曝光并配合增感显影，原厂测得的感光度为 ISO 1000。
sfx-200|ilford|ILFORD SFX 200|200|bw|感红范围向近红外延伸，深红滤镜下，日照中的树叶会从天空前亮出来。
harman-phoenix-200|harman|HARMAN Phoenix 200|200|c41|莫伯利出品的第一代彩色负片，强光边缘易现红晕，扫描时要留意片基颜色。
acros-100-ii|fujifilm|Fujifilm NEOPAN 100 ACROS II|100|bw|二代 Acros 在长时间曝光时表现出色，拍流水与夜间建筑尤其方便。
fujifilm-200|fujifilm|FUJIFILM 200|200|c41|日光下的日常彩卷，购买旧库存时可按完整品名与 FUJICOLOR C200 分开辨认。
fujifilm-400|fujifilm|FUJIFILM 400|400|c41|适合从阳光下拍到多云天气，和早年的 Superia 系列分开辨认。
fomapan-100|foma|Fomapan 100 Classic|100|bw|传统全色黑白片，低感光度适合架稳相机，细看静物表面的光影。
fomapan-400|foma|Fomapan 400 Action|400|bw|为较快的快门留出余地，放大街头照片时可以看到鲜明的银盐颗粒。
cinestill-800t|cinestill|CineStill 800T|800|c41|钨丝灯平衡的高速彩负，霓虹招牌周围常出现醒目的红色光晕。
cinestill-400d|cinestill|CineStill 400D|400|c41|日光平衡的彩色负片，逆光人像里发梢的亮边容易带上一圈暖色。
ektachrome-e100vs|kodak|Kodak EKTACHROME E100VS|100|e6|VS 取自 Vivid Saturation，山岩和夕照的暖色在灯箱上格外醒目。
kodachrome-64|kodak|Kodak Kodachrome 64|64|k14|成色剂由冲洗药液带入，最后一家商业 K-14 冲印店已在 2010 年结束这项服务。
kodak-bw400cn|kodak|Kodak BW400CN|400|c41|用彩色负片工艺冲出黑白影像，底片上的明暗由染料形成。
kodak-technical-pan|kodak|Kodak Technical Pan|连续调 EI 25|bw|高反差的细颗粒技术片，拍普通灰阶题材时曾配合低反差专用显影液。
fuji-natura-1600|fujifilm|FUJICOLOR NATURA 1600|1600|c41|装进 NATURA S 就能启用自然光模式，让小相机在室内收起闪光灯。
fuji-pro-160ns|fujifilm|FUJICOLOR PRO 160NS|160|c41|面向人像的柔和色调，卷片与大画幅页片退出市场的时间各不相同。
fuji-superia-venus-800|fujifilm|FUJICOLOR SUPERIA Venus 800|800|c41|日本市场的高速彩卷，给长焦变焦袖珍机在黄昏多留了一点手持余量。
agfa-vista-plus-200|agfa|AgfaPhoto Vista Plus 200|200|c41|常见的家用日光彩卷，Plus 一代上市时，勒沃库森旧厂已经停产。
agfa-apx-100|agfa|Agfa Agfapan APX 100|100|bw|德国勒沃库森原厂版全色片，后来的 AgfaPhoto 同名卷要分开查显影时间。
polaroid-type-55|polaroid|Polaroid Type 55 P/N|正片 EI 50|instant|四乘五英寸撕拉片，一次曝光同时得到纸正片和可供放大的黑白负片。
shanghai-gp3-135|shanghai|上海 GP3 100 · 135|100|bw|金属暗盒里的上海牌全色片，两边的齿孔让相机按格送片。
shanghai-gp3-120|shanghai|上海 GP3 100 · 120|100|bw|背纸随胶片一起绕上卷轴，在六乘六相机里通常能拍十二张方幅。
lucky-shd-100|lucky|乐凯 SHD 100|100|bw|乐凯的低速全色黑白卷，冲洗前留意片名里有没有 NEW 字样。
lucky-shd-400|lucky|乐凯 SHD 400|400|bw|比同系列一百度卷多出两档，傍晚拍行人时可以换来更快的快门。
era-100|era|公元 ERA 100|100|bw|汕头公元的黑白负片，遇到老卷可以先拍几格，看看灰雾还给暗部留了多少空间。`
    .split('\n')
    .map((line) => line.split('|'))

const references = {
  expiry: [
    '胶片包装收藏馆 · 按有效期排列的实物',
    'https://fp-archive.com/film_packaging/by_expiry.html',
  ],
  apx: [
    'Silverlog · 勒沃库森原版 APX 100',
    'https://silverlog.app/encyclopaedia/film/agfa-apx-100-original',
  ],
  bw400: ['柯达技术资料年表 · BW400CN', 'https://125px.com/techdocs/kodak/'],
  techpan: ['柯达 P-255 · Technical Pan 停产说明', 'https://125px.com/docs/film/kodak/p255-2003_06.pdf'],
  'lucky-history': [
    '乐凯胶片 · 集团成员与厂址',
    'https://www.luckyfilm.com/uploads/20240109/37490d74440c1ab2eba9e9bc190b1465.pdf#page=16',
  ],
  vs: [
    'Donald Stark · Shooting expired film: Kodak E100 VS',
    'https://donaldstarkphotography.com/blog/',
  ],
  last: [
    '乔治·伊士曼博物馆 · 最后一卷 Kodachrome',
    'https://www.eastman.org/images-final-roll-kodachrome-donated-today-george-eastman-house',
  ],
  street: [
    'PetaPixel · 温诺格兰的街头摄影',
    'https://petapixel.com/2011/11/16/a-glimpse-of-garry-winogrand-doing-street-photography/',
  ],
  portra: [
    'ePHOTOzine · 新一代 Portra 400 发布',
    'https://www.ephotozine.com/article/kodak-professional-portra-400-launched-14603',
  ],
  light: [
    'Kodak · The Lighthouse 摄影访谈',
    'https://www.kodak.com/en/motion/blog-post/robert-eggers-the-lighthouse/',
  ],
  night: [
    'Kodak · Eric Branco 摄影访谈',
    'https://www.kodak.com/en/motion/blog-post/eric-branco-the-40-year-old-version/',
  ],
  np: [
    '富士 · NATURA S 相机规格',
    'https://fujifilm.jp/personal/filmandcamera/filmcamera/35mm/naturas/specs.html',
  ],
  'fuji-end': [
    '富士日本 · 胶卷出货年表',
    'https://www.fujifilm.com/jp/ja/consumer/support/films/negative-and-reversal',
  ],
  fire: ['HARMAN · Phoenix 200', 'https://www.harmanphoto.co.uk/harman-phoenix-200-120'],
  type55: ['Polaroid 55 · 末批胶片与保存', 'https://lifeasweveknownit.com/text/process/polaroid-55'],
  shd: [
    'Kosmo Foto · SHD 400 回归',
    'https://kosmofoto.com/2024/02/lucky-film-relaunches-shd400-black-and-white-and-considers-return-of-colour-films/',
  ],
  '160ns': [
    '数码相机观察 · 富士 120 卷片停售公告',
    'https://dc.watch.impress.co.jp/docs/news/1358760.html',
  ],
  dev: [
    'Kodak · J-78 黑白显影液技术手册',
    'https://business.kodakmoments.com/sites/default/files/files/resources/j78.pdf',
  ],
  shantou: ['中国国家地理 · 汕头影像工业', 'https://www.dili360.com/cng/article/p5fb1f4bd90a5782.htm'],
}
const retired = {
  'ektachrome-e100vs': [2012, '停产。后来复产的 E100 与 VS 分属不同型号。'],
  'kodachrome-64': [
    2009,
    '柯达宣布停产，K-14 商业冲洗也已结束。已见有效期至 2010 年十一月的实物。',
    '2010',
  ],
  'kodak-bw400cn': [2014, '柯达停售这款染料型黑白负片。'],
  'kodak-technical-pan': [2004, '传出停售消息，柯达 P-255 记载最后涂布更早。'],
  'fuji-natura-1600': [2018, '富士日本于三月结束出货。已见有效期至 2019 年十二月的实物。', '2019'],
  'fuji-pro-160ns': [2021, '富士宣布停售 120 卷片，日本于 2022 年三月结束出货。'],
  'fuji-superia-venus-800': [2019, '富士日本于十二月结束出货。'],
  'agfa-vista-plus-200': [
    2018,
    '停产。AgfaPhoto 这款外购彩色卷已见有效期至 2019 年一月的实物。',
    '2019',
  ],
  'agfa-apx-100': [2005, '德国原厂停线，后续有库存分装与同名贴牌产品。'],
  'polaroid-type-55': [2008, '原厂停产。留存记录显示末批有效期至 2010 年。', '2010'],
  'era-100': [null, '汕头公元老款黑白卷已停产。'],
  'harman-phoenix-200': [null, '初代已由 Phoenix II 接替，两个版本的色彩表现不同。'],
}
function status(id, state, note) {
  const [year, reason, expiry] = retired[id.replace(/^film-/, '')] ?? []
  if (reason) state = 'discontinued'
  const intro = {
    active: '在产，保存期限看各批次标注。',
    revived: '已恢复供应，旧卷与新版分开辨认。',
    unknown: '现有资料不足以确定产线近况。',
    discontinued: '旧型号已停产。',
  }
  return {
    state,
    discontinued_year: year ?? null,
    latest_known_expiry: expiry ?? null,
    note:
      (year ? year + ' 年' : '') +
      (reason || note || intro[state]) +
      (state === 'discontinued' && !expiry ? '末批有效期仍待补充。' : ''),
  }
}
const bath = (process, developer, dilution, temp_c, seconds, source_note) => ({
  process,
  developer,
  dilution,
  temp_c,
  seconds,
  source_note,
})
const bw = (seconds, note, developer = 'Kodak D-76', dilution = '原液', temp = 20) =>
  bath('bw', developer, dilution, temp, seconds, note)
const standard = {
  c41: bath('c41', 'Kodak C-41 彩显液', '工作液', 37.8, 195, '柯达 C-41 标准彩显浴，套药另看说明。'),
  e6: bath('e6', 'Kodak E-6 首显液', '工作液', 38, 360, '柯达 Z-119 第六章，六浴首显中值。'),
  ecn2: bath('ecn2', 'Kodak ECN-2 彩显液', '工作液', 41.1, 180, '柯达 H-24 第七册，连续机彩显浴。'),
}
const dev = {
  F003: bw(390, 'ILFORD PAN F Plus · EI 50', 'ILFORD ID-11'),
  F004: bw(540, 'FOMA R-100 首显 9 至 10 分钟，取下限。', 'FOMADON LQR', '1+10'),
  F005: bw(480, 'ADOX SCALA 反转套药说明 · 160 首显', 'ADOX SCALA 首显液', '工作液', 24),
  F006: bw(450, 'ADOX 技术表 · EI 3，起始液温 20°C，每分钟翻转一次。', 'ADOTECH IV', '1+14'),
  F008: bw(
    420,
    'Filmotec / ORWO UN54 原厂技术表（Instruction 1182）· 21°C 参考 γ=0.65，5 至 8 分钟中值。',
    'Kodak D-96',
    '工作液',
    21,
  ),
  F012: bw(540, 'BERGGER Pancro 400 说明书'),
  'pdf-hp5': bw(450, 'ILFORD HP5 Plus · EI 400', 'ILFORD ID-11'),
  'film-konica-ir750': bw(
    390,
    'CoCam 红外摄影问答 · George L Smyth 使用红色 25 号滤镜，EI 10。',
    'Rodinal',
    '1+50',
  ),
  'film-gp3-bw400': bw(600, 'Silverlog · 上海 GP3 400，EI 400'),
  'film-double-x-5222': bw(
    420,
    '柯达 5222 电影负片技术表 · 连续机约七分钟。',
    'Kodak D-96',
    '工作液',
    21,
  ),
  'film-kodak-technical-pan': bw(
    540,
    '柯达 Technical Pan · 135 卷片',
    'Kodak TECHNIDOL Liquid',
    '工作液',
  ),
  'film-agfa-apx-100': bw(480, 'Agfa Rodinal 技术表 · 原版 APX 100，EI 125', 'Agfa Rodinal', '1+25'),
  'film-polaroid-type-55': bw(
    20,
    '宝丽来 T-55 说明书 · 70°F 下撕开前等待 20 至 25 秒，取下限。',
    'Type 55 片包药囊',
    '片内原装',
    21.1,
  ),
  'film-delta-3200': bw(540, 'ILFORD Delta 3200 · EI 3200', 'ILFORD MICROPHEN'),
  'film-lucky-shd-100': bw(
    720,
    '乐凯 SHD 100 盒内及多源试片对照区间 · 20°C 11 至 12.5 分钟中值（无单一原厂 PDF，新旧批次请试片微调）。',
    'Kodak D-76',
    '1+1',
  ),
  'film-lucky-shd-400': bw(
    510,
    '乐凯 SHD 400 多源试片对照区间 · 20°C 7 至 10 分钟中值（无单一原厂 PDF，建议按批次试片微调）。',
  ),
}
for (const [slug, seconds] of Object.entries({
  'fp4-plus': 510,
  'delta-100': 510,
  'delta-400': 570,
  'sfx-200': 600,
})) {
  dev['film-' + slug] = bw(seconds, 'ILFORD 黑白卷片显影表 · 按标称速度', 'ILFORD ID-11')
}
for (const [slug, seconds, note] of [
  ['tri-x-400', 405, '柯达 F-4017 原厂技术表 · 20°C 小罐 6 分 45 秒，标称速度。'],
  ['tmax-100', 390, '柯达 F-4016 原厂技术表 · 20°C 小罐 6 分 30 秒，标称速度。'],
  ['tmax-400', 450, '柯达 F-4043 原厂技术表 · 20°C 小罐 7 分 30 秒，标称速度。'],
  ['fomapan-100', 390, 'Foma Bohemia 原厂技术表（foma.cz）· 20°C 小罐 6 至 7 分钟中值，标称速度。'],
  ['fomapan-400', 450, 'Foma Bohemia 原厂技术表（foma.cz）· 20°C 小罐 7 至 8 分钟中值，标称速度。'],
  ['era-100', 480, '公元 ERA 100 纸盒内原厂说明 · 20°C D-76 6 至 10 分钟中值，老卷请按保存状况微调。'],
  ['acros-100-ii', 435, '富士 NEOPAN 100 ACROS II 原厂技术表 · 20°C 小罐 7 分 15 秒，标称速度。'],
]) {
  dev['film-' + slug] = bw(seconds, note)
}
for (const slug of ['gp3-127', 'gp3-220', 'shanghai-gp3-135', 'shanghai-gp3-120']) {
  dev['film-' + slug] = bw(
    840,
    'Filmphotography.eu · GP3 100 通用试片参考，画幅与批次可能有差异。',
    'Kodak D-76',
    '1+1',
  )
}
for (const [slug, seconds] of Object.entries({
  '100-acros': 420,
  '400-professional': 450,
  '1600-professional': 450,
})) {
  dev['fuji05-neopan-' + slug] = bw(seconds, '富士 Professional Film Data Guide · 标称速度')
}

const routes = {
  c41: '彩色负片',
  e6: '彩色反转片',
  ecn2: '电影彩色负片',
  bw: '黑白负片',
  instant: '黑白即显正负片',
  k14: '彩色反转片',
}
const legacy = {
  F001: ['kodak', 'ecn2'],
  F002: ['kodak', 'c41'],
  F003: ['ilford', 'bw'],
  F004: ['foma', 'foma-reversal'],
  F005: ['adox', 'scala'],
  F006: ['adox', 'bw'],
  F007: ['ilford', 'c41'],
  F008: ['orwo', 'bw'],
  F009: ['kodak', 'print-positive'],
  F010: ['kodak', 'print-positive', 'unknown', '分色母版材料，印片流程仅供比较。'],
  F011: ['kodak', 'e6'],
  F012: ['bergger', 'bw'],
  'pdf-hp5': ['ilford', 'bw'],
  'film-fujicolor-c200': ['fujifilm', 'c41', 'unknown'],
  'film-reala-ace': ['fujifilm', 'c41', 'discontinued'],
  'film-reala-500d': ['fujifilm', 'ecn2', 'discontinued'],
  'film-velvia-rvp50': ['fujifilm', 'e6', 'revived', '以替代原料重新推出的 RVP50。'],
  'film-ddh-negative': ['daidaihong', 'ecn2', 'discontinued'],
  'film-ddh-positive': ['daidaihong', 'print-positive', 'discontinued'],
  'film-sakura-natural': ['sakura', 'e6', 'discontinued'],
  'film-tri-x-400': ['kodak', 'bw'],
  'film-gold-200': ['kodak', 'c41'],
  'film-portra-400': ['kodak', 'c41'],
}
const compare = new Set(['film-sakura-natural', 'film-ddh-positive', 'film-ddh-negative', 'F010'])
function legacySpec(id) {
  if (legacy[id]) return legacy[id]
  if (id.startsWith('fuji05-')) {
    const route = id.startsWith('fuji05-neopan')
      ? 'bw'
      : id.startsWith('fuji05-fujichrome')
        ? 'e6'
        : 'c41'
    const current = ['fuji05-fujichrome-provia-100f', 'fuji05-fujichrome-velvia-100'].includes(id)
    const end = {
      'fuji05-neopan-100-acros': '2018 年十月',
      'fuji05-fujichrome-velvia-100f': '2024 年六月',
      'fuji05-fujicolor-pro-400h': '2022 年三月',
      'fuji05-fujicolor-superia-x-tra-400': '2018 年三月',
    }[id]
    if (end)
      return [
        'fujifilm',
        route,
        'discontinued',
        '富士日本于 ' + end + '结束出货，其他地区时间可能不同。',
      ]
    return [
      'fujifilm',
      route,
      current ? 'active' : 'discontinued',
      current ? '各地供应的画幅有所不同。' : '此处为富士旧手册中的历史版本。',
    ]
  }
  if (id.startsWith('film-lucky-'))
    return [
      'lucky',
      'c41',
      id.endsWith('c400') ? 'active' : id.endsWith('br100') ? 'discontinued' : 'unknown',
    ]
  if (id.startsWith('film-gp3-')) return ['shanghai', id.endsWith('color') ? 'c41' : 'bw', 'active']
  if (id.startsWith('film-konica-'))
    return ['konica', id.endsWith('ir750') ? 'bw' : 'c41', 'discontinued']
  throw Error('Missing legacy film ' + id)
}
if (additions.length !== 40 || stories.length !== 12) throw Error('Incomplete v4 content')
const output = asset('catalog-v4.db')
const temp = output + '.' + process.pid + '.tmp'
copyFileSync(asset('catalog-v3.db'), temp, constants.COPYFILE_EXCL)
const db = new DatabaseSync(temp)
const rows = new Map(
  db
    .prepare("SELECT id,kind,title,tags,detail,links FROM entry WHERE kind!='raw' OR links IS NOT NULL")
    .all()
    .map((r) => [
      r.id,
      {
        ...r,
        detail: r.kind === 'raw' ? null : JSON.parse(r.detail),
        links: JSON.parse(r.links || '[]'),
      },
    ]),
)
const json = JSON.stringify
function fact(id, field, label, value, source_ids, locator) {
  const assertion_id = id + ':' + field
  return {
    label,
    value,
    source_ids,
    assertion_id,
    assertion: {
      id: assertion_id,
      entity_id: id,
      field_path: field,
      excerpt: value,
      source_ids,
      version: null,
      locator,
      status: '文献摘述',
      conditions: [],
      conflicts: [],
    },
  }
}
function add(id, kind, title, subtitle, summary, tags, source_ids, facts, url = null) {
  if (rows.has(id)) throw Error('Duplicate ' + id)
  const detail = { facts, source_ids, related_ids: [], questions: [], url }
  const search = [title, subtitle, summary, ...tags, ...facts.map((f) => f.value)].map(key).join(' ')
  db.prepare(
    "INSERT INTO entry(id,kind,origin,priority,title,subtitle,summary,tags,title_key,search_key,detail) VALUES(?,?,'editorial',?,?,?,?,?,?,?,?)",
  ).run(
    id,
    kind,
    kind === 'film' ? 0 : 2,
    title,
    subtitle,
    summary,
    json(tags),
    key(title),
    search,
    json(detail),
  )
  rows.set(id, { id, kind, title, detail, links: [] })
  for (const sid of source_ids) rows.get(sid).detail.related_ids.push(id)
}
function pair(a, b, label, scope, evidence_ids, relation = 'context') {
  for (const [from, id, direction] of [
    [a, b, 'forward'],
    [b, a, 'reverse'],
  ]) {
    const links = rows.get(from).links
    const existing = links.find((l) => l.id === id)
    const edge = { id, relation, label, scope, direction, evidence_ids }
    if (existing) Object.assign(existing, edge)
    else links.push(edge)
  }
}
function enrich(row, [brand, route, state = 'active', note]) {
  const { id, detail, links } = row
  detail.status = status(id, state, note)
  const time = compare.has(id) ? null : (dev[id] ?? standard[route])
  if (
    (route === 'bw' || route === 'instant' || route.endsWith('reversal') || route === 'scala') &&
    !time
  )
    throw Error('Missing developer reference ' + id)
  detail.dev_times = time ? [time] : []
  const proof = [detail.facts[0].assertion_id]
  const processProof = detail.facts.find((f) => f.label === '冲洗')?.assertion_id ?? proof[0]
  pair(id, brand, '所属品牌', '所属制造商/品牌档案', proof)
  const target = 'proc-' + route
  if (!links.some((l) => l.id === target)) {
    const scope = compare.has(id)
      ? '比较不同时期的成像用途，旧片不能照搬这套工艺。'
      : (time?.source_note ?? rows.get(target).title)
    pair(id, target, compare.has(id) ? '工艺沿革' : '冲洗工艺', scope, [
      processProof,
      rows.get(target).detail.facts[0].assertion_id,
    ])
  }
}
function build() {
  db.exec('BEGIN; PRAGMA user_version=4')
  for (const [slug, [title, url]] of Object.entries(references)) {
    const id = 'ref-' + slug
    add(
      id,
      'source',
      title,
      '延伸阅读',
      title,
      ['文献'],
      [],
      [fact(id, 'title', '篇名', title, [id], title)],
      url,
    )
  }
  for (const [route, title, summary, sid] of [
    [
      'bw',
      '黑白负片显影',
      '显影让曝光的银盐还原成银，定影移走剩余的感光银盐。时间随胶片、曝光指数和药液浓度而变。',
      'ref-dev',
    ],
    [
      'instant',
      '撕拉式正负片',
      '拉出片包时滚轴挤开药囊，正像转印到接收纸上。Type 55 还留下一张可供放大的负片。',
      'ref-type55',
    ],
  ]) {
    const id = 'proc-' + route
    add(
      id,
      'process',
      title,
      '银盐影像',
      summary,
      ['黑白'],
      [sid],
      [fact(id, 'image', '成像', summary, [sid], rows.get(sid).title)],
    )
  }
  for (const row of rows.values()) {
    if (row.kind === 'film') enrich(row, legacySpec(row.id))
    // Keep directory links and their original degree of certainty. Cite the
    // article side of each pair instead of synthetic CSV column numbers.
    if (row.kind === 'raw') continue
    for (const edge of row.links) {
      if (rows.get(edge.id)?.kind !== 'raw') continue
      const ids = edge.evidence_ids.filter((e) => !e.startsWith('row-'))
      if (!ids.length) ids.push(row.detail.facts[0].assertion_id)
      const back = rows.get(edge.id).links.find((l) => l.id === row.id)
      for (const link of [edge, back]) {
        link.evidence_ids = ids
        if (link.label === '候选') link.label = '近似条目'
      }
    }
  }
  for (const [slug, brand, title, speed, route, summary] of additions) {
    const id = 'film-' + slug
    const rating = /^\d+$/.test(speed) ? 'ISO ' + speed : speed
    const type = slug === 'kodak-bw400cn' ? '染料黑白负片' : routes[route]
    const format = slug.startsWith('shanghai-')
      ? ' · ' + slug.slice(-3)
      : slug === 'double-x-5222' || route === 'ecn2'
        ? ' · 35 mm'
        : ''
    const spec = (route === 'k14' ? 'K-14 · ' : '') + type + ' · ' + rating + format
    const extra = {
      'agfa-apx-100': 'apx',
      'kodak-bw400cn': 'bw400',
      'kodak-technical-pan': 'techpan',
      'polaroid-type-55': 'type55',
      'fuji-pro-160ns': '160ns',
      'fuji-natura-1600': 'np',
      'kodachrome-64': 'last',
      'ektachrome-e100vs': 'vs',
      'harman-phoenix-200': 'fire',
      'double-x-5222': 'light',
      'vision3-500t-5219': 'night',
      'era-100': 'shantou',
    }[slug]
    const sources = [brand]
    if (['kodachrome-64', 'agfa-vista-plus-200', 'fuji-natura-1600'].includes(slug))
      sources.push('ref-expiry')
    if (extra) sources.push('ref-' + extra)
    if (slug.startsWith('fuji-')) sources.push('ref-fuji-end')
    if (slug.startsWith('lucky-')) sources.push('ref-shd')
    const locator = title + ' · 产品规格'
    const facts = [
      fact(id, 'spec', '规格', spec, sources, locator),
      fact(id, 'process', '冲洗', rows.get('proc-' + route).title, sources, locator),
    ]
    if (retired[slug]) {
      const info = status(id, 'discontinued')
      facts.push(
        fact(
          id,
          'history',
          '产线沿革',
          info.note,
          sources,
          sources
            .slice(1)
            .map((s) => rows.get(s).title)
            .join('、') || title + ' · 产品沿革',
        ),
      )
    }
    add(
      id,
      'film',
      title,
      spec,
      summary,
      [type, rating, brand, rows.get(brand).title, route],
      sources,
      facts,
    )
    const revived = ['ektachrome-e100', 'lucky-shd-100', 'lucky-shd-400', 'shanghai-gp3-120'].includes(
      slug,
    )
    enrich(rows.get(id), [brand, route, revived ? 'revived' : 'active'])
  }
  for (const { id, title, subtitle, summary, body, tags, related_ids, source_ids, locator } of stories) {
    if (!body.startsWith(summary)) throw Error(id)
    add(id, 'source', title, subtitle, summary, tags, source_ids, [
      fact(id, 'body', '正文', body, source_ids, locator),
    ])
    rows.get(id).detail.related_ids = related_ids.filter((r) => !source_ids.includes(r))
    for (const target of related_ids) pair(id, target, '延伸故事', title, [id + ':body'])
  }
  db.prepare('INSERT INTO provenance VALUES(?,?)').run(
    'catalog_v4',
    json({
      baseline: 'catalog-v3.db',
      stories: 'film-stories-curated-v2.json',
      as_of: '2026-12-17',
      counts: db.prepare('SELECT kind,count(*) AS total FROM entry GROUP BY kind').all(),
    }),
  )
  const update = db.prepare('UPDATE entry SET detail=?,links=? WHERE id=?')
  for (const { id, detail, links } of rows.values()) {
    for (const link of links) {
      if (link.label === '候选' || link.label === '对读')
        link.label = rows.get(link.id).kind === 'film' ? '相关胶片' : '包装异版'
    }
    const edges = links.length ? json(links) : null
    if (!detail) db.prepare('UPDATE entry SET links=? WHERE id=?').run(edges, id)
    else update.run(json(detail), edges, id)
  }
  db.exec('COMMIT; VACUUM')
}
try {
  build()
} finally {
  db.close()
}
renameSync(temp, output)
console.log('Built assets/catalog-v4.db')
