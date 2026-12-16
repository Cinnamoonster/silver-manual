// Text-only labels from S005, Film Packaging Archive snapshot a1bc0a5.
// A specimen keeps the complete sub_index 0 UUID. Numeric indices identify
// pages in this snapshot. The website's four-digit suffix isn't a unique key.
// The first 20 brand IDs and the 35 catalogue comparisons follow
// docs/visual-audit/brand-{marks,samples}.tsv. ERA and Daidaihong have separate documentary records.
export const brands = [
  {
    id: 'kodak',
    title: 'Kodak 柯达',
    keywords: ['柯达', '柯達'],
    summary:
      '两盒 Tri-X 400，订货号和有效期相同。把两盒摊开，一件是绿底白字，另一件却是黄底绿字。',
    locator: '00135_000、00520_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'agfa',
    title: 'AGFA 爱克发',
    keywords: ['爱克发', '阿格法', '愛克發'],
    summary:
      '两只红盒上都有 Vista 200 和红菱形。一只背面标着 24 × 36 mm，另一只在 POCKET 下方印着 110。',
    locator: '00014_000、00329_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'fujifilm',
    title: 'FUJIFILM 富士',
    keywords: ['富士', '富士胶片', 'FUJI', 'FUJICOLOR', 'FUJICHROME'],
    summary:
      '试着把绿色盒上的几个名字拆开读。两件都有 FUJIFILM，一盒印 FUJICOLOR C200，另一盒印 FUJICHROME Velvia 50。',
    locator: '00202_000、00835_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'ilford',
    title: 'ILFORD 伊尔福',
    keywords: ['伊尔福', '依尔福', '伊爾福'],
    summary:
      'HP5 Plus 的两种盒子，一只把 120 写在黑白绿之间，另一只把 145 周年纪念字样放在黄绿盒面上。',
    locator: '00016_000、00083_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'orwo',
    title: 'ORWO 奥尔沃',
    keywords: ['奥尔沃'],
    summary:
      '金属罐装的 PC 7 和纸盒装的 NP 22，一件是彩色正片，一件是黑白负片。两件都把四个字母分成 OR、WO 两排。',
    locator: '00673_000、00504_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'konica',
    title: 'Konica 柯尼卡',
    keywords: ['柯尼卡', '柯尼加'],
    summary:
      'Centuria 200 的蓝盒上，彩色扇形紧挨着白色 Konica。盒翼两张小表都用蓝色突出了 GB。',
    locator: '00267_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'svema',
    title: 'Svema Свема',
    keywords: ['Свема', 'СВЕМА'],
    summary:
      '同一盒 Foto 100，转个方向读，Svema 就换成了西里尔字母的 Свема。两侧还各画了一列齿孔。',
    locator: '00800_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'foma',
    title: 'FOMA 福马',
    keywords: ['福马'],
    summary:
      '把两只蓝黄 Fomapan Classic 盒并排，100 后面一只写着 36-135，另一只写着 120。',
    locator: '00129_000、00133_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'lucky',
    title: 'Lucky 乐凯',
    keywords: ['乐凯', '樂凱'],
    summary:
      '在两只乐凯彩卷盒上找 120 和 135，再翻到黑白卷 SHD 100 的冬运会包装，看看有效期和赛事年份分别写在哪里。',
    locator: '00473_000、00550_000、00635_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'ferrania',
    title: 'Ferrania 费拉尼亚',
    keywords: ['费拉尼亚'],
    summary:
      '在 Solaris 的彩色圆盘上方，有一行小得多的 Ferrania Technologies。盒面下边又用浅蓝色横带写了 FG PLUS。',
    locator: '00514_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'polaroid',
    title: 'Polaroid 宝丽来',
    keywords: ['宝丽来', '寶麗來'],
    summary:
      'PolaBlue 的盒上是会议议程，GridFilm 的盒上是测量网格。看两幅示意图，就能读出两种特别的用途。',
    locator: '00019_000、00031_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'adox',
    title: 'ADOX 爱多克斯',
    keywords: ['爱多克斯'],
    summary:
      'CHS 100 II 盒上的 ADOX 放在两个相接的圆里。两侧盒翼又把感光度写成 ISO 100/21°。',
    locator: '00402_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'lomography',
    title: 'Lomography 乐魔',
    keywords: ['乐魔', 'Lomo'],
    summary:
      'Berlin 400 的红白挂盒把两个月份放在一起。生产月写作 04/2025，到期月写作 04/2028。',
    locator: '00549_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'rollei',
    title: 'Rollei 禄来',
    keywords: ['禄来', '祿來'],
    summary:
      '黑盒正面的 Rollei 是灰色，RPX 100 是绿色。转到侧面，还能同时看到西里尔字母和日文。',
    locator: '00258_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'efke',
    title: 'efke 艾福克',
    keywords: ['艾福克'],
    summary:
      '这只灰绿盒上，小写的 efke 配着大写的 KB。看清 25 前面的两个字母，才能读全片名。',
    locator: '00528_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'shanghai',
    title: 'Shanghai 上海',
    keywords: ['上海', '上海牌'],
    summary:
      '黑色的 GP3 盒子上，中英文品牌名都在。还要留意 100 旁边的卷片规格，这件标的是 127。',
    locator: '00050_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'bergger',
    title: 'BERGGER 贝格',
    keywords: ['贝格'],
    summary:
      '两只 Pancro400 盒上都有分色横线。一只标着 135/36，另一只在灰色盒翼上标了 120。',
    locator: '00123_000、00124_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'cinestill',
    title: 'CineStill',
    keywords: ['CineStillFilm'],
    summary:
      '两排黑色的齿孔图案之间，Cine 和 Still 上下叠排，film 竖在旁边。盒翼上缩写成了 800T。',
    locator: '00085_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'harman',
    title: 'HARMAN 哈曼',
    keywords: ['哈曼'],
    summary:
      '从橙色换成蓝色，PHOENIX 旁多了两笔。两种规格的中文盒还把「凤凰」印在英文名右边。',
    locator: '00076_000、00110_000、00366_000、00367_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'kentmere',
    title: 'Kentmere 肯特米尔',
    keywords: ['肯特米尔'],
    summary:
      '两只蓝紫渐变的 PAN 400 盒上都有几何形的 K。沿着侧翼读下去，还能找到 ILFORD 账号和 HARMAN 公司署名。',
    locator: '00015_000、00058_000 · 盒标与包装文字',
    source_ids: ['S005'],
  },
  {
    id: 'era',
    title: '公元 ERA',
    keywords: ['公元', 'ERA', 'ERACOLOR', '汕头'],
    summary:
      '据汕头市档案馆记载，公元在 1953 年建厂，1958 年已有胶卷、胶片批量生产的记录。另有软片试制与投产的不同记载，详见相关故事。',
    locator:
      '汕头市档案馆 · 公元厂 1953、1958 年段落，汕头市政协 · 软片试制与投产段',
    source_ids: ['S099', 'ref-era-museum'],
  },
  {
    id: 'daidaihong',
    title: '代代红 Daidaihong',
    keywords: ['代代红', 'DDH', '保定', '一胶'],
    summary:
      '一头是《狐狸打猎人》的摄影原底，另一头是标明安全片基的电影正片罐标。两件材料都出自保定的化工部第一胶片厂。',
    locator: 'Film Atlas · 首图原底、1980 年正片罐标与保定厂史',
    source_ids: ['C24'],
  },
]

// Comparisons with a manufacturer document describe scope, not authentication.
// Catalogue comparisons are read from the same TSV as the visual archive.
const models = {
  portra: {
    film: 'film-portra-400',
    relation: 'candidate',
    scope: '同名同规格线索，实际片基和对应的 E-4050 版次待核。',
  },
  gold120: {
    film: 'film-gold-200',
    relation: 'candidate',
    scope: '同名 120 五卷装，是否对应公告所列批次待核。',
  },
  gold135: {
    film: 'film-gold-200',
    relation: 'candidate',
    scope: '同名 135 规格，所属代次及与 E-7022 的对应关系待核。',
  },
  fuji: {
    film: 'film-fujicolor-c200',
    relation: 'candidate',
    scope: '同名 36 张装，缺少同卷片边，生产编号待核。',
  },
  fuji24: {
    film: 'film-fujicolor-c200',
    relation: 'different',
    scope: '每卷 24 张，公报列 36 张。仅张数不同，不推断乳剂。',
  },
  triX: {
    film: 'film-tri-x-400',
    relation: 'candidate',
    scope: '同名规格可对读，包装不足以确定与 400TX 手册同版。',
  },
  triOld: {
    film: 'film-tri-x-400',
    relation: 'series',
    scope: '历史 TX 135，仅对照系列名称。折页的曝光指数不适用于现代专题。',
  },
}

// expiry is the archived expiry_date (YYYYMM), never the manufacturing date.
// notes contain [label, value, area on scan]. The default is the outer face.
const labels = [
  {
    index: 4,
    id: '0b11ba38c9a34f58a2f13d696b05637f',
    anchor: 'harman-phoenix-ref-637f',
    title: 'HARMAN Phoenix 200',
    subtitle: '120',
    summary: '橙色的凤凰展开两翼，盒端各有一个倒置的 120。',
    notes: [['盒上标识', 'HARMAN 白色字标', '外盒字标']],
  },
  {
    index: 14,
    id: 'f1e50745927f4b7cb16af36fd30dd3af',
    anchor: 'agfa-agfacolor-vista-ref-d3af',
    title: 'AGFA AgfaColor Vista 200',
    subtitle: '35 mm 24 张',
    summary:
      '促销贴纸旁仍能看到 24 张的字样。折边处的 AGFA 黑字和红色菱形连在一起。',
    notes: [['盒上标识', 'AGFA 黑字及红菱形', '外盒字标']],
  },
  {
    index: 15,
    id: 'd2cf9753f6fd49a78404c72d848a827e',
    anchor: 'kentmere-pan-400-ref-827e',
    title: 'Kentmere PAN 400',
    subtitle: '135-36',
    summary:
      '蓝紫色盒上的三处名字分工各异。正面印 Kentmere，侧翼列 ILFORD 账号，条码旁署 HARMAN technology。',
    notes: [['盒上标识', '几何 K 与 KENTMERE 字标', '外盒字标']],
  },
  {
    index: 16,
    id: 'ddf9b76e633f43718144af7dcb89efad',
    anchor: 'ilford-hp5-plus-ref-efad',
    title: 'ILFORD HP5 Plus 400',
    subtitle: '120',
    summary:
      '黑、白、绿三色之间，盒端的 120 指明这卷 HP5 Plus 的规格。展开后还有一整面盒内文字。',
    notes: [
      ['盒上标识', 'ILFORD 黑色粗字标', '外盒字标'],
      [
        '盒上标注',
        'BLACK & WHITE FILM · ISO 400/27° · 120',
        '条码右侧与左盒翼',
      ],
    ],
  },
  {
    index: 19,
    id: '8236180d686f4e9ca4aa8e6fc397df66',
    anchor: 'polaroid-polablue-35mm-ref-df66',
    title: 'Polaroid PolaBlue 35mm',
    subtitle: 'BN-135-12 · 12 张',
    summary: '深蓝盒上嵌着两张小幻灯片，一张列着会议议程，另一张画着立体线图。',
    notes: [
      [
        '幻灯片',
        '盒面说明底色为蓝色，文字呈白色，随盒附处理药包。',
        '正面 PolaBlue 35mm 下方',
      ],
    ],
  },
  {
    index: 21,
    id: 'e8aefc10fa0d43cebbac73bdcf10933f',
    anchor: 'kodak-gold-200-ref-933f',
    title: 'Kodak Gold 200',
    subtitle: '120 × 5',
    summary: '弧形紫边圈出一块金黄色，盒面把 5 和 120 排在右下角。',
    notes: [
      ['盒上标识', 'Kodak Professional 红黑字标', '外盒字标'],
      ['订货号', 'CAT 107 5597', '盒底右下角'],
      ['盒上标注', 'ISO 200 · Process C-41', '右侧条码下'],
    ],
    model: 'gold120',
  },
  {
    index: 28,
    id: 'f7f99b9d46a4491c9cbfda4f030f88c5',
    anchor: 'kodak-tri-x-400-ref-88c5',
    title: 'Kodak Tri-X 400',
    subtitle: '120',
    summary:
      '正面右下写 120，另一面还印了一个 5。两处标记要和档案的装量记录分开看。',
    notes: [
      [
        '装量待核',
        '外盒印有 5-400TX 120，档案却归为 Single Pack。暂不按单卷或五卷计数。',
        '右上盒翼、底面右侧及 FPA item_subtype',
      ],
      ['订货号', 'CAT 115 3659', '盒面右下方'],
    ],
    model: 'triX',
  },
  {
    index: 29,
    id: 'b0041b1e44a64f6591d49e918e033b60',
    anchor: 'polaroid-polachrome-35mm-ref-3b60',
    title: 'Polaroid PolaChrome 35mm',
    subtitle: 'CS-135-36',
    summary:
      '同一只蓝盒上，Polaroid 下面写着 PolaChrome，片名下方又列出 CS-135-36 和 ISO 40。',
    notes: [['盒上标识', 'Polaroid 白色字标', '外盒字标']],
  },
  {
    index: 31,
    id: '4f1aabf29f724c9ea3b2bee414b08deb',
    anchor: 'polaroid-gridfilm-ref-8deb',
    title: 'Polaroid GridFilm',
    subtitle: '即影即有 · 2 包共 20 张',
    summary:
      '蓝色外盒画了一幅带坐标的网格，顶边从 A 排到 P，左边从 1 排到 12。',
    notes: [
      [
        '方格刻度',
        'Macro 5 SLR 换算表中，放大倍率 1× 时每格对应物体 5 mm，2× 时对应 2.5 mm。',
        '右侧 Conversion Table',
      ],
    ],
  },
  {
    index: 35,
    id: '483191da2aa742bba3343cbe9f296477',
    anchor: 'kodak-kodachrome-25-ref-6477',
    title: 'Kodak Kodachrome 25',
    subtitle: 'KM 135-20P · 20 张',
    summary:
      '这只英国制造的 20 张装小盒里，除了七种语言的说明书，还有一张寄给冲洗实验室的黄信封。',
    notes: [
      ['历史标度', '日光型反转片 · ASA/BS 25 · 15 DIN', '正面下方'],
      [
        '冲洗服务',
        '这盒售价含柯达冲洗费，信封上另留贴邮票的位置。',
        '正面下方及 00035_004 右上角',
      ],
    ],
  },
  {
    index: 50,
    id: '0e16f7ae50164c658acd22b8d62e52aa',
    anchor: 'shanghai-gp3-ref-52aa',
    title: 'Shanghai GP3 100',
    subtitle: '127',
    summary:
      '黑盒同时印着「上海」和 SHANGHAI，另一个关键信息是 127。它标明了这件 GP3 的卷片规格。',
    notes: [
      ['盒上标识', 'SHANGHAI 白字', '外盒字标'],
      ['盒上标注', '全色胶卷 · ISO 100/21° · 乳剂号 4101', '盒面与白色日期框'],
    ],
  },
  {
    index: 58,
    id: 'e876f866f1e9430494356ad098c7d223',
    anchor: 'kentmere-pan-400-ref-d223',
    title: 'Kentmere PAN 400',
    subtitle: '120',
    summary:
      '白色盒翼与红色盒端各印了一个 120。蓝紫渐变的一面，几何图形里的 K 最醒目。',
    notes: [['盒上标识', '几何 K 与 KENTMERE 字标', '外盒字标']],
  },
  {
    index: 76,
    id: '2fe522ef01b84a9aa6263807135f8eb4',
    anchor: 'harman-phoenix-ref-8eb4',
    title: 'HARMAN Phoenix 200',
    subtitle: '135-36',
    summary:
      '橙红色凤凰旁印着 ISO 200。对照深蓝色的后续包装，可以看出这盒型号旁少了两笔。',
    notes: [['盒上标识', 'HARMAN PHOTO 白色字标', '外盒字标']],
  },
  {
    index: 83,
    id: '8db6d8343d544c21bfd539c32525df49',
    anchor: 'ilford-hp5-plus-ref-df49',
    title: 'ILFORD HP5 Plus · 145 周年限量盒',
    subtitle: '135-36',
    summary:
      '熟悉的 HP5 Plus 换上了黄底绿字。盒顶同时印有 145 YEARS 和 LIMITED EDITION BOX。',
    notes: [['盒上标识', '绿色粗体 ILFORD', '外盒字标']],
  },
  {
    index: 85,
    id: '81978ca6f6d048b3a759dffdb80fb3ff',
    anchor: 'cinestill-800t-ref-b3ff',
    title: 'CineStill 800Tungsten',
    subtitle: '135-36',
    summary: '红色盒翼上有两排黑色齿孔图案，白字的 800T 下方另标 36 EXP。',
    notes: [['盒上标识', 'CineStill film 叠排白字', '外盒字标']],
  },
  {
    index: 110,
    id: 'f12ed23e31e14008a969fe05f29940df',
    anchor: 'harman-phoenix-ii-ref-40df',
    title: 'HARMAN Phoenix II 200',
    subtitle: '135-36',
    summary: '深蓝和青色的凤凰前面，型号右侧的两道白色笔画组成了 II。',
    notes: [['盒上标识', 'HARMAN PHOTO 白色字标', '外盒字标']],
  },
  {
    index: 123,
    id: '0d9fee6b29f445f089acde3247d1f619',
    anchor: 'bergger-pancro400-ref-f619',
    title: 'BERGGER Pancro400',
    subtitle: '135-36',
    summary: '酒红盒侧翼印有横向分色的品牌名，一旁的小字标出 135/36。',
    notes: [['盒上标识', 'BERGGER 横向分色字标', '外盒字标']],
  },
  {
    index: 124,
    id: '73396128854a4c6ab3723a549225ad7b',
    anchor: 'bergger-pancro400-ref-ad7b',
    title: 'BERGGER Pancro400',
    subtitle: '120',
    summary: '同为酒红色外盒，这一件更长。左右盒翼都把 120 写进灰色横带。',
    notes: [['盒上标识', 'BERGGER 横向分色字标', '外盒字标']],
  },
  {
    index: 129,
    id: 'bf1734a1ea48495d92afb7d03bdf0030',
    anchor: 'foma-fomapan-classic-100-ref-0030',
    title: 'FOMA Fomapan Classic 100',
    subtitle: '135-36',
    summary: '深蓝色的盒面上，一条黄色竖带把 CLASSIC 和 100/36-135 连在一起。',
    notes: [['盒上标识', 'Foma 圆形手写字标', '外盒字标']],
  },
  {
    index: 133,
    id: 'a0786cc1bc884f66bbb84118d55665ad',
    anchor: 'foma-fomapan-classic-100-ref-65ad',
    title: 'FOMA Fomapan Classic 100',
    subtitle: '120',
    summary: '蓝黄盒端并排印着 100 和 120，盒面还带有小写的 profi line。',
    notes: [
      ['盒上标识', 'Foma 圆形手写字标', '外盒字标'],
      [
        '画幅与张数',
        '同一卷 120 片，盒上分列 6×9 拍 8 张、6×6 拍 12 张、6×4.5 拍 16 张。',
        '条码下方',
      ],
    ],
  },
  {
    index: 135,
    id: '0417faf4f5be42538db49741140bc671',
    anchor: 'kodak-tri-x-400-ref-c671',
    title: 'Kodak Tri-X 400',
    subtitle: '135-36',
    summary:
      '绿底白字的 400 TX 横跨盒面。翻到背面，条码旁印着 09/2026 和 2191。',
    notes: [
      ['订货号', 'CAT 866 7073', '盒底条码旁'],
      ['版面线索', '绿底白字的 400 TX，条码旁有 2191。', '正面与底面'],
    ],
    model: 'triX',
  },
  {
    index: 200,
    id: '5bdddffe29bd464cab4630d85485cf9c',
    anchor: 'kodak-portra-400-ref-cf9c',
    title: 'Kodak Portra 400',
    subtitle: '135-36 × 5',
    summary: '紫色渐变上有一颗红白色的 NEW! 爆炸星。两侧都印着 Pro-Pack。',
    notes: [
      ['订货号', 'CAT 603 1678', '底边右下角'],
      ['盒上标注', 'ISO 400 · 24 × 36 mm · C-41', '盒底参数栏'],
    ],
    model: 'portra',
  },
  {
    index: 202,
    id: '271054727291471392db72d5556f2ff8',
    anchor: 'fujifilm-fujicolor-c200-ref-2ff8',
    title: 'FUJIFILM Fujicolor C200',
    subtitle: '35 mm · 36 张',
    summary:
      '富士把 C200 写在洋红色小块里。一边是彩虹色斜线，一边是 36 张标记。',
    notes: [
      [
        '盒上标注',
        'ISO 200/24° · 24 × 36 mm · CN-16、C-41',
        '上方条码旁的白框',
      ],
    ],
    model: 'fuji',
  },
  {
    index: 220,
    id: 'b290e4b860364420924596fc3330a0de',
    anchor: 'fujifilm-fujicolor-c200-ref-a0de',
    title: 'FUJIFILM Fujicolor C200',
    subtitle: '35 mm · 36 张 × 2',
    summary:
      '这只双卷挂盒把产地和组合包装方分成了两行，分别指向日本和澳大利亚。',
    notes: [
      [
        '包装方',
        '日本制造，另列 FUJIFILM Australia Pty Ltd 为组合包装方。',
        '左侧 Made in Japan 及 Bundled and packaged by',
      ],
      ['盒上标注', 'ISO 200/24° · CN-16、C-41', '左侧白框'],
    ],
    model: 'fuji',
  },
  {
    index: 244,
    id: '282ef0c08f374148afc8a5efaf5b8b1c',
    anchor: 'kodak-portra-400-ref-8b1c',
    title: 'Kodak Portra 400',
    subtitle: '135-36 × 5',
    summary: '两侧盒翼都写着 Pro-Pack，紫色渐变的中央只印 PORTRA 400。',
    notes: [
      ['盒上标识', 'Kodak Professional 红黑字标', '外盒字标'],
      ['订货号', 'CAT 603 1678', '底边右下角'],
      ['盒上标注', 'ISO 400 · 24 × 36 mm · C-41', '盒底参数栏'],
    ],
    model: 'portra',
  },
  {
    index: 245,
    id: '848f67976c48465a8c245ba2a4d0c869',
    anchor: 'kodak-portra-400-ref-c869',
    title: 'Kodak Portra 400',
    subtitle: '135-36 × 5',
    summary: '紫蓝色直条上写着 Portra 400，右上方的深色圆角条内标出 135-36。',
    notes: [
      ['订货号', 'CAT 603 1678', '顶部条码旁'],
      ['盒上标注', 'ISO 400 · 24 × 36 mm · C-41', '上方蓝色横带'],
    ],
    model: 'portra',
  },
  {
    index: 246,
    id: '12ee41c6f8fe493fbda516802e039f18',
    anchor: 'kodak-portra-400-ref-9f18',
    title: 'Kodak Portra 400',
    subtitle: '120 × 5',
    summary:
      '紫色渐变的左上角写着 120。横着读完片名，再把盒翼转过来，能找到 5 和 120。',
    notes: [
      ['盒上标识', 'Kodak Professional 红黑字标', '外盒字标'],
      ['订货号', 'CAT 833 1506', '右下角黄底黑字'],
    ],
    model: 'portra',
  },
  {
    index: 258,
    id: '201ce1e1831a483ab7fd569cc50e7cd1',
    anchor: 'rollei-rpx-100-ref-7cd1',
    title: 'Rollei RPX 100',
    subtitle: '135-36',
    summary: '黑底绿字的 135-36 外盒，侧翼另印了一列西里尔文字。',
    notes: [['盒上标识', 'Rollei 灰色连写字标', '外盒字标']],
  },
  {
    index: 267,
    id: '2f575e07049946ea981e1d53eb4ee155',
    anchor: 'konica-centuria-200-ref-e155',
    title: 'Konica Centuria 200',
    subtitle: '135-24',
    summary:
      '蓝盒上的白色 Konica 旁边是一把彩色小扇。盒端把 200 和 135-24 分开标出。',
    notes: [['盒上标识', '彩色扇形与 Konica 白字', '外盒字标']],
  },
  {
    index: 277,
    id: '9bf3702e732a42adb54727a565645cda',
    anchor: 'fujifilm-fp-100c-ref-5cda',
    title: 'FUJIFILM FP-100C',
    subtitle: '撕拉片 · 10 张',
    summary:
      '绿色盒上的红色长方块里，最后一个字母 C 特意换成黄色。左侧还有一幅剥离相纸的手势图。',
    notes: [
      ['照片尺寸', '盒面标注 8.5 × 10.8 cm，另印 DAYLIGHT。', '红黑条带下方'],
    ],
  },
  {
    index: 329,
    id: '81e8726a7d3b45beb1f1bd6c1cbc2f14',
    anchor: 'agfa-agfacolor-vista-ref-2f14',
    title: 'AGFA AgfaColor Vista 200',
    subtitle: '110 · 24 张',
    summary:
      '一只细长的红盒，正面写着 POCKET。翻盖处的 110 说明它属于口袋相机的规格。',
    notes: [['盒上标识', 'AGFA 黑字与红菱形', '外盒字标']],
  },
  {
    index: 366,
    id: 'df238026e7c84a89961248cec20737c7',
    anchor: 'harman-phoenix-ii-ref-37c7',
    title: 'HARMAN Phoenix II 200 · 凤凰',
    subtitle: '120',
    summary: '蓝色长盒上同时印着「凤凰」与 PHOENIX，右端把 120 标在中文名下。',
    notes: [
      ['盒上标注', 'ISO 200 · C41 彩色胶片 · 编号 FF4205/1', '左端与背面白框'],
    ],
  },
  {
    index: 367,
    id: '1989020e64ed45108cb6e45a389641d4',
    anchor: 'harman-phoenix-ii-ref-41d4',
    title: 'HARMAN Phoenix II 200 · 凤凰',
    subtitle: '135-36',
    summary:
      '盒面左侧画了一只暗盒，旁边是 135 和 36，右侧是中文「凤凰」和两道白色笔画。',
    notes: [
      ['盒上标注', 'ISO 200 · C41 彩色胶片 · 编号 F4213/1', '左端与背面白框'],
    ],
  },
  {
    index: 381,
    id: '4f8758001bd74040b9e5a4bc6506c143',
    anchor:
      'kodak-kodachrome-40-movie-film-type-a-for-post-process-sound-striping-ref-c143',
    title: 'Kodak Kodachrome 40 Type A · PS',
    subtitle: 'Super 8 · 15 m',
    summary:
      '电影胶片盒上印了醒目的 PS。展开另一面，可以看到冲洗和加磁条的费用都包含在售价里。',
    notes: [
      [
        '电影片盒',
        'TYPE A · PS · KMA 464 P，PS 指冲洗后加磁条。',
        '盒面白带与下边缘',
      ],
    ],
  },
  {
    index: 402,
    id: 'edb6848680f443f2a73b70b13c028adf',
    anchor: 'adox-chs-100-ii-ref-8adf',
    title: 'ADOX CHS 100 II',
    subtitle: '135-36',
    summary:
      '暖色条纹从盒盖延伸到 ADOX 双圆标。这只 CHS 100 II 盒上标的是 135-36。',
    notes: [['盒上标识', '双圆外框及 ADOX 字标', '外盒字标']],
  },
  {
    index: 473,
    id: 'c6cdb442b65a4e83ac71331c8fffe6f8',
    anchor: 'lucky-c200-ref-e6f8',
    title: 'Lucky C200',
    subtitle: '120',
    summary:
      '黄色椭圆里的 120 比绿色的 200 小得多。白色盒翼上，一边印中文「乐凯」，另一边印 LUCKY。',
    notes: [
      ['盒上标识', '乐凯红色中文标识', '外盒字标'],
      ['档案品名', '档案写 C200，正面大字为 200。', '正面及 FPA product'],
      [
        '盒上标注',
        '日光型 · ISO 200/24° · C-41。Q/GF 07-2025 为执行标准号。',
        '条码左侧',
      ],
    ],
  },
  {
    index: 474,
    id: '0fbc7c70fa9c46f3bf4365afed4015b5',
    anchor: 'lucky-shd400-ref-15b5',
    title: 'Lucky SHD 400',
    subtitle: '120',
    summary: '灰、白、黑三色之间，绿色的 SHD 400 右边紧跟着 120。',
    notes: [['盒上标识', '红色图形与 LUCKY', '外盒字标']],
  },
  {
    index: 479,
    id: '4986ebbbced349e880b7dd92d9649c6c',
    anchor: 'lucky-c200-ref-9c6c',
    title: 'Lucky 200 · 真情 真色彩',
    subtitle: '135-36',
    summary:
      '银色一角印着「真情 真色彩」。翻到另一面，绿字 200 前有一道彩虹，顶端是一颗白色的星。',
    notes: [
      [
        '档案品名',
        '档案列为 C200，盒内说明书题为「乐凯200彩色胶卷使用说明书」。',
        '00479_001 标题及 FPA product',
      ],
      ['标称感光度', 'ISO 200/24°', '条码右侧'],
      [
        '盒内天气表',
        '1/250 秒。五栏光圈依次为 f/16、11、5.6、4、2.8。',
        '00479_001 中文表格及上方快门速度',
      ],
      ['光源类型', '日光型', '条码右侧'],
      ['冲洗标记', 'C-41', '条码右侧'],
      ['执行标准号', 'Q/GF 07-2025', '条码右侧第一行'],
      [
        '产地署名',
        '乐凯胶片股份有限公司，河北省保定市乐凯南大街6号。',
        '00479_001 下方生产商与生产地',
      ],
    ],
  },
  {
    index: 489,
    id: 'e7fb9bd0f50c401dbf51f7c858167d4b',
    anchor: 'kodak-gold-200-ref-7d4b',
    title: 'Kodak Gold 200',
    subtitle: '135-36',
    summary:
      '黄底红 K 下面是一条黑带，紫色细线一直延伸到 200。上方将 135 与 36 上下排列。',
    notes: [
      ['盒上标识', '黄色底红色 K 图形', '外盒字标'],
      ['订货号', 'CAT 751 8251', '底面条码旁'],
      ['盒上标注', '35 mm · ISO 200 · C-41', '底面参数栏'],
    ],
    model: 'gold135',
  },
  {
    index: 504,
    id: 'cfbdda5effec496ca0d9d91d29d65437',
    anchor: 'orwo-np22-ref-5437',
    title: 'ORWO NP 22',
    subtitle: '135-36',
    summary:
      'OR 和 WO 分成两排，与盒上的 NP 22 分列。胶卷规格和感光度则分别标作 135-36 和 ISO 125。',
    notes: [['盒上标识', 'OR 与 WO 上下叠排', '外盒字标']],
  },
  {
    index: 509,
    id: '0e7da8b53783476da740ee07ca9a3e0b',
    anchor: 'kodak-gold-200-ref-3e0b',
    title: 'Kodak Gold 200',
    subtitle: '120 × 5',
    summary:
      '黑色横带上写着白色的 GOLD 和 200。上方的 120 下还多了一行 5 ROLLS。',
    notes: [
      ['包装文字', 'KODAK GOLD · COLOR NEGATIVE FILM · 200', '正面黑色横带'],
    ],
    model: 'gold120',
  },
  {
    index: 514,
    id: 'a8aa315de3e54a68ae03d37f80d278b7',
    anchor: 'ferrania-solaris-fg-plus-ref-78b7',
    title: 'Ferrania Solaris FG Plus 800',
    subtitle: '35 mm 36 张',
    summary:
      '深蓝色外盒上，最显眼的是 Solaris。要找 Ferrania，得读旁边一行更小的白字。',
    notes: [['盒上标识', 'Ferrania Technologies 白字', '外盒字标']],
  },
  {
    index: 520,
    id: '178660bdc2f841308698aacd5acacba7',
    anchor: 'kodak-tri-x-400-ref-cba7',
    title: 'Kodak Tri-X 400',
    subtitle: '135-36',
    summary: '黄底绿字的 400TX 下方有一条深绿窄边，日期旁紧跟着数字 2191。',
    notes: [
      ['订货号', 'CAT 866 7073', '背面参数栏'],
      ['版面线索', '黄底绿字的 400TX，日期旁有 2191。', '正面与底面'],
    ],
    model: 'triX',
  },
  {
    index: 521,
    id: '7bd1d8f74bd641ea8de78dcaaa7e7145',
    anchor: 'kodak-tri-x-400-ref-7145',
    title: 'Kodak Tri-X 400',
    subtitle: '135-24',
    summary:
      '两侧绿色窄边上都是 135-24，翻到背面还能找到 24 EXP 和 24 × 36 mm。',
    notes: [
      ['订货号', 'CAT 159 0652', '背面参数栏'],
      ['盒上标注', 'ISO 400 · 24 EXP · 24 × 36 mm', '背面参数栏'],
    ],
    model: 'triX',
  },
  {
    index: 528,
    id: 'b41fb584f713486eb5a5da2fe16e4d17',
    anchor: 'efke-kb-25-ref-4d17',
    title: 'efke KB 25',
    subtitle: '135-36',
    summary: '灰绿色盒面写着 KB 25，另一处的 135/36 给出了胶卷规格和张数。',
    notes: [['盒上标识', 'efke 小写描边字标', '外盒字标']],
  },
  {
    index: 546,
    id: 'e8e8fbafc8a64a19ad483dc1d7e3442d',
    anchor: 'kodak-gold-200-ref-442d',
    title: 'Kodak Gold 200',
    subtitle: '135-36',
    summary: 'GOLD 下方刷过一道彩虹。盒盖印着太阳和云，挂孔旁还有奥运五环。',
    notes: [['包装文字', 'GB 135-36 · ISO 200/24° · C-41', '背面参数栏']],
    model: 'gold135',
  },
  {
    index: 549,
    id: 'f9c71bea8e0942ceab31c4f97ea6d3df',
    anchor: 'lomography-berlin-ref-d3df',
    title: 'Lomography Berlin 400 Kino',
    subtitle: '35 mm 36 张',
    summary:
      '黑白人像旁边是一张列车照片。把红白色挂盒摊开，右边的生产月和到期月各占一行。',
    notes: [
      ['盒上标识', '倾斜细框 lomography 字标', '外盒字标'],
      ['生产月', '2025-04', '右侧 prod.date 一行'],
    ],
  },
  {
    index: 550,
    id: '417dc63303e24ed58b36a4fbe55ab0cc',
    anchor: 'lucky-c200-ref-b0cc',
    title: 'Lucky C200',
    subtitle: '135-36',
    summary: '乐凯和 LUCKY 上下叠排，黄色斜纹延伸到两侧的 135、36 和 DX 标记。',
    notes: [
      ['盒上标识', '乐凯与 LUCKY 上下组合', '外盒字标'],
      ['档案品名', '档案写 C200，正面大字为 200。', '正面及 FPA product'],
      [
        '盒上标注',
        '日光型 · ISO 200/24° · C-41。Q/GF 07-2025 为执行标准号。',
        '条码右侧',
      ],
    ],
  },
  {
    index: 554,
    id: '5f2a25eea5ed4846862cce7ae96c2585',
    anchor: 'fujifilm-fujicolor-c200-ref-2585',
    title: 'FUJIFILM Fujicolor C200',
    subtitle: '35 mm · 24 张 × 3',
    summary:
      '三行 C200 小盒图案排在一起。右侧的 3 × 24 和挂孔旁的 24 × 3 都能用来核对装量。',
    notes: [
      [
        '装量冲突',
        '盒上两处写明三卷装，每卷 24 张。档案却记作 Multi-Pack-5，此处采用盒面数字。',
        '右栏与挂孔旁及 FPA item_subtype',
      ],
      ['盒上标注', 'ISO 200/24° · CN-16、C-41', '右栏参数框'],
    ],
    model: 'fuji24',
  },
  {
    index: 560,
    id: '698e4d8dc2ef4a5d8ea7c8d0e0d9f727',
    anchor: 'lucky-c200-ref-f727',
    title: 'Lucky 彩韵 200',
    subtitle: '135-36',
    summary:
      '「彩韵」两个字斜跨彩条。打开红盒，五格天气从晴天的海边或雪景一直排到阴天乌云。',
    notes: [
      [
        '档案品名',
        '档案列为 C200，盒内说明书写的是「乐凯彩韵200」。',
        '00560_001 标题及 FPA product',
      ],
      ['标称感光度', 'ISO 200/24°', '00560_001 表格上方'],
      [
        '盒内天气表',
        '1/250 秒。光圈从 f/16、11 直接跳到 5.6，再到 4 和 2.8。',
        '00560_001 中文表格及上方快门速度',
      ],
      [
        '表格适用时段',
        '春秋两季，从日出后两小时到日落前两小时。',
        '00560_001 表格下第一段',
      ],
      ['盒上条码', '6935011610198', '日期左侧条码'],
      ['冲洗标记', 'C-41、C-41RA', '00560_001 冲洗加工栏'],
      ['执行标准号', 'Q/GF 01.1', '00560_001 注意事项下方'],
    ],
  },
  {
    index: 591,
    id: '1db6d025cc904e11858f76ce0053de21',
    anchor: 'polaroid-tz-artistic-fade-to-black-ref-de21',
    title: 'Polaroid TZ Artistic Fade to Black',
    subtitle: '即影即有 · 8 张',
    summary:
      '正面是五条鲜艳的横线，另一面通体漆黑。借着压印的阴影，才读得清片名。',
    notes: [
      [
        '两面字样',
        '外侧用黑白渐变条写出 Fade to black，黑色一面在同心圆下压出片名。',
        '右下角及 00591_001 下边缘',
      ],
    ],
  },
  {
    index: 635,
    id: '8dfb0a6557b34a5fad8d96d4498e7feb',
    anchor: 'lucky-shd-100-ref-7feb',
    title: 'Lucky SHD 100 新一代 · 冬运会',
    subtitle: '135-36',
    summary:
      '滑行的吉祥物胸前写着 2003，指向第十届冬季运动会。盒底的 2008 年 5 月标在有效期旁。',
    notes: [['盒上标识', '红色图形与乐凯黑字', '外盒字标']],
  },
  {
    index: 636,
    id: 'a3557cdb2ef942a9809d9c4360bf23f6',
    anchor: 'lucky-shd-100-new-generation-ref-23f6',
    title: 'Lucky SHD 100 New Generation',
    subtitle: '135-36',
    summary:
      '灰白斜纹上有醒目的 LUCKY，旁边标着 NEW 和 DX。展开盒子，内侧还能读到英文全称。',
    notes: [['盒上标识', '红色图形与 LUCKY 黑字', '外盒字标']],
  },
  {
    index: 641,
    id: '2510bd0dd10940e0888b722ec00de0a7',
    anchor: 'lucky-super-new-200-ref-e0a7',
    title: 'Lucky Super New 200',
    subtitle: '135-36',
    summary:
      '红黄斜带上，蓝色的 200 夹在 Super 和 New 之间。盒内是全英文说明，最下方留着保定的地址。',
    notes: [
      ['盒内品名', 'Lucky Super New 200', '00641_001 英文说明书标题'],
      ['标称感光度', 'ISO 200/24°', '00641_001 表格上方'],
      [
        '盒内天气表',
        '1/250 秒。五栏光圈依次为 f/16、11、5.6、4、2.8。',
        '00641_001 英文表格及上方快门速度',
      ],
      [
        '表格适用时段',
        '春秋两季，从日出后两小时到日落前两小时。',
        '00641_001 表格下第一段',
      ],
      ['盒上条码', '6935011610075', '日期左侧条码'],
      ['光源类型', '日光型（DAYLIGHT）', '日期旁参数栏'],
      ['冲洗标记', 'C-41', '日期旁参数栏'],
      [
        '厂址',
        '河北省保定市乐凯南大街6号，邮编 071054。',
        '00641_001 底部英文地址',
      ],
    ],
  },
  {
    index: 647,
    id: '4064ecb41a56469a8c8aebb32e7dd9af',
    anchor: 'kodak-tri-x-ref-d9af',
    title: 'Kodak Tri-X · TX 135',
    subtitle: 'TX 135 · 36 张',
    summary:
      '黄绿盒的片名写作 TRI-X，盒端标出 TX 135。折页把日光与钨丝灯分开，给出两档历史曝光指数。',
    notes: [
      [
        '历史曝光指数',
        '说明书分别列日光 EI 200、钨丝灯 EI 160。仅供辨识这件旧包装。',
        '00647_002 英文栏 Exposure Indexes',
      ],
      ['产地标注', 'Made in France', '外盒中部右侧'],
    ],
    model: 'triOld',
  },
  {
    index: 648,
    id: '711fdcd259474949990498f964f443c0',
    anchor: 'fujifilm-nexia-a200-ref-43c0',
    title: 'FUJIFILM Nexia A200',
    subtitle: 'APS · 24 mm · 25 张',
    summary:
      '绿色外盒上，24 后面是 mm，25 后面是 EXP。两个相近的数字分别表示片宽和张数。',
    notes: [['系统标识', 'ADVANCED PHOTO SYSTEM · 24 mm Film', '左面和中央']],
  },
  {
    index: 649,
    id: '31931d00c51447a8a625da94ce34795c',
    anchor: 'kodak-gold-200-ref-795c',
    title: 'Kodak Gold 200',
    subtitle: '35 mm 24 张',
    summary:
      '黄色盒面配洋红色宽带。盒端把 24 EXP 写在 200 上面，底面另有冲洗期限。',
    notes: [
      ['盒上标识', 'Kodak 红色字标', '外盒字标'],
      ['订货号', 'CAT 603 3955', '底面条码旁'],
      ['盒上标注', '35 mm · ISO 200 · C-41', '底面参数栏'],
    ],
    model: 'gold135',
  },
  {
    index: 662,
    id: 'bd9d52c15a7b4d49b87ce856282cf4af',
    anchor: 'kodak-portra-400-ref-f4af',
    title: 'Kodak Portra 400',
    subtitle: '120 × 5',
    summary:
      '紫黄盒的下方还留着一张条码贴纸，上面用英文写出 120 卷片与五卷装。',
    notes: [['订货号', 'CAT 833 1506', '上半部分右下角']],
    model: 'portra',
  },
  {
    index: 673,
    id: '0bd454e6225a4c5799d36e51135208f0',
    anchor: 'orwo-orwo-color-pc7-ref-08f0',
    title: 'ORWO Color PC 7',
    subtitle: '35 mm',
    summary:
      '蓝、白、红三段纸标上写着 PC 7 和 35 mm。金属罐盖只留下两排凸起的字母。',
    notes: [
      ['标签', 'FILMFABRIK WOLFEN · COLOR-POSITIV-FILM', '纸标上方与红色横带'],
      ['罐盖', 'OR 在上，WO 在下。', '00673_001 金属盖中央'],
    ],
  },
  {
    index: 674,
    id: '96dd905b730e446fbe34b5daef15ac3c',
    anchor: 'kodak-no3-special-kodak-autographic-film-ref-ac3c',
    title: 'Kodak No. 3 Special · Autographic Film',
    subtitle: '118 · 两张试用卷',
    summary:
      '原来印着四张的盒子上，斜贴了一道强调两张的纸条。这一卷是随相机提供的试写样本。',
    notes: [
      [
        '张数冲突',
        '盒底原印四张，档案也记为四张。斜贴纸和说明书第 7 条都指向两张试写卷。',
        '斜贴纸、00674_001 左栏第 7 条及 FPA quantity',
      ],
    ],
  },
  {
    index: 690,
    id: 'cd7927f99b904e108562dd8d7cb7a71c',
    anchor: 'lucky-luckycolor-br100-ref-a71c',
    title: 'Lucky LuckyColor BR100',
    subtitle: '135-24',
    summary:
      '红白外盒把 BR100、135-24 和 DX 印在一起。盒背的小字把产地指向保定。',
    notes: [
      ['盒上标注', '日光型 · ISO 100/21° · C-41 · 乳剂号 71', '白色背面参数栏'],
      [
        '折页归属待核',
        '外盒写 BR100，同组折页题为「乐凯彩色胶卷（II 型）」。两者是否原配仍待核实。',
        '00690_001 中文标题与 00690_000 盒面',
      ],
    ],
  },
  {
    index: 704,
    id: '64c1b1b53d274a4cbe3b3d41d9c7a02c',
    anchor: 'lucky-c400-ref-a02c',
    title: 'Lucky C400',
    subtitle: '135-36',
    summary:
      '彩虹从绿色的 400 上方划过。盒面只写数字，打开后，中英文说明书的标题都多了一个 C。',
    notes: [
      ['盒内品名', '乐凯 C400 · Lucky C400 Color Film', '00704_001 中英文标题'],
      ['标称感光度', 'ISO 400/27°', '00704_001 中英文表格上方'],
      [
        '盒内天气表',
        '1/500 秒。中英文两张表都列出 f/16、11、5.6、4、2.8。',
        '00704_001 中英文表格及上方快门速度',
      ],
      ['光源类型', '日光型', '条码右侧'],
      ['冲洗标记', 'C-41', '条码右侧'],
      ['执行标准号', 'Q/GF 10-2026', '00704_001 下方中英文标准栏'],
      [
        '产地署名',
        '乐凯胶片股份有限公司，河北省保定市乐凯南大街6号。',
        '00704_001 下方生产商与生产地',
      ],
    ],
  },
  {
    index: 764,
    id: '841394cdb38742a19c13d266a3c63661',
    anchor: 'kodak-tri-x-400-ref-3661',
    title: 'Kodak Tri-X 400',
    subtitle: '135-36',
    summary: '黑色横带衬着白色的 TRI-X 和 400，绿色底边另印 PROFESSIONAL。',
    notes: [
      ['订货号', 'CAT 751 8509', '底面条码旁'],
      ['盒上标注', '35 mm · ISO 400 · 24 × 36 mm', '底面参数栏'],
    ],
    model: 'triX',
  },
  {
    index: 791,
    id: '42a87df7b7af411488e419c49eaafaae',
    anchor: 'lucky-c200-ref-faae',
    title: 'Lucky C200 · 马年纪念版',
    subtitle: '135-36',
    summary:
      '红底上用金线勾出一匹马，鬃毛一直伸到盒边。马头旁的 C200 和盒内中英文说明书的写法相同。',
    notes: [
      ['盒内品名', '乐凯 C200 · Lucky C200 Color Film', '00791_001 中英文标题'],
      ['标称感光度', 'ISO 200/24°', '00791_001 中英文表格上方'],
      [
        '盒内天气表',
        '1/250 秒。中英文两张表都列出 f/16、11、5.6、4、2.8。',
        '00791_001 中英文表格及上方快门速度',
      ],
      [
        '纪念标识',
        'YEAR OF THE HORSE 指马年主题，生产日期另核。',
        '正面右上角及上方盒面',
      ],
      ['光源类型', '日光型', '条码右侧'],
      ['冲洗标记', 'C-41', '条码右侧'],
      ['执行标准号', 'Q/GF 07-2025', '00791_001 下方中英文标准栏'],
      [
        '产地署名',
        '乐凯胶片股份有限公司，河北省保定市乐凯南大街6号。',
        '00791_001 下方生产商与生产地',
      ],
    ],
  },
  {
    index: 800,
    id: '639397432d5341f799b029ab5cfc2bee',
    anchor: 'svema-foto-100-ref-2bee',
    title: 'Svema Foto 100',
    subtitle: '35 mm 36 张',
    summary:
      '黄色底、红色 100。同一只外盒上，可以同时看到拉丁字母和西里尔字母。',
    notes: [['盒上标识', 'Svema 拉丁字标', '外盒字标']],
  },
  {
    index: 835,
    id: '1974745503d74dcc9b73e13fb4a3a73a',
    anchor: 'fujifilm-fujichrome-velvia-50-ref-a73a',
    title: 'FUJIFILM Velvia 50',
    subtitle: '135-36',
    summary:
      '把绿色盒子摊开，可以依次读到 FUJIFILM、FUJICHROME、Velvia 50 和 RVP 50 135。',
    notes: [['盒上标识', 'FUJIFILM 黑字红色短划', '外盒字标']],
  },
]

export function readingPacks(scans) {
  return labels.map(({ anchor, notes, model, ...item }) => {
    const { author, expiry_date: expiry, brand: name } = scans.get(item.index)
    const brandId = name.toLowerCase()
    const scan = String(item.index).padStart(5, '0') + '_000'
    const locator = scan + ' · ' + author
    const facts = [
      {
        label: '包装规格',
        value: item.subtitle,
        locator: scan + ' · 盒面与档案规格',
      },
      ...notes.map(([label, value, area]) => ({
        label,
        value,
        locator: /^\d{5}_\d{3}/.test(area) ? area : scan + ' · ' + area,
      })),
    ]
    if (/^\d{4}(0[1-9]|1[0-2])$/.test(expiry))
      facts.push({
        label: '有效期（档案）',
        value: expiry.slice(0, 4) + '-' + expiry.slice(4),
        locator: scan + ' · FPA expiry_date',
      })
    const brand = brands.find((b) => b.id === brandId)
    return {
      ...item,
      brand: brandId,
      ...models[model],
      tags: [brand.title, item.subtitle],
      url: 'https://fp-archive.com/film_packaging/by_brand.html#' + anchor,
      locator,
      facts,
    }
  })
}
