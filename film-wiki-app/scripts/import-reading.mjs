// Text-only v3 projection of reviewed material. Called from the same article
// builder as v2. FPA numbers and CSV line numbers are local build locators only.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fpaCommit, packagingRows, visualEditorial } from './import-visual.mjs'
import { brandTerms } from '../src/catalog/search.ts'
import { editions } from './film-editions.mjs'
import { brands, readingPacks } from './reading-packs.mjs'

const portra = 'film-portra-400'
const gold = 'film-gold-200'
const c200 = 'film-fujicolor-c200'
const trix = 'film-tri-x-400'

// Numbered editorial notes are the sole source of the mobile body. Each row
// binds sources, reading destinations, locator and scope to a stable number.
// Numeric destinations denote a part-zero specimen, L-prefixed strings a CSV row.
const stories = {
  '01': [
    '公元与富士',
    ['S099', 'S001'],
    ['era', 'L1770'],
    '汕头市档案馆 · 感光材料工业，目录第 1770 行及 EracolorER100.jpg',
    '引进生产线不能证明该卷的生产日期、生产线或乳剂身份。',
  ],
  '02': [
    'Kodachrome 25',
    ['S005'],
    [35, 'kodak'],
    '#00035 · 000 外盒、003–004 回邮信封',
    '这盒含冲洗费，信封另留了贴邮票的位置。',
  ],
  '03': [
    'Ektachrome 与两座片场',
    ['S047', 'S048'],
    ['F011', 'W001', 'W002'],
    'ASC · Rév 的派对访谈与 Ryan 的里斯本、柏林段落',
    '《亢奋》的访谈未指定负冲药浴。《可怜的东西》使用 5294 系限量 35 mm 片。',
  ],
  '04': [
    '沃尔芬的商标',
    ['C09', 'S005'],
    ['orwo', 673, 504],
    '厂史第 2、11 页，#00673 罐盖与 #00504 外盒',
    '更换商标的年份不能用于给两件实物断代。',
  ],
  '05': [
    '乐凯 SHD 100',
    ['S005'],
    ['lucky', 635, 636],
    '#00635 冬运会外盒、#00636 英文外盒',
    '赛事年份与有效期各有用途，生产日期待核。',
  ],
  '06': [
    'HARMAN Phoenix',
    ['S005'],
    ['harman', 76, 110, 367, 366],
    '#00076、#00110、#00367、#00366 · 各取 001 盒内',
    '首次生产的范围限厂方盒内自述。',
  ],
  '07': [
    'Kentmere PAN 400',
    ['S005'],
    ['kentmere', 15, 58],
    '#00015、#00058 · 侧翼和条形码旁',
    '商标、社交账号和公司署名不能确定乳剂相同。',
  ],
  '08': [
    'APS 的取景框',
    ['S027', 'S005'],
    ['fujifilm', 648],
    '2005 富士手册印刷页 102–103，#00648 为实物例子',
    'APS 的照片比例选择与胶片上的画面分开看。',
  ],
  '09': [
    'VISION3 的背面',
    ['S059', 'S100'],
    ['F001', 'kodak'],
    'AHU 问答第 1–3 页，H-1-5207 第 1 页',
    '背面颜色不能单独鉴定未知分装卷。',
  ],
  10: [
    'HP5 Plus 的片边',
    ['doc-hp5', 'S027'],
    ['pdf-hp5', 'ilford', 16],
    'HP5 Plus 2018-11 第 1 页，富士手册印刷页 110 Roll Film 表',
    '片边编号与可拍张数分开，张数随画幅和相机而变。',
  ],
  11: [
    '2238 的档案用途',
    ['S037'],
    ['F010', 'kodak'],
    'TI2404 第 1–2 页 · 分色母版用途',
    '这是保存彩色画面的一种方式。',
  ],
  12: [
    'Aerochrome 与 Infra',
    ['S050', 'C14'],
    ['W004', 'kodak'],
    'Open Eye Gallery《Infra》展览说明，AS-57 第 1 页',
    '展览未指定 1443，勿与 AEROCOLOR IV 2460 混同。',
  ],
  13: [
    'Autographic 试用卷',
    ['S005'],
    [674, 'kodak'],
    '#00674 · 000 斜贴纸、001 左栏第 7 条及书写示例',
    '限随相机附送的双张试用卷，盒上日期是冲洗期限。',
  ],
  14: [
    '乐凯 BR100 盒内的四种文字',
    ['S005'],
    [690, 'lucky'],
    '#00690 · 001 中阿文及厂名、002 英俄文',
    '折页题为 II 型，与 BR100 外盒是否原配待核。',
  ],
  15: [
    'Polaroid GridFilm',
    ['S005', 'ref-macro5'],
    [31, 'polaroid'],
    '#00031 · 000 盒面与侧翼，Macro 5 SLR 第 8 页 GridFilm',
    '仅举这台相机一倍和两倍档的换算例子。',
  ],
  16: [
    'Tri-X 与 FP-100C',
    ['S005', 'S027'],
    [647, 277],
    '#00647 · 002 右上，富士手册印刷页 70–71，#00277 实物',
    '老折页的条件不适用于现代屏幕或 400TX。',
  ],
  17: [
    '保定代代红',
    ['C24'],
    [
      'story-14',
      'story-18',
      'daidaihong',
      'film-ddh-negative',
      'work-fox-1978',
    ],
    'Film Atlas · 首图说明、片边样本、保定厂史',
    '影片的原底和记有片边字样的样本分别举证，乐凯折页只对读厂名。',
  ],
  18: [
    '代代红正片的片号与宽度',
    ['C24', 'S001'],
    ['L2875', 'L4139', 'film-ddh-positive'],
    'Film Atlas · 保定水溶性正片，目录第 2875、4139 行',
    '四种宽度只指保定正片。其他厂牌仅片号重合。',
  ],
  19: [
    '两种电影声迹',
    ['C09', 'S005'],
    [381, 'agfa', 'kodak'],
    '沃尔芬厂史第 16 页，#00381 · 002 说明和 003 暗盒',
    '光学录音与冲后加磁条为独立例子。',
  ],
  20: [
    '《童梦失魂夜》',
    ['S055'],
    ['W006'],
    'Film Atlas · Noir en couleur，Lucas 试验及国际印片段落',
    '中间正片的具体片号尚未确定。',
  ],
  21: [
    '沃尔芬的夜晚',
    ['C09'],
    ['agfa', 'story-04', 'story-22'],
    '沃尔芬厂史第 7 页打孔工位图注、第 17 页生活设施',
    '同一厂址的不同阶段，不能据此给后来的包装断代。',
  ],
  22: [
    '爱克发迁厂',
    ['C09'],
    ['agfa'],
    '沃尔芬厂史第 3 页 · 选址与建设',
    '扩建、燃料和排水也影响了选址。',
  ],
  23: [
    'Fujicolor F-II 400',
    ['C23', 'ref-fii', 'S001'],
    ['fujifilm', 'L2607'],
    '日本国立科学博物馆 · 第 00193 号及量产实物，目录第 2607 行',
    '快门为等效曝光举例，目录的 DX 码不能给首发实物断代。',
  ],
  24: [
    '富士相纸的背印',
    ['S027'],
    ['fujifilm'],
    '富士手册印刷页 34 · Type PIII、Super Type PD',
    '背印只能提供相纸线索，拍摄介质另核。',
  ],
  25: [
    'PolaBlue 35mm',
    ['S005'],
    [19, 'polaroid'],
    '#00019 · 000 议程示例，001 翻拍说明',
    '只描述这款负像幻灯片。',
  ],
  26: [
    'Fade to Black',
    ['S005', 'ref-fade'],
    [591, 'polaroid'],
    '#00591 内外，Popular Photography · Horaczek 的使用回忆',
    '包装与作者拍摄的批次分别举证，不推断统一消失时长。',
  ],
  27: [
    '地球资源摄影',
    ['S041'],
    [],
    'NASA-CR-141555 · Perry 的作者单位和摘要',
    '实验室测试记录未指定某次飞行任务。',
  ],
  28: [
    '伊尔福核研究乳剂',
    ['C19'],
    ['ilford'],
    'ILFORD Nuclear Emulsions 第 1–2 页 · K0 与 K2',
    '粒子和乳剂都不同，不作感光度比较。',
  ],
  29: [
    'Portra 400 的放大倍率',
    ['doc-e4050'],
    [portra],
    'E-4050 · 2025 年版第 3 页 Print Grain Index',
    '漫射光印相，观看距离 14 英寸。指数越高颗粒感越明显，不衡量扫描噪点。',
  ],
  30: [
    'Gold 200 的背纸',
    ['doc-gold-120'],
    [gold],
    'Gold 120 FAQs 第 1 页 · 第 1、4、5 问',
    '日期只指指定地区的订货安排。',
  ],
  31: [
    'Fujicolor C200 的片边',
    ['doc-af3-0249e'],
    [c200],
    'AF3-0249E 第 1、4 页 · §3 和 §13',
    '限 C74 起的 135-36 示例，24 张装另核。',
  ],
  32: [
    'Tri-X 400 的修版面',
    ['doc-f4017'],
    [trix],
    'F-4017 第 1 页 · 400TX 和 320TXP',
    '分别为 120 与页片，未推断 135。',
  ],
  33: [
    '汕头公元的印相纸',
    ['ref-era-lin', 'S001'],
    ['era', 'L1777', 'story-34'],
    '会讯第 40–41 页 · 涂布机与产品图，目录第 1777 行 EraPSS.jpg',
    'PSS 包装仅作图像对照。目录名称里的 45 未据盒面确认为感光度。',
  ],
  34: [
    '公元与韩志光',
    ['ref-han-bio'],
    ['era', 'work-han-2006', 'story-36'],
    '广东美术馆 · 韩志光年表 1949、1950、1953、1959 年',
    '摄影室为公元做样片，个人创作的用卷另核。',
  ],
  35: [
    '公元的试制与投产',
    ['S099', 'ref-era-museum', 'ref-era-lin'],
    ['era', 'story-01', 'story-33'],
    '市档案馆感光材料工业段、市政协木制感光仪及软片段，会讯第 41 页菲林车间',
    '按各来源的产品名称与试制、投产口径分读，不给单卷断代。',
    [
      '市档案馆及会讯有 1958 年批量生产的记载。市政协另记软片 1958 年试验成功、1961 年投产，产品范围能否对应仍待核。',
    ],
  ],
  36: [
    '韩志光《岁月苍生》',
    ['ref-han-bio', 'ref-han-exhibit'],
    ['era', 'work-han-2006'],
    '广东美术馆 · 年表 1970 年及展览前言末段',
    '展览与检验工作分开，馆方未逐张指定拍摄胶片。',
  ],
  37: [
    '上海电影正片与片基',
    ['ref-sh-1964'],
    ['work-can-hua-print', 'shanghai'],
    '新华社上海 9 月 24 日电 · 1964-09-25 第 2 版首末段',
    '上海品牌入口仅作地域对读。试印材料不能推为摄影原底或 GP3 的前身。',
  ],
  38: [
    '上海 GP3 100 黑白 127',
    ['ref-gp3-127', 'S005'],
    ['shanghai', 'film-gp3-127', 50],
    '剑诚 127 规格及第 2、5 问，#00050 外盒',
    '张数随相机画幅变化。页面与实物规格相符，包装版次待核。',
  ],
  39: [
    '上海 GP3 100 黑白 220',
    ['ref-gp3-220', 'S027', 'S001'],
    ['film-gp3-220', 'L7752', 'story-10'],
    '剑诚 220 第 1、2 问，富士手册印刷页 110，目录第 7752 行',
    '张数为画幅示例。该目录行并列 120/220，所附图片只能读到 120。',
  ],
  40: [
    '上海 GP3 400 黑白与彩色',
    ['ref-gp3-bw400', 'ref-gp3-color', 'S001'],
    ['film-gp3-bw400', 'film-gp3-color', 'L7751', 'L7749'],
    '剑诚两款 400 的标题与规格，目录第 7751、7749 行配图',
    '彩卷目录图可读到 COLOR FILM 400，未凭该图认定 GP3 版次。',
  ],
  41: [
    '上海 GP3 的商品编号',
    ['ref-gp3-color', 'ref-gp3-220'],
    ['film-gp3-color', 'film-gp3-220'],
    '网页商品变体 · JC-FM-COLOR-GP3-400-136 与 JC-FM-BW-GP3-100-220-2',
    '仅记录核读时十卷装的货号，尾数含义未定。',
  ],
  42: [
    '代代红与乐凯的厂名',
    ['C24', 'S005', 'ref-lucky-2011'],
    ['daidaihong', 'lucky', 'film-ddh-positive', 690, 'story-14'],
    'Film Atlas · 1980 年正片罐标及保定段，00690_001 落款，新京报一胶商标段',
    '同厂署名不能证明同一种材料。罐标未据厂史归入某一配方。',
    [
      'Film Atlas 的 Lucky 商标记载为 1984 年，新京报回顾记正式启用为 1985 年 3 月。未合并两种口径。',
    ],
  ],
  43: [
    '张雅心试拍乐凯 BR100',
    ['ref-zhang-1990'],
    ['film-lucky-br100', 'story-44'],
    '1990-08-25 第 2 版 · 《我心目中的国产彩卷》首三段及结尾',
    '个人回忆，未指明对照卷型号，不推为两款胶片性能等同。',
  ],
  44: [
    '乐凯 BR100 与北京亚运会',
    ['ref-games-1990', 'ref-br100-1990', 'ref-zou-2026', 'S001'],
    ['film-lucky-br100', 'work-games-1990', 'L6230'],
    '1990-09-23 第 4 版末署及第 2 版首段，2026 年科普时报亚运段，GBR100 目录见另列线索',
    '同期报道只指这版照片，不推广到整个亚运会或指定个人。',
    [
      '同期两处写 BR100，2026 年回顾亚运时写 GBR100。目录第 6230 行另有 GBR100，不能据此改写画页署名。',
    ],
  ],
  45: [
    '乐凯与邹竞',
    ['ref-zou'],
    ['lucky', 'story-43'],
    '吴采倩报道 · 苏州中学院士廊及追悼会遗照段',
    '拍摄用卷具体型号未定。相纸另记，两处照片是否同一张待核。',
  ],
  46: [
    '乐凯彩韵 200 和 Super New 200',
    ['S005', 'S001'],
    ['lucky', 560, 641, 'L6224'],
    '00560_001 中文天气表与 00641_001 英文表，春秋日出两小时后至日落两小时前，目录第 6224 行另列彩韵 200',
    '照录两件表格，不补格，不凭相同数字认定乳剂相同。',
  ],
  47: [
    '乐凯彩卷与库存',
    ['ref-lucky-stop', 'S005'],
    ['lucky', 560, 641, 'story-48'],
    '公告 2012-017 第二项，FPA #00560、#00641 的 expiry_date',
    '未据有效期倒推生产日或售出日，也未确认这两件属于公告所说库存。',
  ],
  48: [
    '乐凯 C200 重回展台',
    ['ref-lucky-back', 'ref-lucky-c400'],
    ['film-lucky-c200', 'lucky'],
    '王乐天上海展现场记录 · 7 月 17 日及陈焱访谈，中国航天报次年回顾',
    '发售和演示记在展会日期，未与某一件展签绑定。',
  ],
  49: [
    '乐凯 C200 的三种标记',
    ['S005'],
    ['film-lucky-c200', 479, 550, 791],
    '00479_000/001、00550_000/001、00791_000/001 · 盒面与说明书标题',
    'FPA 均按 C200 著录。两件 135-36 有明确 C200 文字，未据生肖和标准号推算生产日期。',
  ],
  50: [
    '乐凯 C200 与 C400',
    ['S005', 'ref-lucky-c400'],
    ['film-lucky-c200', 'film-lucky-c400', 791, 704],
    '00791_000/001 与 00704_000/001 · ISO 栏和天气表，中国航天报展会报道',
    '只比较这两张盒内示例。报道证实参展型号，不确定展会包装版次。',
  ],
}
const references = [
  [
    'ref-era-lin',
    '香港潮州商會會訊 · 林希之',
    '2013 年 5 月第 89 期，第 40–41 页。摘编自《汕头特区晚报》，有公元早期设备记载和 PSS 包装照片。',
    'https://www.chiuchow.org.hk/wp-content/uploads/2018/02/2013052539696485.pdf#page=22',
  ],
  [
    'ref-era-museum',
    '汕头市政协 · 潮汕工业回顾',
    '公元厂与汕头工业博物馆段落，记载木制感光仪、软片试制与投产。',
    'https://stzx.shantou.gov.cn/stzx/zxzczb/202607/2e96512813bf447f9a67ab51b74f7016.shtml',
  ],
  [
    'ref-han-bio',
    '广东美术馆 · 韩志光年表',
    '1949–1959 年的丽都摄影室、公元样片制作和 1970 年受灾经历。',
    'https://www.gdmoa.org/Exhibition/Exhibitions/2006/xgwd_2006/200607/t20060725_5776.shtml',
  ],
  [
    'ref-han-exhibit',
    '广东美术馆 · 韩志光《岁月苍生》展',
    '2006 年展览前言。摄影家的街头纪实、水灾后存留的作品以及捐赠。',
    'https://www.gdmoa.org/Exhibition/Exhibitions/2006/200607/t20060725_10786.shtml',
  ],
  [
    'ref-sh-1964',
    '新华社 · 上海感光胶片厂片基车间投入生产',
    '《人民日报》1964 年 9 月 25 日第 2 版文字转录，记载首批试制片基及印片。',
    'https://cn.govopendata.com/renminribao/1964/09/25/2/#329444',
  ],
  [
    'ref-zhang-1990',
    '张雅心 · 我心目中的国产彩卷',
    '《人民日报》1990 年 8 月 25 日第 2 版文字转录。亲历者回忆慕田峪试拍，文末谈亚运心愿。',
    'https://cn.govopendata.com/renminribao/1990/08/25/2/#880006',
  ],
  [
    'ref-games-1990',
    '第十一届亚运会开幕式团体操剪影',
    '《人民日报》1990 年 9 月 23 日第 4 版文字转录。末尾有全版照片的署名和胶片型号。',
    'https://cn.govopendata.com/renminribao/1990/09/23/4/#849645',
  ],
  [
    'ref-br100-1990',
    '雅心 · 国产彩色胶卷现出魅力',
    '《人民日报》1990 年 9 月 23 日第 2 版文字转录。首段指向同日第 4 版，明确画页使用 BR100。',
    'https://cn.govopendata.com/renminribao/1990/09/23/2/#849633',
  ],
  [
    'ref-zou',
    '新京报 · 定格色彩的人，在色彩中告别',
    '天津大学新闻网转载吴采倩的报道，含邹竞团队成员回忆、苏州中学照片和告别仪式。',
    'https://news.tju.edu.cn/info/1005/297059.htm',
  ],
  [
    'ref-zou-2026',
    '科普时报 · 中国的色彩突围战',
    '2026 年 2 月 13 日。1989 年投产一段写 BR100，谈到亚运时写 GBR100，需与同期报纸分开。',
    'https://www.zgkpw.org.cn/newspaper/content_474127.html',
  ],
  [
    'ref-lucky-2011',
    '新京报 · 乐凯重组，难舍胶卷时代情结',
    '凤凰网转载。第一胶片厂的商标沿革与李跃昌对 BR100 的回忆。',
    'https://news.ifeng.com/c/7faOTmM8T3o',
  ],
  [
    'ref-lucky-c400',
    '中国航天报 · 乐凯胶片新产品亮相上海摄影器材展',
    '2026 年 8 月 4 日，集团发布。展会段落记载 C400 亮相，回顾上一年的 C200。',
    'https://www.spacechina.com/n25/n2014789/n2014809/c4661581/content.html',
  ],
  [
    'ref-lucky-stop',
    '乐凯胶片 · 董事会决议 2012-017',
    '2012 年 9 月 5 日公告第二项。彩色胶卷停产与继续销售库存分列。',
    'https://www.spacechina.com/n25/n142/n162/n203053/n203057/c367692/content.html',
  ],
  [
    'ref-lucky-back',
    '王乐天 · 乐凯再次发售彩色胶卷',
    '2025 年 7 月 17 日上海展现场记录。C200 发售、胶片暗房演示与陈焱访谈。',
    'https://www.thepaper.cn/newsDetail_forward_31204921',
  ],
  [
    'ref-gp3-127',
    '上海剑诚 · GP3 100 黑白卷 127',
    '产品规格与常见问题第 2、5 问。原生 127 卷轴，张数随画幅而变。',
    'https://shop.shjcfilm.com/products/shanghai-gp3-100-127',
  ],
  [
    'ref-gp3-220',
    '上海剑诚 · GP3 100 黑白卷 220',
    '产品规格与常见问题第 1、2 问。卷长、背纸与相机要求。',
    'https://shop.shjcfilm.com/products/shanghai-gp3-100-220',
  ],
  [
    'ref-gp3-bw400',
    '上海剑诚 · GP3 400 黑白负片 135',
    '产品规格及常见问题第 1 问。黑白全色，36 张。',
    'https://shop.shjcfilm.com/products/shanghai-gp3-400-black-and-white-negative-film-35mm',
  ],
  [
    'ref-gp3-color',
    '上海剑诚 · GP3 400 彩色负片 135',
    '商品标题、规格和包装选项。彩色负片，C-41，36 张。链接中的 shenguang 保留为网址线索。',
    'https://shop.shjcfilm.com/products/shenguang-400-135-color-negative-film',
  ],
  [
    'ref-macro5',
    'Polaroid Macro 5 SLR 使用说明',
    '第 8 页的 GridFilm 格线和放大倍率。',
    'https://cameramanuals.org/polaroid_pdf/polaroid_marco_5_slr.pdf#page=8',
  ],
  [
    'ref-fii',
    '日本国立科学博物馆 · 重要科学技术史资料 00193',
    'Fujicolor F-II 400 的发布和上市时间，ASA 400 的历史背景。',
    'https://sts.kahaku.go.jp/material/2015pdf/no193.pdf',
  ],
  [
    'ref-fade',
    'Stan Horaczek · Fade to Black',
    'Popular Photography 作者的亲历回忆，具体批次未明。',
    'https://www.popphoto.com/polaroid-fade-to-black-film-made-photos-that-disappeared-way-before-snapchat/',
  ],
]

const works = [
  [
    'work-han-2006',
    '韩志光《岁月苍生》',
    '摄影展 · 广东美术馆 · 2006',
    '广东美术馆于 2006 年 5 月 19 日至 6 月 4 日展出韩志光的摄影作品。',
    ['ref-han-bio', 'ref-han-exhibit'],
    '韩志光为公元制作过相纸样照。展览涉及他留下的纪实照片，馆方未逐张注明拍摄胶片。',
    '广东美术馆 · 展期、前言及韩志光年表 1953、1959 年',
    '公元只关联摄影家的工作经历。',
  ],
  [
    'work-can-hua-print',
    '《蚕花姑娘》试印拷贝',
    '电影 · 洗印记录 · 1964',
    '上海电影洗印厂用上海感光胶片厂首批试制片基制成的电影正片印制拷贝。',
    ['ref-sh-1964'],
    '试制片基上涂布感光乳剂后制成正片，供上海电影洗印厂印制这部影片。',
    '1964-09-25 第 2 版 · 片基车间试产及印片段',
    '报道时间和试印材料不能用于推断影片首映时间或摄影原底。',
  ],
  [
    'work-fox-1978',
    '《狐狸打猎人》',
    '动画 · 胡雄华 · 1978',
    '中国电影资料馆提供的彩色原底图，保留了这部动画的用片线索。',
    ['C24'],
    '35 mm 代代红彩色摄影负片，产自化工部第一胶片厂。',
    'Film Atlas · 首图说明、馆藏署名及 The Fox and the Hunter 片目',
    '限这份原底，未把另一段负片样本的片边字样移用到本片。',
  ],
  [
    'work-games-1990',
    '第十一届亚运会开幕式团体操剪影',
    '报纸画页 · 北京亚运会 · 1990-09-23',
    '《人民日报》第四版记录开幕式演出。当天还有一篇短文，特意交代这一版照片的用卷。',
    ['ref-games-1990', 'ref-br100-1990', 'ref-zou-2026'],
    '按同期画页署名及第二版报道，这版照片由本报记者使用第一胶片厂乐凯 BR100 拍摄。',
    '1990-09-23 第 4 版署名与第 2 版首段，科普时报 2026-02-13 亚运段',
    '只确认这一版照片所述型号，不能锁定某个包装或摄影记者。',
    ['回顾文章写 GBR100，同期两处写 BR100。保留分歧。'],
  ],
]

// Filenames are local research locators. Only fingerprints and short citations ship.
const captures = {
  'C24.html':
    'c14471a35db0e48cbae002f189c77321dac4d17d18fbc4db8ce9bb12bbf44964',
  'ref-br100-1990.html':
    'f810c7e31a66b150190e0ab7544ff009209de00c15c2b87c0f83b495bc06e62c',
  'ref-games-1990.html':
    '0e5b4668a3656f075d62b2af98d4da39f9d18fc39e49f4f22c97466b732a4beb',
  'ref-gp3-127.html':
    'c3669ba5f9e0e94e71b8b03af98e911fd6f6d676f375f6ddc53154e689b3b5fc',
  'ref-gp3-220.html':
    'ac52bdcbefc70e82119418535191e0a4e8e2f7852636482e386ee8609a3b5f83',
  'ref-gp3-bw400.html':
    'ba7e4a1227415cf5fc08a9fa37a9fc4feed7b279272d12511b81e347b843627a',
  'ref-gp3-color.html':
    '331c46afc249d14d2e154f37e1173251f9a734f68f6a0dae48a779f69bd46d13',
  'ref-han-bio.html':
    '16b7cca409db8f6817a841742db2eceed2afb3fe957a2e8e82696f97bd98834c',
  'ref-han-exhibit.html':
    'dc8240f89c4ecf6e663273a81cd784f45c4312deafccf6da1d47ee91202740df',
  'ref-lucky-2011.html':
    'a61ab9fa6abdfccc33ac37c170ffd529df7b5a29037434f36dca1e5f67ebc4bb',
  'ref-lucky-back.html':
    'fa13bd88552503ce42f262d428b62d0d4b153b95f52d2616129f64a156c1031f',
  'ref-lucky-c400.html':
    'b8c357c633e2c66a1f9349f10d675b08e9292fca787fe285be6b116e9fa78e77',
  'ref-lucky-stop.html':
    'c54e1695b9bf39415c7c69bbbbab3ed789e31e6e91b928be24cc4fdd2f75410e',
  'ref-sh-1964.html':
    'b81d818ed69851a89bbfa176527a91a8da0583b27bdb8ff655e513144721267c',
  'ref-zhang-1990.html':
    'fdad46b74abf112cfcda5cff09c58c1bf0eb6474a164c152712b244d0dfd4162',
  'ref-zou-2026.html':
    '721fc2bcec6e9829e4d7521b4474a848ba50271c4c372db9df60020bc182b043',
  'ref-zou.html':
    '1d474039c8dad40714920c3dcda56727b361eca14123731d7c05915fad1abe7d',
  'ref-era-lin.pdf':
    '3c2306cffd814ee4c8b83077678a1091b3542362a6214fef13a6204bc40c711d',
}

// Search only, on inspected lines of the pinned CSV. Some ERA rows carry
// other brand names on the box. Don't translate the distributor globally.
const rawAliases = {
  1769: '公元 100 黑白',
  1770: '公元 ER100',
  1771: '公元 Color II',
  1776: '公元 GB 21',
  1777: '公元 PSS',
  7748: '上海 GP3 400 彩色',
  7749: '上海 400 彩色',
  7750: '上海 GP3 100 黑白',
  7751: '上海 GP3 400 黑白',
  7752: '上海 GP3 100 黑白',
}

// A comparison is a statement about a particular pair, never a transitive
// equivalence. Do not infer a match from a common DX code, title or thumbnail.
const rawNotes = [
  [
    'era',
    [1769, 1771, 1776, 1777],
    'context',
    '目录及包装题名可对读，拍摄年代、批次和具体生产线待核。',
  ],
  [
    'film-lucky-br100',
    [6227],
    'different',
    '目录图写金 BR100 和 36 张，专题外盒为 BR100、24 张。',
  ],
  [
    'film-lucky-br100',
    [6230],
    'context',
    'GBR100 的独立目录记录，不与 BR100 合并。',
    ['story-44:body'],
  ],
  [
    'film-lucky-c200',
    [6242],
    'candidate',
    '目录题为 SUPER 200，未确认与内页写 C200 的包装同版。',
    ['film-lucky-c200:spec-3'],
  ],
  [
    'film-gp3-127',
    [7750, 7752],
    'different',
    '目录另列 35 mm、120/220，均非 127 卷轴。',
  ],
  [
    'film-gp3-220',
    [7752],
    'candidate',
    '目录并列 120/220，图上只见 120，不能据此确认 220 包装。',
  ],
  [
    'film-gp3-bw400',
    [7751],
    'candidate',
    '目录列 35 mm，配图印 PAN FILM，未核具体批次。',
  ],
  [
    'film-gp3-color',
    [7748],
    'candidate',
    '目录给出 Shenguang 与 GP3 线索，商品网址亦含 shenguang，仍缺同版证据。',
  ],
  [
    'film-gp3-color',
    [7749],
    'context',
    '图上可见彩色 400 与 135，尚缺 GP3 的同版依据。',
  ],
  [
    'film-ddh-positive',
    [6237],
    'context',
    '目录记 5244 等另一组片号，不能用来给代代红罐标定型。',
  ],
  [portra, [4892], 'candidate', '名称写 new，仍需厂方代际及批号。'],
  [portra, [4997], 'candidate', '目录记起始年 1998，现代技术表不能直接套用。'],
  [
    portra,
    [4891, 4893, 4894, 4895, 4896, 4998, 4999, 5000, 5001, 5002],
    'series',
    '分别保留 NC、UC、VC、BW 后缀及散装记录。',
  ],
  [
    gold,
    [4379, 4380, 4381, 4382, 4385, 4386, 4387, 4388, 4389, 4390, 4392, 4433],
    'candidate',
    '同名目录行，代次、代码或批次未与原厂表逐一对应。',
  ],
  [gold, [4383, 4384], 'series', '加拿大药房经销记录，分销和装盒身份另核。'],
  [gold, [4391], 'candidate', '120 规格可对照，公告没有确定目录所记的 Gen 6。'],
  [
    c200,
    [2604],
    'candidate',
    '135 名称相符，尚缺 C74 起的生产编号和同卷片边。',
  ],
  [c200, [2811], 'candidate', '中国市场名称和别名线索，不能据此等同于公报版。'],
  [trix, [5025, 5026], 'candidate', '目录记录 400TX，包装与批次独立保留。'],
  [trix, [5535], 'series', 'SO-517 特订记录，未核材料是否相同。'],
  [trix, [5695], 'series', '目录使用 TX400，且对代码有疑问。'],
  ['F011', [4067], 'candidate', '5294 / 7294 同号，具体规格与拍摄批次另核。'],
  ['pdf-hp5', [3275, 3276, 3277], 'series', '历史 HP5 与 HP5 Plus 分开。'],
  ['pdf-hp5', [3279, 3282], 'candidate', '同名卷片仍需核对版本。'],
  ['era', [1770], 'context', '经销商与盒上文字可对读厂史，生产线和乳剂另核。'],
]
const names = {
  candidate: '候选',
  different: '异版或异规格',
  series: '仅同系列',
  context: '背景对读',
  documented: '文献记载',
}
export function readingNotes(archive, hash) {
  const fpa = readFileSync(resolve(archive, 'fpa-commit.csv'))
  const scans = new Map(
    packagingRows(fpa, hash)
      .filter((s) => s.sub_index === '0')
      .map((s) => [Number(s.index), s]),
  )
  const provenance = {
    fpaCommit,
    fpa_sha256: hash(fpa),
    checked_on: '2026-12-16',
    stories: {},
    documents: {},
    sources:
      '包装文字源于 Film Packaging Archive，扫描贡献者与物件定位见展签。无图像授权推定。',
  }
  const files = [
    'film-stories.md',
    'film-stories-02.md',
    'film-stories-03.md',
    'film-stories-04.md',
  ]
  provenance.web_sha256 = {}
  for (const [file, digest] of Object.entries(captures)) {
    assert.equal(
      hash(
        readFileSync(resolve(archive, '../research-2026-12-15/editions', file)),
      ),
      digest,
      file,
    )
    const [id, extension] = file.split('.')
    if (extension === 'pdf') provenance.documents[id] = digest
    else provenance.web_sha256[id] = digest
  }
  const texts = new Map()
  for (const file of files) {
    const md = readFileSync(
      resolve(import.meta.dirname, '../../docs', file),
      'utf8',
    ).replaceAll('\r\n', '\n')
    provenance.stories[file] = hash(md)
    for (const [, n, title, body] of md.matchAll(
      /^### (\d{2})　(.+)\n\n([^\n]+)\n\n> /gm,
    )) {
      assert(
        stories[n] && !texts.has(n) && body.length > 40 && body.length < 230,
        file + ' ' + n,
      )
      texts.set(n, { title, body })
    }
  }
  assert.equal(texts.size, Object.keys(stories).length)
  const packs = readingPacks(scans)
  provenance.editorial = {}
  const samples = new Map(
    visualEditorial('brand-samples.tsv', 35, provenance.editorial, hash).map(
      (s) => [s.FPA_UUID, s],
    ),
  )
  const objects = new Map(packs.map((p) => [p.index, p.id]))
  assert.equal(objects.size, packs.length)
  const pack = (n) => {
    assert(objects.has(n), 'Missing package ' + n)
    return objects.get(n)
  }
  const edges = []
  function edge(
    a,
    b,
    relation,
    scope,
    evidence_ids,
    forward = names[relation],
    reverse = forward,
  ) {
    assert(
      forward && reverse && scope && (evidence_ids.length || /^L\d+$/.test(b)),
      a + ' → ' + b,
    )
    edges.push({ a, b, relation, scope, evidence_ids, forward, reverse })
  }
  function extend(articles, add) {
    function source(
      id,
      title,
      subtitle,
      summary,
      tags,
      refs = [],
      keywords = [],
      url = null,
    ) {
      return add(
        'source',
        id,
        title,
        subtitle,
        summary,
        tags,
        refs,
        [],
        keywords,
        url,
        'supplement',
      )
    }
    for (const [id, title, summary, url] of references) {
      const fact = source(
        id,
        title,
        '文献索引',
        summary,
        ['故事出处'],
        [],
        [],
        url,
      )
      if (id === 'ref-era-lin')
        articles.get(id).detail.documents = [
          {
            id,
            title,
            url,
            basis: summary,
            version: '第 89 期 · 2013 年 5 月',
            checked_on: provenance.checked_on,
            pages: 25,
            sha256: provenance.documents[id],
          },
        ]
      fact('scope', '查阅范围', summary, {
        version: null,
        locator: title + ' · ' + summary,
        status: '查阅摘要',
      })
    }
    for (const [
      id,
      title,
      subtitle,
      summary,
      refs,
      value,
      locator,
      scope,
      conflicts = [],
    ] of works) {
      const fact = add(
        'work',
        id,
        title,
        subtitle,
        summary,
        [],
        refs,
        [],
        brandTerms(value),
        null,
        'supplement',
      )
      fact('film_or_process', '材料关系', value, {
        sources: refs,
        locator,
        version: subtitle,
        status: '作品与文献对读',
        conditions: [scope],
        conflicts,
      })
    }
    for (const film of editions) {
      const docs = new Map()
      for (const d of film.documents) {
        assert.equal(
          hash(
            readFileSync(
              resolve(
                archive,
                '../research-2026-12-15/editions',
                d.id + '.pdf',
              ),
            ),
          ),
          d.sha256,
          d.id,
        )
        provenance.documents[d.id] = d.sha256
        docs.set(d.id, d)
        const fact = source(
          d.id,
          d.title,
          d.version,
          d.basis,
          ['厂商文献'],
          [],
          [],
          d.url,
        )
        articles.get(d.id).detail.documents = [d]
        fact('edition', '资料版次', d.version, {
          version: d.version,
          locator: d.title + ' · 版次及出版标记',
          status: '已核文献元数据',
          conditions: ['出版或订货记录，不用于推算单件生产时间。'],
        })
      }
      const fact = add(
        'film',
        film.id,
        film.title,
        film.subtitle,
        film.summary,
        film.tags,
        film.source_ids ?? [...docs.keys()],
        film.questions,
        film.keywords,
        null,
        'supplement',
      )
      for (const [i, f] of film.facts.entries()) {
        const id = fact('spec.' + i, f.label, f.value, {
          sources: f.source_ids,
          version:
            f.version ??
            film.version ??
            f.source_ids.map((s) => docs.get(s).version).join(' / '),
          locator: f.locator,
          status: film.status ?? '原厂资料摘要 · 只读',
          conditions: f.conditions,
        })
        if (f.label === '工艺' && film.tags.includes('C-41')) {
          assert.match(f.value, /C-41/)
          edge(
            film.id,
            'proc-c41',
            'documented',
            f.conditions.join(' '),
            [id],
            '适用工艺',
            '相关胶片',
          )
        }
      }
      edge(
        film.id,
        film.brand ?? (film.id === c200 ? 'fujifilm' : 'kodak'),
        'documented',
        film.title + ' · ' + film.subtitle,
        [film.id + ':spec-0'],
        '品牌',
        '胶片专题',
      )
    }
    for (const b of brands) {
      const fact = source(
        b.id,
        b.title,
        '品牌资料',
        b.summary,
        ['品牌'],
        b.source_ids,
        b.keywords,
      )
      fact('overview', '资料范围', b.summary, {
        sources: b.source_ids,
        locator: b.locator,
        version: null,
        status: '品牌索引 · 限所列资料',
      })
    }
    for (const p of packs) {
      const scan = scans.get(p.index)
      assert.equal(scan.uuid, p.id)
      assert(brands.some((b) => b.id === p.brand))
      assert(p.url.endsWith('-ref-' + p.id.slice(-4)), p.id)
      const keywords = [scan.brand, scan.product, scan.film_format, scan.author]
      if (p.index === 50) keywords.push('上海 GP3 100')
      if ([202, 220, 554, 649].includes(p.index)) keywords.push('135')
      const fact = source(
        p.id,
        p.title,
        p.subtitle,
        p.summary,
        ['包装', ...p.tags],
        ['S005'],
        keywords,
        p.url,
      )
      const imprint = {
        version: 'FPA · ' + fpaCommit.slice(0, 8),
        sources: ['S005'],
        conditions: ['仅限该件，档案分类与实物印字分别保留。'],
        status: '实物与档案对读',
      }
      const ref = fact('object', '实物定位', p.locator, {
        ...imprint,
        locator: scan.filename + ' · ' + scan.author,
      })
      for (const [i, f] of p.facts.entries()) {
        assert(f.label && f.value && f.locator, p.id)
        fact('print.' + i, f.label, f.value, {
          ...imprint,
          conflicts: /冲突|待核/.test(f.label) ? [f.value] : [],
          locator: f.locator + ' · ' + scan.author,
        })
      }
      edge(
        p.brand,
        p.id,
        'documented',
        'FPA · ' + scan.brand + ' / ' + scan.product,
        [ref],
        '包装实物',
        '品牌',
      )
      if (p.film) {
        const field =
          p.film === gold && scan.film_format === '120' ? 'spec-4' : 'spec-1'
        edge(p.film, p.id, p.relation, p.scope, [
          p.id + ':print-0',
          p.film + ':' + field,
        ])
      }
      const sample = samples.get(p.id)
      if (sample) {
        assert.equal(sample.外侧文件, scan.filename)
        assert.equal(sample.品牌.toLowerCase(), p.brand)
        const label = sample.对照性质
        const lines = sample['对照目录行（非绑定）']
        articles.get(p.id).detail.source_ids.push('S001')
        const audit = fact('comparison', '目录对照', sample.核查结论, {
          sources: ['S005', 'S001'],
          version: sample.核查日期,
          locator: scan.filename + ' · 目录第 ' + lines + ' 行',
          status: '实物与目录对照 · 不确认同版',
          conditions: [label],
        })
        const kind =
          label === '规格不同'
            ? 'different'
            : label === '版式相近'
              ? 'candidate'
              : 'context'
        for (const line of lines.split(' / '))
          edge(
            p.id,
            'L' + line,
            kind,
            '只对照型号、规格或包装版式，未确认同版。',
            [audit],
            label,
          )
        samples.delete(p.id)
      }
      if ([473, 550, 35, 381].includes(p.index)) {
        const k14 = [35, 381].includes(p.index)
        assert.equal(scan.process, k14 ? 'K-14' : 'C-41')
        const aid = fact('process', '档案工艺', scan.process, {
          ...imprint,
          locator: scan.filename + ' · FPA process',
          status: '档案著录 · 非操作说明',
        })
        edge(
          p.id,
          k14 ? 'proc-k14' : 'proc-c41',
          'context',
          '仅依档案工艺栏回查背景，具体版本另核。',
          [aid],
          '工艺背景',
          '实物线索',
        )
      }
    }
    assert.equal(samples.size, 0)
    for (const [n, { title, body }] of texts) {
      const [subject, refs, targets, locator, scope, conflicts = []] =
        stories[n]
      const id = 'story-' + n
      const keys = brandTerms(title + subject + body)
      keys.push(...conflicts)
      for (const t of targets) {
        const item = articles.get(t)
        if (item && (item.kind === 'film' || item.tags[0] === '品牌'))
          keys.push(item.title)
      }
      const fact = source(
        id,
        title,
        subject,
        body.split(/(?<=[。？！])/u)[0],
        ['故事'],
        refs,
        keys,
      )
      const aid = fact('body', '正文', body, {
        sources: refs,
        version: '中文编写 · 2026-12-16',
        locator,
        status: '资料对读 · 编辑短文',
        conflicts,
        conditions: [scope],
      })
      for (const t of targets) {
        edge(
          id,
          typeof t === 'number' ? pack(t) : t,
          'context',
          scope,
          [aid],
          '对读',
          '读故事',
        )
      }
    }
    for (const [film, lines, kind, scope, evidence] of rawNotes) {
      const spec = articles
        .get(film)
        .detail.facts.find((f) => f.label === '规格')
      for (const line of lines)
        edge(
          film,
          'L' + line,
          kind,
          scope,
          evidence ?? (spec ? [spec.assertion_id] : []),
        )
    }
  }

  // Raw records keep all 12 original fields byte for byte. The optional column
  // on the same entry accommodates both directions after the CSV IDs are known.
  function connect(db) {
    edge(
      'F011',
      'W001',
      'documented',
      '仅涉及访谈片段，交叉负冲药浴未定。',
      ['W001:film_or_process', 'W001:note'],
      '交叉负冲',
      '拍摄材料',
    )
    edge(
      'F011',
      'W002',
      'documented',
      '限量 35 mm 片以 5294 为基础。',
      ['W002:film_or_process', 'W002:note'],
      'E-6 反转',
      '拍摄材料',
    )
    edge(
      'W002',
      'proc-e6',
      'documented',
      '限片中相应反转片段。',
      ['W002:film_or_process'],
      '作品工艺',
      '作品',
    )
    for (const [work, sid] of [
      ['W001', 'S047'],
      ['W002', 'S048'],
      ['W006', 'S055'],
      ['W004', 'S050'],
    ])
      edge(
        work,
        sid,
        'documented',
        '只对应作品资料所说明的用片或工艺范围。',
        [work + ':film_or_process'],
        '追出处',
        '看作品',
      )
    edge(
      'pdf-hp5',
      'doc-hp5',
      'documented',
      '2018 年 11 月版技术资料。',
      ['pdf-hp5:base', 'pdf-hp5:rating'],
      '原厂文献',
      '胶片专题',
    )
    edge(
      'era',
      'S099',
      'documented',
      '汕头感光材料工业史，单卷身份另核。',
      ['era:overview'],
      '档案出处',
      '品牌',
    )
    for (const n of [16, 83])
      edge(
        'pdf-hp5',
        pack(n),
        'candidate',
        '同名 HP5 Plus，不能用包装确定说明书版次。',
        [pack(n) + ':print-0', 'pdf-hp5:base'],
      )
    edge(
      pack(35),
      'L4543',
      'candidate',
      '冲洗费已含，装框方式与具体批次另核。',
      [pack(35) + ':object', 'story-02:body'],
    )
    edge(
      pack(35),
      'L4542',
      'series',
      '同系列的 KM135 目录记录，服务条件另核。',
      [pack(35) + ':object'],
    )
    for (const [a, b] of [
      [473, 550],
      [16, 83],
      [21, 489],
      [244, 246],
      [15, 58],
      [133, 129],
      [123, 124],
    ]) {
      const left = pack(a),
        right = pack(b)
      assert.notEqual(scans.get(a).film_format, scans.get(b).film_format)
      edge(
        left,
        right,
        'different',
        '同名包装的画幅不同，不推断乳剂关系。',
        [left + ':print-0', right + ':print-0'],
        '规格不同',
      )
    }
    edge(
      pack(135),
      pack(520),
      'different',
      '订货号和有效期相同，底色与字色不同。异版仅指盒面。',
      [135, 520].flatMap((n) => [1, 2, 3].map((i) => pack(n) + ':print-' + i)),
      '包装异版',
    )
    edge(
      pack(635),
      pack(636),
      'context',
      '赛事纪念字样和英文标识分开对读。',
      ['story-05:body'],
      '盒面对读',
    )
    edge(
      'doc-e4050',
      'doc-e4050-2016',
      'different',
      '文献版次与卷片片基记载有别，换产日期待核。',
      [portra + ':spec-1', portra + ':spec-4'],
      '旧版文献',
      '新版文献',
    )
    edge('doc-e4050', 'doc-e4040', 'series', '早期 NC 和 VC 分列。', [
      portra + ':spec-5',
    ])
    edge(
      'doc-e7022',
      'doc-gold-120',
      'context',
      'E-7022 有 135 印相范例，Gold 120 FAQs 为 120 五卷装公告。',
      [gold + ':spec-1', gold + ':spec-4'],
      '规格对读',
    )
    for (const [film, n, relation, scope] of [
      [
        'film-lucky-br100',
        690,
        'documented',
        '仅以 BR100 外盒为样本，未确认 II 型折页原配。',
      ],
      ['film-lucky-c200', 550, 'documented', '内页列 C200，135-36，彩虹盒。'],
      [
        'film-lucky-c200',
        791,
        'documented',
        '盒面及内页均列 C200，135-36，马年盒。',
      ],
      [
        'film-lucky-c200',
        473,
        'different',
        '档案同名，120 卷装与本专题 135 不同。',
      ],
      ['film-lucky-c200', 479, 'context', '档案列 C200，说明书题为乐凯 200。'],
      ['film-lucky-c200', 560, 'context', '档案列 C200，实物题为彩韵 200。'],
      ['film-lucky-c400', 704, 'documented', '内页题为 C400，135-36。'],
      ['film-gp3-127', 50, 'candidate', '规格和型号相符，尚无同版依据。'],
    ]) {
      const ids = [film + ':spec-1', pack(n) + ':print-0']
      if ([550, 791, 704].includes(n)) ids.push(film + ':spec-3')
      if ([479, 560].includes(n)) ids.push(pack(n) + ':print-1')
      if (n === 690) ids.push(pack(n) + ':print-2')
      edge(film, pack(n), relation, scope, ids)
    }
    for (const [n, line, kind, scope] of [
      [
        690,
        6234,
        'context',
        '仅对读 II 型折页，不把 BR100 外盒等同于目录记录。',
      ],
      [560, 6224, 'candidate', '彩韵 200 题名相符，代次另核。'],
      [641, 6241, 'candidate', 'Super New 200 的目录线索，包装版次未定。'],
      [641, 6243, 'candidate', '目录另有同名行，不据此合并。'],
      [479, 6242, 'context', '盒内乐凯 200 与目录 SUPER 200 分开。'],
    ])
      edge(pack(n), 'L' + line, kind, scope, [
        pack(n) + (n === 690 ? ':print-2' : ':print-1'),
      ])
    edge(
      'film-lucky-br100',
      'work-games-1990',
      'documented',
      '按同期报纸确认这一版使用的型号，非盒装批次。',
      ['work-games-1990:film_or_process'],
      '见报作品',
      '拍摄材料',
    )
    edge(
      'film-ddh-negative',
      'work-fox-1978',
      'documented',
      '中国电影资料馆所藏的彩色原底。',
      ['work-fox-1978:film_or_process'],
      '拍摄作品',
      '摄影原底',
    )
    edge(
      'era',
      'work-han-2006',
      'context',
      '韩志光为公元做过样照，展品使用的卷种未明。',
      ['work-han-2006:film_or_process'],
      '摄影家展览',
      '任职经历',
    )
    edge(
      'daidaihong',
      'lucky',
      'context',
      '同厂署名，用标年份分开核读。',
      ['story-42:body'],
      '厂名沿革',
    )
    edge(
      'film-ddh-negative',
      'film-ddh-positive',
      'different',
      '摄影负片与印片正片的用途不同。',
      ['film-ddh-negative:spec-1', 'film-ddh-positive:spec-2'],
      '正片对照',
      '负片对照',
    )
    edge(
      'film-gp3-127',
      'film-gp3-220',
      'different',
      '不同卷轴和相机要求。',
      ['film-gp3-127:spec-1', 'film-gp3-220:spec-1'],
      '卷装不同',
    )
    edge(
      'film-gp3-bw400',
      'film-gp3-color',
      'different',
      '同名 135-36 的黑白与彩色负片分列。',
      ['film-gp3-bw400:spec-2', 'film-gp3-color:spec-2'],
      '彩色款',
      '黑白款',
    )
    edge(
      pack(550),
      pack(791),
      'different',
      '盒面不同，内页都写 C200，未推定同批。',
      ['film-lucky-c200:spec-3'],
      '包装异版',
    )
    edge(
      'film-lucky-c200',
      'film-lucky-c400',
      'different',
      '两件 135-36 的天气表快门相差一档。',
      ['story-50:body'],
      '感光度对照',
    )
    const byLine = db.prepare(
      'SELECT id,title,detail FROM entry WHERE source_line=?',
    )
    const adjacency = new Map()
    function record(from, id, link) {
      const rows = adjacency.get(from) ?? []
      assert(!rows.some((r) => r.id === id), from + ' → ' + id)
      rows.push({ id, ...link })
      adjacency.set(from, rows)
    }
    for (const {
      a,
      b,
      relation,
      scope,
      evidence_ids,
      forward,
      reverse,
    } of edges) {
      const raw = /^L\d+$/.test(b) ? byLine.get(Number(b.slice(1))) : null
      if (/^L\d+$/.test(b)) assert(raw?.title, b)
      const target = raw?.id ?? b
      const evidence = [...evidence_ids]
      if (raw) {
        const data = JSON.parse(raw.detail)
        evidence.push(raw.id + ':2')
        if (data['Original Film or informations']) evidence.push(raw.id + ':3')
        if (data['Beginning year']) evidence.push(raw.id + ':7')
        if (data.Distributor) evidence.push(raw.id + ':9')
        if (data.Pic) evidence.push(raw.id + ':11')
      }
      const link = { relation, scope, evidence_ids: evidence }
      record(a, target, { ...link, label: forward, direction: 'forward' })
      record(target, a, { ...link, label: reverse, direction: 'reverse' })
    }
    db.exec('ALTER TABLE entry ADD COLUMN links TEXT; PRAGMA user_version=3;')
    const update = db.prepare('UPDATE entry SET links=? WHERE id=?')
    for (const [id, links] of adjacency)
      assert.equal(update.run(JSON.stringify(links), id).changes, 1, id)
  }
  return { extend, connect, provenance, rawAliases }
}
