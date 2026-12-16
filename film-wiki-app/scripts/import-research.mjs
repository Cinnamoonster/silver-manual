// Additional inputs to the one offline catalog build. Never read a cloud mount at run time.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { addFujiGuide } from './import-fuji.mjs'

const fingerprints = {
  kodak_chronology_code_audit: 'c6172dd930b462574c18fb1300dc6ef007fc1d8cdcd580cdb3a12258e3c3797f',
  new_evidence: '1c60c43e6ef8e8d1c1f563c2231abf800fe48b94e22237d6ac79a5169b168c59',
  source_assets_data_proposals: '7c86be537aa1bc3f78f069afd7139d70fa3990c1945d1a6007c0bef1c3ae40b1',
  source_assets_manifest_v03: 'be9e66ccc8f40aa97e293ff6aa8ac2739135d40087c9c26f14b0cbc4b37c93cb',
  source_assets_manifest: '70003bebae5bd5a902217c76c59be9f55450de46b56d7c822cafd296e35fa324',
}

export function loadResearch(root, originals, census, hash) {
  function input(name) {
    const data = readFileSync(resolve(root, name + '.json'))
    assert.equal(hash(data), fingerprints[name], name)
    return JSON.parse(data)
  }
  const evidence = input('new_evidence')
  const audit = input('kodak_chronology_code_audit')
  const { proposals } = input('source_assets_data_proposals')
  const documents = []
  const unarchived = []
  const sourceIds = { V03A001: 'C09', V03A002: 'C14', V03A003: 'S027' }
  for (const a of [...input('source_assets_manifest').assets, ...input('source_assets_manifest_v03').assets]) {
    if (!a.sha256) {
      unarchived.push(a.asset_id)
      continue
    }
    // A001 and A002 have already passed byte checks in the handoff.
    if (!originals.some((o) => o.sha256 === a.sha256)) {
      const bytes = readFileSync(resolve(root, a.filename))
      assert.equal(bytes.length, a.bytes, a.asset_id)
      assert.equal(hash(bytes), a.sha256, a.asset_id)
    }
    const basis =
      a.provenance === 'third_party_original_document_mirror'
        ? '原厂文献镜像'
        : a.asset_id === 'V03A001'
          ? '工业史文献'
          : '原厂文献'
    documents.push({
      id: a.asset_id,
      source: a.source_id ?? sourceIds[a.asset_id],
      basis,
      title: a.document_identifier ?? a.title,
      version:
        a.document_date_type === 'copyright_only' || a.asset_id === 'V03A003'
          ? '©' + a.document_date
          : a.document_date,
      pages: a.page_count ?? a.pages,
      sha256: a.sha256,
      url: a.original_url ?? a.url,
      checked_on: a.retrieval_date ?? a.retrieved_date,
    })
  }
  for (const [code, id, pages] of [
    ['HP5', 'doc-hp5', 6],
    ['Cs41', 'doc-cs41', 2],
  ]) {
    const o = originals.find((x) => x.file_name.includes(code))
    documents.push({
      id,
      source: id,
      title: o.file_name,
      basis: '原厂文献',
      version: o.document_version,
      sha256: o.sha256,
      checked_on: o.download_date,
      url: o.url,
      pages,
    })
  }
  assert.deepEqual(unarchived, ['A005', 'A016', 'A019'])
  assert.equal(documents.length, 25)
  assert.equal(new Set(documents.map((d) => d.sha256)).size, 25)
  const byId = new Map(documents.map((d) => [d.id, d]))
  for (const p of proposals) {
    const doc = byId.get(p.asset_id)
    assert.equal(doc.sha256, p.evidence_sha256)
    assert.equal(doc.source, p.source_id)
    assert(p.pdf_pages.every((page) => page >= 1 && page <= doc.pages))
    assert.equal(p.machine_executable, false)
  }
  for (const s of evidence.sources)
    if (s.local_asset) {
      assert.equal(byId.get(s.local_asset.asset_id).sha256, s.local_asset.sha256)
    }
  const provenance = {
    fingerprints,
    unarchived,
    checked_on: evidence.checked_on,
    corrections: evidence.corrections.map((c) => c.id),
    chronology_snapshot: audit.source_html_sha256,
    source_aliases: {},
  }
  return { evidence, audit, proposals, documents, census, provenance }
}

// Corrections replace outdated text in the reading projection only. Never edit the archive.
export function reviseSeed({ films, sources, processes }, { proposals }) {
  const revisions = new Map()
  function revise(record, field, value, locator, sids) {
    if (field.startsWith('facts.')) record.facts[Number(field.slice(6))].value = value
    else {
      assert(Object.hasOwn(record, field))
      record[field] = value
    }
    revisions.set(record.id + ':' + field, {
      version: '资料复核 · 2026-12-15',
      locator,
      status: '据归档资料修订',
      ...(sids ? { sources: sids } : {}),
    })
  }
  const source = (id) => sources.find((s) => s.id === id)
  const un54 = films.find((f) => f.id === 'F008')
  const orwo = processes.find((p) => p.id === 'proc-orwo-un54')
  const err2 = 'new_evidence.json · REV02-ERR02 / REV02-NOTE01 · 4185、4186 德文版各 p.1'
  revise(
    source('S033'),
    'verification',
    '已归档 4185、4186 的德文原件（2010 年 11 月），另有 4185 英文镜像（2010 年 12 月）。',
    err2,
  )
  revise(
    source('S107'),
    'quality_notes',
    'UN54 技术表为 2014 年 10 月版。相关规程见 S033，网页上传日期不能代替文内版次。',
    err2,
  )
  revise(
    un54,
    'facts.3',
    '已有两份德文规程。4185 列出各浴，4186 指定 Tetenal 套药。页侧 2022 年日期属于认证标志。',
    err2,
    ['S033'],
  )
  un54.questions = ['4186 指定的历史套药与手上版本是否一致？小罐与旋转条件有无独立验证？']
  revise(orwo, 'evidence_status', '原厂规程 · VV-4185 与 VV-4186，均为 XI/2010', err2)
  revise(
    orwo,
    'key_point',
    '两条反转路线的显影条件和药液体系不同。4186 采用无重铬酸盐漂白，并指定 Tetenal 套药。',
    err2,
  )
  revise(
    orwo,
    'limitations',
    '4186 还需配套的历史套药说明。两份规程均不能直接推定适用于手中的小罐或旋转设备。',
    err2,
  )
  const err1 = 'new_evidence.json · REV02-ERR01 / REV02-C03 · R202、R203'
  const foma = '2003 年镜像与 2026 年说明的再曝光相同。B2 从袋装粉剂改为瓶装液体，负片适用说明也有更新。'
  revise(source('S060'), 'quality_notes', foma, err1)
  revise(
    processes.find((p) => p.id === 'proc-foma-reversal'),
    'limitations',
    foma + ' 请区分套药版次和片基。',
    err1,
    ['S060', 'R203'],
  )
  revise(source('S036'), 'verification', '已归档 2026 年 8 月修订版，以正文为准。', 'A014 · H-1-2383 p.1、5')
  revise(
    source('S061'),
    'quality_notes',
    '已从 FOTOIMPEX 取得英文说明，©2021 为版权年。仅适用于该版套药，另请核对使用范围。',
    'A009 · 英文版 p.1、3',
  )
  revise(
    source('S027'),
    'verification',
    '已归档美国版 AF3-207U，©2005。只反映该版手册的记录。',
    'V03A003 · PDF p.1–2',
  )
  // Enrich existing claims in place so bookmarks and assertion IDs remain valid.
  for (const [id, index, proposal] of [
    ['F006', 1, 'AP005'],
    ['F008', 2, 'AP007'],
    ['F002', 1, 'AP009'],
    ['F009', 0, 'AP010'],
  ]) {
    const p = proposals.find((x) => x.proposal_id === proposal)
    const film = films.find((f) => f.id === id)
    film.facts[index].value = p.value
    revisions.set(id + ':facts.' + index, proposalEvidence(p))
  }
  return revisions
}

function proposalEvidence(p) {
  const yearOnly = ['A008', 'A009', 'A013'].includes(p.asset_id)
  return {
    sources: [p.source_id],
    locator: p.document_identifier + ' · PDF p.' + p.pdf_pages.join('、') + ' · ' + p.proposal_id,
    status: p.asset_id === 'A015' ? '原厂文献镜像 · 仅供研究' : '原厂文献摘要 · 仅供研究',
    version: yearOnly ? '©' + p.document_date : p.document_date,
    conditions: [p.qualification],
  }
}

const parameterNames = {
  first_development: '首显',
  inherited_first_development: '沿用前帖首显',
  colour_development: '彩显',
  reexposure: '再曝光',
  duration_s: '时长',
  temperature_c: '温度',
  duration_role: '时长性质',
  temperature_mode: '温控方式',
  agitation: '搅拌',
  timer_start_event: '计时起点',
  drain_included: '计入排液',
  push_stage: '增感阶段',
  added_duration_s: '相对加时',
  baseline_duration_s: '基准时长',
  exposure_contexts: '曝光语境',
  exposure_index_numeric: '实拍 EI',
  exposure_note: '曝光说明',
  capture_pipeline: '数字采集',
  colour_correction_applied: '已校色',
  web_derivative: '网络版本',
  brand: '药液',
  dilution_raw: '稀释原文',
  inherited_colour_chemistry: '沿用前帖彩显药液',
  inheritance_status: '引用范围',
  exposure_indices: 'EI 组别',
  tank_preheated: '罐体预热',
  prewash_performed: '预洗',
  temperature_control: '温控',
  exposure_index: 'EI',
  lamp: '光源',
  duration_per_side_s: '每面时长',
  in_water: '水中进行',
  dilution_verbatim: '配比原文',
  dilution_semantics: '配比口径',
  colour_developer: '彩显液',
  same_first_developer_as: '首显液同记录',
  colour_temperature_c: '彩显温度',
  test_matrix: '试验组',
  ei: 'EI',
  colour_development_s: '彩显时长',
  first_developer_formula: '首显液说明',
  first_development_s: '首显时长',
  first_temperature_c: '首显温度',
  metering: '测光',
  filter: '滤镜',
  kit_brand: '套药品牌',
}
function parameters(data, path = [], labels = []) {
  return Object.entries(data).flatMap(([field, value]) => {
    const label = Array.isArray(data) ? '第 ' + (Number(field) + 1) + ' 组' : parameterNames[field]
    assert(label, field)
    const keys = [...path, field],
      names = [...labels, label]
    if (value !== null && typeof value === 'object') return parameters(value, keys, names)
    const unit = field.endsWith('_s') ? '秒' : field.endsWith('_c') ? '°C' : undefined
    const readings = {
      starting_point: '起始参考',
      maintained: '维持恒温',
      first_developer: '首显',
      unconfirmed: '口径未确认',
      'compressed WebP': '经压缩的 WebP 图片',
      'fluorescent tube': '荧光灯管',
    }
    return [
      {
        key: keys.join('.'),
        label: names.join(' · '),
        value: Object.hasOwn(readings, value) ? readings[value] : value,
        unit,
      },
    ]
  })
}

function addReversal({ evidence, provenance, documents }, articles, add) {
  const refs = new Map()
  const aliases = provenance.source_aliases
  for (const ref of evidence.sources) {
    const doc = documents.find((d) => d.id === ref.local_asset?.asset_id)
    refs.set(ref.id, { ...ref, document_version: doc ? (doc.version ?? '原件未标日期') : ref.document_version })
    const sid = ref.reuse_v01_source_id ?? ref.id
    aliases[ref.id] = sid
    if (!ref.reuse_v01_source_id) {
      const label = ref.id === 'R203' ? '历史说明镜像' : '作者试验'
      const fact = add(
        'source',
        sid,
        ref.title,
        label,
        ref.relevant_locator,
        [label],
        [],
        [],
        [],
        ref.url,
        'supplement',
      )
      fact('document_version', '文献版本', ref.document_version, {
        version: ref.document_version,
        status: '研究索引 · 原文未随包发行',
        locator: 'new_evidence.json · ' + ref.id,
        conditions: [ref.reuse],
      })
    }
    assert.equal(articles.get(sid).kind, 'source')
  }
  const sourceIds = (ids) => [...new Set(ids.map((id) => aliases[id]))]
  const targets = {
    'REV02-C01': ['ilford-bw-reversal', '原厂说明', '首显时长与正像明暗'],
    'REV02-C02': ['ilford-bw-reversal', '文献对照', '再曝光还要看光源与距离'],
    'REV02-C03': ['foma-reversal', '版本勘误', '2003 与 2026 年说明有哪些变化？'],
    'REV02-C04': ['orwo-un54', '原厂说明', '4186 指定的套药'],
    'REV02-C05': ['scala', '原厂说明', 'JOBO 旋转修正适用于哪套药？'],
    'REV02-C06': ['ecn2b', '文献对照', 'AHU 与色罩是两层不同的结构'],
    'REV02-C07': ['vision200t-e6', '作者试验', 'Filmkorn 如何记录增感'],
    'REV02-C08': ['5207-reversal', '同作者样片回访', '两次试验的扫描与翻拍差异'],
    'REV02-C09': ['aero-hybrid-reversal', '作者试验 · 多变量', '2024 年两轮试验同时改了哪些条件？'],
    'REV02-C10': ['aero-hybrid-reversal', '作者试验 · 失败记录', '2025 年的局部正负像问题'],
    'REV02-C11': ['aero-hybrid-reversal', '同作者系列试验', '更换首显液前后的观察'],
    'REV02-C12': ['aero-hybrid-reversal', '观察与解释', '区分原片、数字复制与观看感受'],
  }
  const runs = new Map(evidence.related_runs.map((o) => [o.id, o]))
  assert.equal(evidence.machine_executable, false)
  assert.equal(runs.size, 11)
  assert.equal(evidence.claims.length, 12)
  for (const c of evidence.claims) {
    assert.equal(c.machine_executable, false)
    assert.equal(c.extracted_procedure_completeness, 'incomplete')
    const [target, kind, title] = targets[c.id]
    const article = articles.get('proc-' + target)
    const sources = c.source_refs.map((id) => refs.get(id))
    const assertion_id = article.fact(c.id, title, c.statement, {
      sources: sourceIds(c.source_refs),
      status: kind + ' · 条件未齐，仅供研究',
      evidence_type: c.evidence_type,
      conditions: [...c.applies_to.film_version, c.applies_to.process_version],
      conflicts: [c.interpretation_limits],
      missing_fields: c.missing_fields,
      version: sources.map((s) => s.id + ' ' + s.document_version).join(' · '),
      locator: sources.map((s) => aliases[s.id] + ' / ' + s.id + ' · ' + s.relevant_locator).join(' ｜ '),
    })
    for (const runId of c.related_run_ids) {
      const r = runs.get(runId)
      assert.equal(r.machine_executable, false)
      assert.equal(r.process_completeness, 'incomplete')
      assert(r.source_refs.every((id) => c.source_refs.includes(id)))
      const { id, date, owner, film, process_label, outcome_reported, missing_fields } = r
      const list = (article.detail.observations ??= [])
      list.push({
        id,
        assertion_id,
        date,
        owner,
        film: film.replace('backing_variant未知', '背层版本未知'),
        process_label,
        outcome_reported,
        missing_fields,
        source_ids: sourceIds(r.source_refs),
        parameters: parameters(r.selected_reported_parameters),
        machine_executable: false,
      })
      runs.delete(runId)
    }
  }
  assert.equal(runs.size, 0)
  for (const id of ['ilford-bw-reversal', 'foma-reversal', 'scala', 'orwo-un54', 'aero-hybrid-reversal']) {
    const stages = id === 'aero-hybrid-reversal' ? 'colour_hybrid_reversal' : 'bw_reversal'
    articles.get('proc-' + id).detail.stages = evidence.conceptual_stage_structure[stages]
  }
}

const censusNotes = {
  C01: '历史商品名称、DX 和贴牌线索的原站。与开放仓库共用数据。',
  C02: '解释 DX 目录的起点、收录范围和排除项。工业与科研材料另查。',
  C05: '按摄影用途查找胶片。资料来自维基百科的在产与停产清单。',
  C06: '按胶片、药液或作者追踪冲洗实践。一个型号可以有多条试验记录。',
  C09: 'Wolfen 厂史及历年 Agfa、ORWO 总目录线索。厂史中的种类数没有按乳剂去重。',
  C10: '缩微材料的生产与销售时间。公告区分 1461、2462、2468、1433 四个片号及八种规格。',
  C14: '航空拍摄与复制用片的规格对照。不同片号有时只代表片基厚度差异。',
  C15: '医用 X 光胶片。核对感色性、涂布面与增感屏适配关系。',
  C16: '工业无损检测用胶片。核对射线响应、粒度与反差。',
  C17: '线路板图形转移与制版用途，需单独核查材料的响应范围。',
  C18: 'Idealine CPF 与 DPF 的制版和接触复制资料，关注影像极性与尺寸稳定性。',
  C19: '用于粒子径迹等科学记录，分开核查核乳剂、玻璃板与柔性支持体。',
  C20: '全息记录材料。核对激光波长、支持体与衍射效率。',
  C21: 'HARMAN、ILFORD 与 KENTMERE 的生产主体线索。品牌与制造商分别记录。',
  C22: 'Rochester 馆藏商业目录。可按年份查产品名称和销售规格。',
  C23: '日本国立科学博物馆 F-II400 实物记录，资料号 103311271003，标有 1976 年和量产身份。',
  C24: '中国彩色胶片馆藏与厂史书目。5241、2241、6241、7241 是同一正片系列的规格片号。',
}

function addHistory({ census, audit, provenance }, articles, add) {
  // A bibliography entry may point to more than one site. Reuse identical URLs.
  const byUrl = new Map(
    [...articles.values()].filter((a) => a.kind === 'source').map((a) => [a.detail.url, a.id]),
  )
  for (const c of census.sources) {
    const ids = []
    for (const link of c.links) {
      let id = byUrl.get(link.url)
      if (!id) {
        id = c.source_id
        assert(censusNotes[id], id)
        const fact = add(
          'source',
          id,
          link.title,
          '历史普查 · 来源索引',
          censusNotes[id],
          ['普查'],
          [],
          [],
          [],
          link.url,
          'supplement',
        )
        fact('checked_on', '索引核对日期', c.checked_on, {
          locator: 'Census_Sources_v0.3.json · ' + id,
          version: '普查 v0.3',
          status: '来源索引',
        })
        byUrl.set(link.url, id)
      }
      ids.push(id)
    }
    provenance.source_aliases[c.source_id] = ids
  }
  const chronology = articles.get('S038')
  assert.equal(chronology.detail.url, audit.source_url)
  chronology.detail.chronology = audit.literal_code_records.map((r) => ({
    code: r.literal_code,
    needs_review: r.needs_typographic_confirmation,
    locators: r.all_locators.map((l) => ({
      year: l.year_heading,
      bullet: l.bullet_ordinal,
      offset: l.offset_in_normalized_bullet,
    })),
  }))
  assert.equal(new Set(chronology.detail.chronology.map((c) => c.code)).size, 175)
  chronology.fact(
    'literal_codes',
    '年表怎么读',
    '记录 175 个原文四位数字串。年份指年表章节，序号指该章第几条。5738、5744 的排印仍待核对，未把缩写自动展开为新型号。',
    {
      locator: 'kodak_chronology_code_audit.json · literal_code_records',
      version: audit.research_date,
      status: '历史线索',
      conditions: ['片号会复用，不代表上市日期或独立材料。'],
    },
  )
}

export function integrateResearch(research, articles, add, pair) {
  addReversal(research, articles, add)
  pair('S060', 'R203')
  addHistory(research, articles, add)
  for (const { source, ...doc } of research.documents) {
    const article = articles.get(source)
    assert.equal(article.kind, 'source')
    assert.equal(new URL(doc.url).protocol, 'https:')
    const documents = (article.detail.documents ??= [])
    documents.push(doc)
  }
  // AP001/002 already cite the same pages on F001. AP006/008 are covered by REV02-C05/C04.
  const additions = { AP003: 'proc-ecn2b', AP004: 'F004', AP011: 'F010', AP012: 'proc-kodak-bw-cine-reversal' }
  for (const p of research.proposals) {
    const target = additions[p.proposal_id]
    if (target) articles.get(target).fact(p.proposal_id, p.field, p.value, proposalEvidence(p))
  }
  for (const [id, docId, page, label, value] of [
    [
      'proc-ecn2',
      'A004',
      '4–5',
      '设备与背层',
      '2020 年的 Module 7 面向连续冲洗机，结构图中的黑色防光晕背层可去除。辨认新旧材料时还要核对卷的版本。',
    ],
    [
      'proc-e6',
      'A022',
      '2',
      '两次显影之间',
      '首显先形成负银像。该镜像只收录第六版第一章，用于理解各浴作用，缺少完整操作规范。',
    ],
    [
      'proc-c41',
      'A020',
      '5',
      '设备与工作液',
      'Z-131 把小罐、旋转筒等不补充药液的批次处理单列，不能沿用补充式冲洗机的容量假设。',
    ],
    [
      'proc-print-positive',
      'A023',
      '3',
      'ECP-2E 的变化',
      '与 ECP-2D 相比，ECP-2E 省去第一次定影和声轨涂布。应按印片流程分别核对。',
    ],
    [
      'proc-vnf1',
      'A018',
      '1',
      '交叉冲洗的历史范围',
      '2001 年公告讨论指定 VNF-1 的 EASTMAN EKTACHROME 改走 ECN-2 后的染料稳定性问题。结论不能直接延伸到现代 5294。',
    ],
    [
      'S033',
      'A021',
      '1',
      '英文镜像',
      '英文 4185 标为 XII/2010，德文 4185 为 XI/2010。保留两个版本，不假设逐项等同。',
    ],
    [
      'C09',
      'V03A001',
      '18',
      'Wolfen 工厂',
      '馆史记录 1989 年约有 200 种 Filmsorten。此处沿用历史用语，未拆分乳剂、片基与规格。',
    ],
    [
      'proc-aerial-ar5-an6',
      'V03A002',
      '1',
      '同系列的不同代次',
      '2006 年 AS-57 收录 AEROCOLOR III 2444。不能用这一行的规格代替 AEROCOLOR IV 2460。',
    ],
  ]) {
    const d = research.documents.find((x) => x.id === docId)
    articles
      .get(id)
      .fact(docId, label, value, {
        sources: [d.source],
        locator: d.title + ' · PDF p.' + page,
        version: d.version,
        status: d.basis + '摘要 · 仅供研究',
      })
  }
  addFujiGuide(add, pair)
}
