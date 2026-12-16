// AF3-207U US, ©2005. Each PDF page is one spread. The bracket code
// is a printed guide label, not a unique key (CH and CZ both recur).
const guide = [
  // PDF page, product, bracket code, rating, selected sizes, reading note, illumination
  [
    4,
    'Velvia 50',
    'RVP',
    50,
    '135、120、220、4×5 和 8×10 英寸页片',
    '这一版原名 Velvia for Professionals。手册强调高饱和度与锐度，用途包括风光、海洋和产品摄影。',
  ],
  [
    4,
    'Velvia 100',
    'RVP 100',
    100,
    '135、120、220、4×5 和 8×10 英寸页片',
    '适合强调鲜艳色彩的自然题材。手册将其与 100F 分列，提到新一代青色、品红色与黄色成色剂。',
  ],
  [
    4,
    'Velvia 100F',
    'RVP100F',
    100,
    '135、120、220、4×5 和 8×10 英寸页片',
    '在当年 100F 系列中强调高反差、高饱和度和紫绿等细微色相的区分，应用包括风光与食品摄影。',
  ],
  [
    4,
    'PROVIA 100F',
    'RDPIII',
    100,
    '135、120、220、4×5 和 8×10 英寸页片',
    '在当年 100F 系列中反差与饱和度居中，覆盖人像、产品和风光。手册还提到长曝光下的稳定性。',
  ],
  [
    5,
    'ASTIA 100F',
    'RAP100F',
    100,
    '135、120、220、4×5 和 8×10 英寸页片',
    '在当年 100F 系列中影调最柔和，色彩相对克制，强调肤色和细微色调，适合时装与人像。',
  ],
  [
    5,
    'PROVIA 400F',
    'RHPIII',
    400,
    '135、120、35 mm 长卷',
    '兼顾较高感光度和饱和度，面向体育、报道与舞台等需要较快快门的场景。',
  ],
  [
    5,
    '64T Type II',
    'RTPII',
    64,
    '135、120、4×5 和 8×10 英寸页片',
    '按 3100 K 钨丝灯照明设计，适用于室内、商品及画作翻拍。',
    '钨丝灯型 3100 K',
  ],
  [5, 'Sensia 100', 'RA', 100, '135（24 / 36 张）', '面向风光和人像，强调细颗粒、自然肤色和连续影调。'],
  [5, 'Sensia 200', 'RM', 200, '135（24 / 36 张）', '兼顾室内外与较快快门，手册特别列出幻灯投影与大幅放大。'],
  [
    5,
    'Sensia 400',
    'RH',
    400,
    '135（24 / 36 张）',
    '适用范围涵盖运动、夜景和天文摄影，强调鲜艳色彩与连续灰阶。',
  ],
  [
    6,
    'PRO 160S',
    null,
    160,
    '135、120、220、4×5 和 8×10 英寸页片',
    '侧重人像，强调从亮部到暗部的平滑过渡和肤色表现。与同页 160C 的反差取向不同。',
  ],
  [
    6,
    'PRO 160C',
    null,
    160,
    '135、120、220、QuickLoad 4×5 英寸页片',
    '反差取向较高，强调锐度和色彩饱和度，面向商业、建筑、室内与时装摄影。',
  ],
  [
    6,
    'NPL 160',
    'NPL',
    160,
    '120、4×5 和 8×10 英寸页片',
    '面向影室人像与翻拍。手册给出的设计曝光时长范围是 1/30 秒至 2 秒。',
    '钨丝灯型',
  ],
  [
    6,
    'PRO 400H',
    null,
    400,
    '135、120、220',
    '采用第四感色层。手册以婚礼、人像和时装为例，强调主体色彩还原与肤色层次。',
  ],
  [
    6,
    'PRO 800Z',
    null,
    800,
    '135、120、220',
    '高感光度、较高反差，面向人像、婚礼与时装，兼顾鲜艳色彩和灰色还原。',
  ],
  [
    6,
    'SUPERIA REALA',
    'CS',
    100,
    '135（12 / 24 / 36 张）',
    '强调细颗粒、大幅放大和混合照明下的色彩还原，手册提到第四感色层。',
  ],
  [
    6,
    'SUPERIA 100',
    'CN',
    100,
    '135、120',
    '通用彩负，手册列出第四感色层，强调细颗粒和鲜艳色彩，适合照片放大。',
  ],
  [
    7,
    'SUPERIA 200',
    'CA',
    200,
    '135、110',
    '手册列出 110 和 135 两种规格。适合日常抓拍，强调肤色与紫绿等色彩的还原。',
  ],
  [
    7,
    'SUPERIA X-TRA 400',
    'CH',
    400,
    '135（12 / 24 / 36 张）',
    '面向自然光和高速快门。与同页另两款产品共用 CH 标记，仅凭标记无法确认材料身份。',
  ],
  [
    7,
    'TRUE DEFINITION 400',
    'CH',
    400,
    '135（24 张）',
    '采用第四感色层，强调柔和层次和纹理细节。手册所列包装与同页 X-TRA 400 有别。',
  ],
  [
    7,
    'SUPERIA X-TRA 800',
    'CZ',
    800,
    '135（24 / 36 张）',
    '适合弱光、运动和小光圈下需要较大景深的场景，手册强调鲜明色彩。',
  ],
  [
    7,
    'SUPERIA 1600',
    'CU',
    1600,
    '135（12 / 24 / 36 张）',
    '面向室内现场光、舞台、黎明与黄昏，也用于快速运动题材。',
  ],
  [7, 'PRESS 400', 'CH', 400, '135（36 张多卷装）', '面向新闻摄影，覆盖户外现场光、闪光和高速快门拍摄。'],
  [
    7,
    'PRESS 800',
    'CZ',
    800,
    '135（36 张多卷装）',
    '面向弱光下的新闻与体育摄影。手册另列同为 CZ 标记的 X-TRA 800。',
  ],
  [
    36,
    '100 ACROS',
    null,
    100,
    '135、120',
    '全色黑白负片，手册强调细颗粒、锐度与长曝光表现。这条记录限于 2005 年版 ACROS。',
  ],
  [
    36,
    '400 Professional',
    null,
    400,
    '135、120、35 mm 长卷',
    '全色黑白负片，适用于运动、长焦与现场光。手册将标称 ISO 与增减感使用的 EI 分开。',
  ],
  [
    36,
    '1600 Professional',
    null,
    'EI 1600',
    '135、35 mm 长卷',
    '面向夜间比赛和舞台等现场光拍摄。手册将它列为多感光度材料，使用 EI 表述。',
  ],
]

export function addFujiGuide(add, pair) {
  for (const [page, name, code, rating, sizes, summary, light] of guide) {
    const bw = page === 36
    const reversal = page <= 5
    const family = bw ? 'NEOPAN' : reversal ? 'FUJICHROME' : 'FUJICOLOR'
    const type = bw ? '黑白负片' : reversal ? '彩色反转片' : '彩色负片'
    const title = family + ' ' + name
    const id = 'fuji05-' + title.toLowerCase().replace(/\s+/g, '-')
    const speed = typeof rating === 'number' ? 'ISO ' + rating : rating
    const balance = light ?? (bw ? '日光与钨丝灯' : '日光型')
    const fact = add(
      'film',
      id,
      title,
      type + ' · 富士美国版 2005',
      summary,
      [type, speed, code].filter(Boolean),
      ['S027'],
      [],
      ['Fujifilm'],
      null,
      'supplement',
    )
    const evidence = {
      status: '原厂历史手册 · 规格因市场而异',
      version: 'AF3-207U 美国版 · ©2005',
      locator: 'S027 · PDF p.' + page + ' · 印刷页 ' + page * 2 + '–' + (page * 2 + 1) + ' · ' + title,
      conditions: [title, '仅限该版，未核实当前供应或同名后续版本'],
    }
    fact('rating', '感光标记', balance + ' · ' + speed, evidence)
    if (code) fact('designation', '手册标记', code, evidence)
    fact('formats', '手册所列规格举例', sizes, evidence)
    fact('use', '用途与特点', summary, evidence)
    if (!bw) {
      fact('process', '手册列出的工艺举例', reversal ? 'E-6、CR-56' : 'C-41、CN-16', evidence)
      pair(id, reversal ? 'proc-e6' : 'proc-c41')
    }
  }
}
