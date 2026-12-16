// Manufacturer PDFs are archived as editions/<id>.pdf. Dates refer to the cited
// publication or notice, never to production or expiry of an individual roll.
export const editions = [
  {
    id: 'film-portra-400',
    title: 'KODAK PROFESSIONAL PORTRA 400',
    subtitle: '彩色负片 · E-4050 · 2025 年 1 月版',
    summary:
      '从影棚人像到光线多变的旅途，柯达把自然肤色和扫描放大列为这款彩负的长处。对照两版说明书，还能发现同名卷片的片基标注变了。',
    tags: ['彩色负片', 'ISO 400', '135', '120', '页片', 'C-41'],
    keywords: ['柯达', 'Kodak Portra 400', '35 mm', 'E-4050'],
    questions: [
      '单凭盒面上的 PORTRA 400，能确认这一卷对应哪一版片基记录吗？还需要批号和对应的厂方说明。',
    ],
    documents: [
      {
        id: 'doc-e4050',
        title: 'KODAK PROFESSIONAL PORTRA 400 Film',
        version: 'E-4050 · 2025-01',
        url: 'https://www.kodakprofessional.com/sites/default/files/2025-07/e4050.pdf',
        basis: 'Kodak Alaris 技术资料，按首页印刷版次定位。',
        sha256:
          '70b15171673c5d01505f58ace448995ad72acbe5e401d1966563a61ac0712838',
        pages: 4,
        checked_on: '2026-12-16',
      },
      {
        id: 'doc-e4050-2016',
        title: 'KODAK PROFESSIONAL PORTRA 400 Film',
        version: 'E-4050 · 2016-02',
        url: 'https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/e4050_portra_400.pdf',
        basis: 'Kodak Alaris 技术资料，旧版规格表保留各画幅的 Code 栏。',
        sha256:
          'e83ac6775d37832a4cb466892a3e1cf4c88917a6ee93384e59d6924b1cd97e3a',
        pages: 4,
        checked_on: '2026-12-16',
      },
      {
        id: 'doc-e4040',
        title:
          'KODAK PROFESSIONAL PORTRA 160NC, 160VC, 400NC, 400VC, and 800 Films',
        version: 'E-4040 · 2009-02',
        url: 'https://imaging.kodakalaris.com/sites/default/files/files/resources/KODAK-PROFESSIONAL-PORTRA160nc160vc400nv400vc800.pdf',
        basis: 'Eastman Kodak 历史技术资料，核对带 NC、VC 后缀的系列成员。',
        sha256:
          '31111e4997ae851e6391d283e6d98f4f1ef8c206abed765b94b55b6eae959839',
        pages: 14,
        checked_on: '2026-12-16',
      },
    ],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 400',
        source_ids: ['doc-e4050'],
        locator: '第 1 页 · Film Speed',
        conditions: ['日光或电子闪光灯，无滤镜'],
      },
      {
        label: '规格',
        value:
          '135、120 和页片。2025 年版把两种卷片的片基都列为 0.10 mm ESTAR，页片为 0.19 mm ESTAR。',
        source_ids: ['doc-e4050'],
        locator: '第 1 页 · Sizes Available · Size/Format 与 Base 栏',
        conditions: ['该版规格表，供应范围因地区而异'],
      },
      {
        label: '工艺',
        value: 'C-41 彩色负片冲洗',
        source_ids: ['doc-e4050'],
        locator: '第 2 页 · Processing',
        conditions: ['限 E-4050 所列 PORTRA 400'],
      },
      {
        label: '用途',
        value:
          '柯达举了人像、时装和户外抓拍的例子，尤其提到动作快、光线难控制的场合。',
        source_ids: ['doc-e4050'],
        locator: '第 1 页 · 首段及 Technology / Benefit 表',
        conditions: ['厂商对用途与成像特点的描述'],
      },
      {
        label: '对读旧版',
        value:
          '2016 年版把 135 和 120 都列作醋酸片基。135 厚 0.13 mm，代码 5056。120 厚 0.11 mm，代码 6056。',
        source_ids: ['doc-e4050-2016'],
        locator: '第 1 页 · Sizes Available · Code 与 Base 栏',
        conditions: ['仅说明两版文献的记载有别，换产时间和具体批次待核'],
      },
      {
        label: '同系列的 NC 和 VC',
        value:
          '2009 年的选片表把 400NC 和 400VC 分开列。前者主打自然色彩和低反差，后者强调鲜艳色彩和中等反差。',
        source_ids: ['doc-e4040'],
        locator:
          '第 1 页 · Try This KODAK PROFESSIONAL Film · 400NC、400VC 两行',
        conditions: ['这两款保留各自后缀，不能凭 400 数字合并型号'],
      },
      {
        label: '两张不同大小的照片，颗粒指数相同',
        value:
          '用 135 的 24×36 mm 底片晒 4×6 英寸照片，再用 120 的 6×6 cm 底片晒 8×10 英寸照片。两次放大倍率都是 4.4 倍，表中的印相颗粒指数也都是 37。',
        source_ids: ['doc-e4050'],
        locator: '第 3 页 · Print Grain Index · 135 和 120 两表',
        conditions: [
          '漫射光印相，标准观看距离 14 英寸。该指数只描述相纸上的颗粒感',
        ],
      },
    ],
  },
  {
    id: 'film-gold-200',
    title: 'KODAK GOLD 200',
    subtitle: '彩色负片 · 2016 年技术资料与 120 版公告',
    summary:
      '日光下的日常抓拍和室内闪光都在 Gold 200 的设计用途里。翻到中画幅版的公告，还能读到背纸和片基的变化。',
    tags: ['彩色负片', 'ISO 200', '135', '120', 'C-41'],
    keywords: ['柯达', 'Kodak Professional Gold 200', '35 mm', 'E-7022'],
    questions: [
      '旧盒上的 GB、代次或经销商名称能对应到哪批材料？需要当期的厂方编号表或批次说明。',
    ],
    documents: [
      {
        id: 'doc-e7022',
        title: 'KODAK GOLD 200 Film',
        version: 'E-7022 · 2016-02',
        url: 'https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/E7022_Gold_200.pdf',
        basis: 'Kodak Alaris 技术资料。第 3 页给出了 135 底片的印相范例。',
        sha256:
          '9f19012f258b5e61be9b043c554483f01d338d0a8aff28163cb4ef6d7ddbe7df',
        pages: 5,
        checked_on: '2026-12-16',
      },
      {
        id: 'doc-gold-120',
        title: 'Kodak Professional Gold 120 FAQs',
        version: '120 五卷装公告 · 文内订货日 2022-03-21',
        url: 'https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/Kodak%20Professional%20Gold%20120%20FAQs.pdf',
        basis: '柯达专业胶片官网产品问答，订货安排限美国和西欧。',
        sha256:
          'b3f558bc2d731f87b6d45850ec43e51f36c86c1da74d206a3ed81af27c46a905',
        pages: 1,
        checked_on: '2026-12-16',
      },
    ],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 200',
        source_ids: ['doc-e7022'],
        locator: '第 1 页 · Film Speed',
        conditions: ['日光或电子闪光灯，无滤镜'],
      },
      {
        label: '规格',
        value:
          '135 卷片。2016 年版用 24×36 mm 底片晒成 4×6 英寸照片，列出的印相颗粒指数为 44。',
        source_ids: ['doc-e7022'],
        locator: '第 3 页 · Image Structure · Print Grain Index 表',
        conditions: [
          '限该表的 135 范例，漫射光印相，放大 4.4 倍，观看距离 14 英寸',
        ],
      },
      {
        label: '工艺',
        value: 'C-41 彩色负片冲洗',
        source_ids: ['doc-e7022'],
        locator: '第 2 页 · Processing',
        conditions: ['限 2016 年版 E-7022 所述材料'],
      },
      {
        label: '用途',
        value:
          '面向日光或电子闪光灯下的日常拍摄。柯达强调色彩饱和度、细颗粒和锐度。',
        source_ids: ['doc-e7022'],
        locator: '第 1 页 · 首段及 Features / Benefits 表',
        conditions: ['厂商描述，实际成像还受拍摄和输出条件影响'],
      },
      {
        label: '中画幅版',
        value:
          '120 版采用五卷装，涂布在 3.94 mil 厚的 ESTAR 片基上。问答还提到，这款卷片也换用了改良的背纸。',
        source_ids: ['doc-gold-120'],
        locator: '第 1 页 · 第 1、2、4 问',
        conditions: [
          '仅适用于这次公告中的 120 产品，不能据此推断早期 120 或 135 版本',
        ],
      },
      {
        label: '地区订货日期',
        value:
          '厂方将美国和西欧经销渠道开始订购这款 120 五卷装的日期定在 2022 年 3 月 21 日。',
        source_ids: ['doc-gold-120'],
        locator: '第 1 页 · 最后一问',
        conditions: [
          '只记录订货安排，不能据此推算首产年份、单卷生产日期或有效期',
        ],
      },
    ],
  },
  {
    id: 'film-fujicolor-c200',
    title: 'FUJICOLOR C200',
    subtitle: '日光型彩色负片 · AF3-0249E · 生产编号 C74 起',
    summary:
      '只剩一条冲好的底片，怎样辨认这版 C200？富士在片边示意图旁列出了型号、代号和一组红绿线条。',
    tags: ['彩色负片', 'ISO 200', '135', 'CA24', 'C-41', 'CN-16'],
    keywords: ['富士', 'Fujifilm C200', 'Fuji C200', '35 mm', 'AF3-0249E'],
    questions: [
      '其他地区的 24 张装或只印 FUJICOLOR 200 的包装，能否对应这版片边？需要同卷底片或配套资料。',
    ],
    documents: [
      {
        id: 'doc-af3-0249e',
        title: 'FUJICOLOR C200 · Product Information Bulletin',
        version: 'AF3-0249E · 17.05-BX',
        url: 'https://asset.fujifilm.com/www/id/files/2020-11/9bbcb0825d811738a63b4144942a333b/films_c200_datasheet_01.pdf',
        basis: '富士胶片英文产品公报，版次见末页。规格与片边限于本版所列产品。',
        sha256:
          'fe9a94fb0adc8817e77156517ab8cfe60fe7ce1f6275cc223686db664d6f2629',
        pages: 6,
        checked_on: '2026-12-16',
      },
    ],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 200/24°',
        source_ids: ['doc-af3-0249e'],
        locator: '第 1 页 · §2 Speed',
        conditions: ['日光，无滤镜。钨丝灯加滤镜一栏另列有效感光度'],
      },
      {
        label: '规格',
        value:
          '135 卷片，36 张。规格表列出生产编号 C74 起，三醋酸纤维素片基厚 122 μm。',
        source_ids: ['doc-af3-0249e'],
        locator:
          '第 1 页 · §3 Film Sizes, Production Number, Base Material and Thickness',
        conditions: ['限该表所列规格，C74 是生产编号'],
      },
      {
        label: '工艺',
        value: '富士 CN-16、CN-16Q、CN-16FA、CN-16L、CN-16S 或 C-41',
        source_ids: ['doc-af3-0249e'],
        locator: '第 3 页 · §9 Processing',
        conditions: ['公报列出的适用工艺，具体流程需分开查阅'],
      },
      {
        label: '用途',
        value:
          '这款日光型彩负在日光或电子闪光下无需色彩补偿滤镜。公报提到自然肤色与放大时的细节表现。',
        source_ids: ['doc-af3-0249e'],
        locator: '第 1 页 · §1 Features and Uses',
        conditions: ['厂商描述，其他光源的条件另列'],
      },
      {
        label: '片边怎么看',
        value:
          '片边的型号标记为 200，代号为 CA24。沿一侧能看到一条绿色实线和两条红色虚线。',
        source_ids: ['doc-af3-0249e'],
        locator: '第 4 页 · §13 Edge Markings · 135 Size (36 Exp.)',
        conditions: ['CA24 为 Generation Number，需结合生产编号和片边整体核对'],
      },
      {
        label: '与 SUPERIA 200 的关系',
        value:
          '公报把 C200 的摄影与冲洗特性形容为接近当时的 SUPERIA 200，还提到可以沿用相同的扩印机设置。',
        source_ids: ['doc-af3-0249e'],
        locator: '第 3 页 · §9-2 与 §10 Printer Conditions',
        conditions: [
          '相近特性和共用扩印设置不足以证明乳剂相同，比较对象限公报所称的当时版本',
        ],
      },
    ],
  },
  {
    id: 'film-tri-x-400',
    title: 'KODAK PROFESSIONAL TRI-X 400',
    subtitle: '全色黑白负片 · 400TX · F-4017',
    summary:
      '同一份说明书里，400TX 和 320TXP 各有自己的规格。找到 400TX 那一栏，还能看到摄影师怎样为暗处或快速动作选择曝光指数。',
    tags: ['黑白负片', 'ISO 400', '400TX', '135', '120'],
    keywords: ['柯达', 'Kodak Tri-X 400', '35 mm', 'F-4017', '增感'],
    questions: [
      '标作 TX、TX400 或 SO-517 的目录行与本版 400TX 有何关系？还缺对应时期的厂方编号证据。',
    ],
    documents: [
      {
        id: 'doc-f4017',
        title: 'KODAK PROFESSIONAL TRI-X 320 and 400 Films',
        version: 'F-4017 · 2016-02',
        url: 'https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/f4017_TriX.pdf',
        basis: 'Kodak Alaris 技术资料，按 400TX 与 320TXP 的独立栏位核对。',
        sha256:
          '51d738f4f996c98716d153bab75e41d0359637a18ea49f9be52062652b0b27d2',
        pages: 9,
        checked_on: '2026-12-16',
      },
      {
        id: 'doc-kodak-lineup',
        title: 'Capture Joy, Create Memories with KODAK PROFESSIONAL FILM',
        version: '产品目录 · ©2023 Kodak Moments Division, Kodak Alaris Inc.',
        url: 'https://kodakprofessional.com/sites/default/files/files/resources/Kodak%20Catalogue%20-%20Final%20-%20High%20Res%20%28Print%29.pdf',
        basis: '柯达专业胶片产品目录，按第 2 页专业胶片表核对 ISO 和卷装。',
        sha256:
          '89df6f17cc525a0649d739507c7dd7391967190c6bed69b8f9034390402a4e3c',
        pages: 9,
        checked_on: '2026-12-16',
      },
    ],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 400',
        source_ids: ['doc-kodak-lineup'],
        locator: 'PDF 第 2 页 · Professional Films · TRI-X 400',
        conditions: ['按产品目录的 ISO 栏记录，增感曝光指数另列'],
      },
      {
        label: '规格',
        value: '135 卷片有 24 张和 36 张装，另列 120 卷片。',
        source_ids: ['doc-kodak-lineup'],
        locator: 'PDF 第 2 页 · Professional Films · TRI-X 400 · Film format',
        conditions: ['该版目录举例，未核当前供应'],
      },
      {
        label: '工艺',
        value:
          '黑白负片显影。400TX 的技术表按显影液和显影罐分栏，包括 D-76、XTOL 等。',
        source_ids: ['doc-f4017'],
        locator: '第 3 页 · TRI-X 400 Film / 400TX · Small Tank 与 Large Tank',
        conditions: ['工艺文献索引，仅供查阅'],
      },
      {
        label: '用途',
        value:
          '这种全色黑白片适合暗处或快速动作。说明书也提到需要兼顾景深和快门速度的场景。',
        source_ids: ['doc-f4017'],
        locator: '第 1 页 · 开头两段',
        conditions: ['厂商对 TRI-X 系列的用途描述'],
      },
      {
        label: '同页的两个编号',
        value:
          '这版手册将 400TX 对应到 TRI-X 400 的 135 和 120 卷片。另列的 320TXP 对应 TRI-X 320 页片。',
        source_ids: ['doc-f4017'],
        locator: '第 1 页 · TRI-X 400 Film (400TX) 与 TRI-X 320 Film (320TXP)',
        conditions: ['限 2016 年版的规格，其他时期的包装另核'],
      },
      {
        label: '增感曝光指数',
        value:
          '在 400TX 的增感表里，EI 1600 和 EI 3200 分别对应两档和三档增感。这里的 EI 是拍摄时选用的曝光指数。',
        source_ids: ['doc-f4017'],
        locator: '第 5 页 · TRI-X 400 Film / 400TX · Push Process 表头',
        conditions: [
          '仅作表头解读，具体条件随显影液和设备而变，部分组合标为不推荐。标称 ISO 仍单列',
        ],
      },
    ],
  },
  {
    id: 'film-lucky-br100',
    brand: 'lucky',
    title: '乐凯 BR100',
    subtitle: '日光型彩色负片 · 历史实物 · 135-24',
    summary:
      '这只红白盒上，三道彩线绕过 BR100 和 DX。1990 年，摄影记者张雅心在报纸上写起自己带着 BR100 去慕田峪长城试拍的经历。',
    tags: ['彩色负片', 'ISO 100', '135', '24 张', 'C-41'],
    keywords: ['乐凯', 'Lucky BR100', 'LuckyColor BR100', '35 mm', '保定'],
    questions: [
      '同组折页题为「乐凯彩色胶卷（II 型）」。张雅心在文中分别谈到 BR100 和早期的 2 型。折页与这只外盒是否原配仍待核对。',
    ],
    status: '实物及文献对读 · 限所列样本',
    version: 'BR100 · 135-24 · 以 #00690 外盒为准',
    source_ids: ['S005', 'ref-zou-2026', 'ref-zhang-1990'],
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 100/21°，日光型。',
        source_ids: ['S005'],
        locator: '00690_000 · 白色参数栏 DAYLIGHT 与 ISO 两行',
        conditions: ['按 BR100 外盒读数，折页的 II 型另核。'],
      },
      {
        label: '规格',
        value: '135 卷片，24 张。盒上另印有 24 × 36 mm 和 DX。',
        source_ids: ['S005'],
        locator: '00690_000 · 两侧 135-24、DX 及白色参数栏 24 EXP.',
        conditions: [
          '限此件外盒。乳剂号 71 和冲洗期限 95 12 分列，生产日期待核。',
        ],
      },
      {
        label: '工艺',
        value: '外盒标注 C-41。',
        source_ids: ['S005'],
        locator: '00690_000 · 白色参数栏 Process 一项',
        conditions: ['只引用 BR100 外盒所列工艺。'],
      },
      {
        label: '投产记录',
        version: '《科普时报》2026-02-13 · BR100 研发回顾',
        value:
          '《科普时报》回顾邹竞团队的研发经历时提到，乐凯 BR100 日光型彩色胶卷于 1989 年正式投产。',
        source_ids: ['ref-zou-2026'],
        locator: '《中国的色彩突围战》· 邹竞团队研发 BR100 及 1989 年投产段落',
        conditions: ['回顾文章所述的型号投产时间不能用来给单盒断代。'],
      },
      {
        label: '长城上的试拍',
        version: '《人民日报》1990-08-25 · 张雅心自述',
        value:
          '张雅心回忆，他在相同条件下分别用乐凯 BR100 和柯达彩卷拍了慕田峪长城，再把照片拿到鉴定会上供人辨认。',
        source_ids: ['ref-zhang-1990'],
        locator:
          '《人民日报》1990-08-25 第 2 版 · 张雅心《我心目中的国产彩卷》首三段',
        conditions: [
          '摄影记者的个人记录，文中未指明对照卷的型号或这次试拍的批次。',
        ],
      },
    ],
  },
  {
    id: 'film-lucky-c200',
    brand: 'lucky',
    title: '乐凯 C200',
    subtitle: '日光型彩色负片 · 中英文盒内说明 · 135-36',
    summary:
      '彩虹弧旁边印着 200，金色马头旁边印着 C200。把两只红盒都打开，中文说明书和英文说明书里的片名就对上了。',
    tags: ['彩色负片', 'ISO 200', '135', '36 张', 'C-41'],
    keywords: ['乐凯', 'Lucky C200', '35 mm', '马年', '保定'],
    questions: [
      '另有 120 卷装、内页题为「乐凯200」和印着「彩韵200」的盒子。它们与这两个 135 样本的关系，还需分别核对。',
    ],
    status: '实物及文献对读 · 限所列样本',
    version: 'C200 · 135-36 · #00550 彩虹盒与 #00791 马年盒',
    source_ids: ['S005', 'ref-lucky-back', 'ref-lucky-c400'],
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 200/24°，日光型。',
        source_ids: ['S005'],
        locator: '00550_000、00791_000 · 条码旁的日光型与 ISO 两行',
        conditions: ['两件外盒标注一致。'],
      },
      {
        label: '规格',
        value:
          '两件都是 135 卷片，36 张。盒端带 DX 字样，参数栏标出 24 × 36 mm。',
        source_ids: ['S005'],
        locator: '00550_000、00791_000 · 两侧盒端与条码旁的尺寸、张数',
        conditions: ['只描述这两件 135-36 包装，其他卷装另核。'],
      },
      {
        label: '工艺',
        value: '两件外盒均标注 C-41。',
        source_ids: ['S005'],
        locator: '00550_000、00791_000 · 条码旁 PROCESS 一行',
        conditions: ['限这两件 C200 的盒面标记。'],
      },
      {
        label: '打开盒子认片名',
        value:
          '彩虹盒正面写 200，马年纪念盒正面写 C200。两件盒内都印了「乐凯C200彩色胶卷使用说明书」，下方的执行标准号同为 Q/GF 07-2025。',
        source_ids: ['S005'],
        locator:
          '00550_000、00791_000 正面，00550_001、00791_001 中文标题与底部执行标准',
        conditions: [
          '标准号与生产日期分别记录，未据此认定两卷同批或乳剂相同。',
        ],
      },
      {
        label: '报道里的 C200',
        version: '2025 年上海展现场记录与 2026-08-04《中国航天报》回顾',
        value:
          '2025 年 7 月 17 日，乐凯在上海展会上重新发售 C200。次年《中国航天报》回顾了这款彩卷的市场反响。',
        source_ids: ['ref-lucky-back', 'ref-lucky-c400'],
        locator:
          '王乐天上海展现场报道首段，《中国航天报》2026-08-04 上海摄影器材展第 2 段',
        conditions: ['报道提及型号，没有指定这两件包装或某一批次。'],
      },
    ],
  },
  {
    id: 'film-lucky-c400',
    brand: 'lucky',
    title: '乐凯 C400',
    subtitle: '日光型彩色负片 · 中英文盒内说明 · 135-36',
    summary:
      '2026 年夏天，乐凯带着 C400 亮相上海摄影器材展。看这只红盒，最显眼的是绿色的 400。打开盒子，才在中英文标题里看到完整的型号。',
    tags: ['彩色负片', 'ISO 400', '135', '36 张', 'C-41'],
    keywords: ['乐凯', 'Lucky C400', '35 mm', '保定'],
    questions: [
      '报道记下了参展型号。档案收录的这一盒是否与展会上展示的包装同版，还需要现场实物或批次资料。',
    ],
    status: '实物及文献对读 · 限所列样本',
    version: 'C400 · 135-36 · #00704 外盒及中英文内页',
    source_ids: ['S005', 'ref-lucky-c400'],
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 400/27°，日光型。',
        source_ids: ['S005'],
        locator: '00704_000 · 条码旁的日光型与 ISO 两行',
        conditions: ['按此件外盒标注，感光度亦见盒内中英文说明。'],
      },
      {
        label: '规格',
        value: '135 卷片，36 张。盒端带 DX 字样，参数栏标出 24 × 36 mm。',
        source_ids: ['S005'],
        locator: '00704_000 · 两侧盒端与条码旁的尺寸、张数',
        conditions: ['只描述此件 135-36 包装。'],
      },
      {
        label: '工艺',
        value: '外盒标注 C-41。',
        source_ids: ['S005'],
        locator: '00704_000 · 条码旁 PROCESS 一行',
        conditions: ['限这件 C400 的盒面标记。'],
      },
      {
        label: '盒内署名',
        value:
          '盒内中文标题写着「乐凯C400彩色胶卷使用说明书」。最下方列出执行标准 Q/GF 10-2026 和生产地河北省保定市乐凯南大街6号。',
        source_ids: ['S005'],
        locator: '00704_001 · 中文标题、下方执行标准及生产地',
        conditions: ['执行标准号有年份，单卷生产年月另核。'],
      },
      {
        label: '上海展台',
        version: '《中国航天报》2026-08-04 · C400 参展报道',
        value:
          '2026 年 7 月 23 日，上海国际摄影器材和数码影像展览会在上海世博展览馆开幕。乐凯展出的新品中，有彩色胶卷 C400，也有黑白胶卷「影者100」。',
        source_ids: ['ref-lucky-c400'],
        locator:
          '《中国航天报》2026-08-04 · 《航天科技集团乐凯胶片新产品亮相 上海摄影器材展》第 1–2 段',
        conditions: [
          '日期指展会开幕，不能用来推断投产、开售或该卷的制造日期。',
        ],
      },
    ],
  },
  {
    id: 'film-gp3-127',
    brand: 'shanghai',
    title: '上海 GP3 100 · 127',
    subtitle: '黑白负片 · 127 卷片',
    summary:
      '127 是卷轴规格。拍方片或长方片，能在同一长度的胶片上排下不同数量的画面。',
    tags: ['黑白负片', '127', 'ISO 100'],
    keywords: [
      'SHANGHAI GP3',
      '上海剑诚',
      '上海 GP3',
      'Shanghai GP3 100',
      '4×4',
    ],
    questions: ['盒上的乳剂号 4101 是否对应页面所列版本，仍缺同批证明。'],
    source_ids: ['ref-gp3-127'],
    version: '上海剑诚 · 产品页核读于 2026-12-16',
    status: '厂商页面摘要 · 限该规格',
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 100/21°。',
        source_ids: ['ref-gp3-127'],
        locator: '剑诚 GP3 127 · 产品规格 ISO',
        conditions: ['仅按本款 127 页面记录。'],
      },
      {
        label: '规格',
        value: '原生 127 卷轴。',
        source_ids: ['ref-gp3-127'],
        locator: '剑诚 GP3 127 · 规格与第 5 问',
        conditions: ['使用 127 规格，不从 GP3 名称推定卷轴。'],
      },
      {
        label: '画幅与张数',
        value: '通常 4 × 4 cm 可拍 12 张，4 × 3 cm 可拍 16 张。',
        source_ids: ['ref-gp3-127'],
        locator: '剑诚 GP3 127 · 第 2 问',
        conditions: ['实际张数随相机而变。'],
      },
    ],
  },
  {
    id: 'film-gp3-220',
    brand: 'shanghai',
    title: '上海 GP3 100 · 220',
    subtitle: '黑白负片 · 220 卷片',
    summary:
      '长卷的纸留在开头和末尾。中段少了一层背纸，机身压片的设置也要相应改变。',
    tags: ['黑白负片', '220', 'ISO 100'],
    keywords: [
      'SHANGHAI GP3',
      '上海剑诚',
      '上海 GP3',
      'Shanghai GP3 100',
      '6×6',
    ],
    questions: [
      '目录把两种规格列在一行，配图能否对应到这款 220，仍需单独核实。',
    ],
    source_ids: ['ref-gp3-220'],
    version: '上海剑诚 · 产品页核读于 2026-12-16',
    status: '厂商页面摘要 · 限该规格',
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 100/21°。',
        source_ids: ['ref-gp3-220'],
        locator: '剑诚 GP3 220 · 产品规格 ISO',
        conditions: ['仅按本款 220 页面记录。'],
      },
      {
        label: '规格',
        value: '220 与 120 等宽，胶片约为两倍长。纸只接在卷首和卷尾。',
        source_ids: ['ref-gp3-220'],
        locator: '剑诚 GP3 220 · 第 1 问',
        conditions: ['只比较卷长和背纸。'],
      },
      {
        label: '相机与画幅',
        value: '需要支持 220 的相机，拍 6 × 6 cm 时约 24 张。',
        source_ids: ['ref-gp3-220'],
        locator: '剑诚 GP3 220 · 第 1–3 问',
        conditions: ['机背压片设置和实际张数依机型而定。'],
      },
    ],
  },
  {
    id: 'film-gp3-bw400',
    brand: 'shanghai',
    title: '上海 GP3 400 · 黑白',
    subtitle: '黑白负片 · 全色 · 135-36',
    summary:
      '看清型号旁的 Black & White。这卷全色黑白片的标称感光度、规格和张数，恰好都与另一卷彩片相同。',
    tags: ['黑白负片', '135', 'ISO 400', '36 张'],
    keywords: [
      'SHANGHAI GP3',
      '上海剑诚',
      '上海 GP3',
      'Shanghai GP3 400',
      '35 mm',
      'Pan Film',
    ],
    questions: ['厂商页面没有给出与目录照片逐批核对的依据。'],
    source_ids: ['ref-gp3-bw400'],
    version: '上海剑诚 · 产品页核读于 2026-12-16',
    status: '厂商页面摘要 · 限该规格',
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 400。',
        source_ids: ['ref-gp3-bw400'],
        locator: '剑诚 GP3 400 黑白 · 规格 ISO',
        conditions: ['限黑白款。'],
      },
      {
        label: '规格',
        value: '135 卷片，35 mm，36 张。',
        source_ids: ['ref-gp3-bw400'],
        locator: '剑诚 GP3 400 黑白 · 标题和规格',
        conditions: ['限该页面的 36 张装。'],
      },
      {
        label: '影像类型',
        value: '全色黑白负片。',
        source_ids: ['ref-gp3-bw400'],
        locator: '剑诚 GP3 400 黑白 · 第 1 问',
        conditions: ['不套用同名彩卷的冲洗工艺。'],
      },
    ],
  },
  {
    id: 'film-gp3-color',
    brand: 'shanghai',
    title: '上海 GP3 400 · 彩色',
    subtitle: '彩色负片 · 135-36',
    summary:
      '剑诚把这款彩卷列作 Shanghai GP3 400。下单选项里的货号随包装数量而变，规格栏始终写着 135。',
    tags: ['彩色负片', '135', 'ISO 400', '36 张', 'C-41'],
    keywords: [
      'SHANGHAI GP3',
      '上海剑诚',
      '上海 GP3',
      'Shanghai GP3 400',
      '35 mm',
    ],
    questions: ['产品地址里有 shenguang。与其他商品名和包装的关系仍待核。'],
    source_ids: ['ref-gp3-color'],
    version: '上海剑诚 · 产品页核读于 2026-12-16',
    status: '厂商页面摘要 · 限该规格',
    documents: [],
    facts: [
      {
        label: '标称感光度',
        value: 'ISO 400。',
        source_ids: ['ref-gp3-color'],
        locator: '剑诚 GP3 400 彩卷 · 规格 ISO',
        conditions: ['限彩色款。'],
      },
      {
        label: '规格',
        value: '135 卷片，35 mm，36 张。',
        source_ids: ['ref-gp3-color'],
        locator: '剑诚 GP3 400 彩卷 · 标题和规格',
        conditions: ['十卷装的货号尾数 136 不用于判断卷片规格。'],
      },
      {
        label: '工艺',
        value: '彩色负片，C-41。',
        source_ids: ['ref-gp3-color'],
        locator: '剑诚 GP3 400 彩卷 · 冲洗工艺栏',
        conditions: ['限页面列出的彩色负片。'],
      },
    ],
  },
  {
    id: 'film-ddh-negative',
    brand: 'daidaihong',
    title: 'Daidaihong 彩色电影负片',
    subtitle: '电影 · 代代红彩色负片 · 35 mm 原底样本',
    summary:
      '在中国电影资料馆的《狐狸打猎人》原底上，可以看到代代红用作摄影负片的实例。',
    tags: ['电影', '彩色负片', '35 mm'],
    keywords: ['代代红彩色电影负片', 'DDH', '保定', '化工部第一胶片厂'],
    questions: ['该片所用原底的具体片号、乳剂和片边字样尚未逐项确定。'],
    source_ids: ['C24'],
    version: 'Film Atlas · Chinese Color Film Stocks · 保定',
    status: '档案对读 · 历史材料',
    documents: [],
    facts: [
      {
        label: '材料沿革',
        value: 'Film Atlas 记载保定在 1971 年开始生产代代红水溶性彩色负片。',
        source_ids: ['C24'],
        locator: 'Film Atlas · Baoding，1971 年负片段',
        conditions: ['厂史和单件原底分开，另有后来的油溶性负片。'],
      },
      {
        label: '规格',
        value:
          '《狐狸打猎人》的 35 mm 彩色原底用代代红，产自化工部第一胶片厂。',
        source_ids: ['C24'],
        locator: 'Film Atlas · 首图与中国电影资料馆署名',
        conditions: ['限首图所示原底。'],
      },
      {
        label: '片边样本',
        value: '另有一段负片样本的片边写着「中国 DDH」。',
        source_ids: ['C24'],
        locator: 'Film Atlas · Edge markings',
        conditions: ['未认定是该动画原底的片边。'],
      },
    ],
  },
  {
    id: 'film-ddh-positive',
    brand: 'daidaihong',
    title: 'Daidaihong 彩色电影正片',
    subtitle: '电影 · 代代红彩色正片 · 印片材料',
    summary:
      '从中国电影博物馆的一张罐标，读到正片和安全片基。查片号还得区分水溶性与油溶性两个系列。',
    tags: ['电影', '彩色正片', '印片'],
    keywords: ['代代红彩色电影正片', 'DDH', '保定', '化工部第一胶片厂'],
    questions: ['1980 年罐标对应哪一种配方和宽度，仍需更多实物信息。'],
    source_ids: ['C24'],
    version: 'Film Atlas · Chinese Color Film Stocks · 保定',
    status: '档案对读 · 历史材料',
    documents: [],
    facts: [
      {
        label: '材料沿革',
        value:
          '保定 1966 年开始生产代代红水溶性彩色正片，1974 年开始生产油溶性正片。',
        source_ids: ['C24'],
        locator: 'Film Atlas · Baoding 正片段',
        conditions: ['年份为生产沿革，不能给具体罐装定型。'],
      },
      {
        label: '规格',
        value:
          '水溶性正片有 35 mm 的 5241、32 mm 的 2241、16 mm 的 6241 和 8.75 mm 的 7241。',
        source_ids: ['C24'],
        locator: 'Film Atlas · Baoding 水溶性正片宽度表述',
        conditions: ['限这组水溶性正片，不能仅凭号码跨厂认片。'],
      },
      {
        label: '罐标',
        value:
          '中国电影博物馆收藏的这张罐标来自 1980 年。代代红彩色正片使用安全片基，厂名为化工部第一胶片厂。',
        source_ids: ['C24'],
        locator: 'Film Atlas · 1980 年罐标图说及馆藏署名',
        conditions: ['罐标没有与具体影片的摄影原底绑定。'],
      },
    ],
  },
]
