import { strict as assert } from 'node:assert'
import { integrateResearch, reviseSeed } from './import-research.mjs'

// Short original Chinese reading notes only. PDF bytes and historical image assets
// stay in the research directory. A locator into the editorial seed is deliberately
// distinguished from a page actually inspected in an original document.
export function prepareArticles(
  { films, processes, sources, works, meta },
  docs,
  research,
  extend,
) {
  const articles = new Map()
  const revisions = reviseSeed({ films, sources, processes }, research)
  const version = '资料卡 v' + meta.version + ' · ' + meta.date
  const documentary = (code) => docs.find((d) => d.file_name.includes(code))
  const hp5 = documentary('HP5')
  const cs41 = documentary('Cs41')
  const kodak = documentary('5207')
  const ahu = documentary('AHU')
  assert.equal(sources.find((s) => s.id === 'S100').url, kodak.url)
  assert.equal(sources.find((s) => s.id === 'S059').url, ahu.url)

  function add(
    kind,
    id,
    title,
    subtitle,
    summary,
    tags,
    source_ids,
    questions = [],
    keywords = [],
    url = null,
    origin = 'editorial',
  ) {
    assert(!articles.has(id))
    if (url) assert(/^https?:$/.test(new URL(url).protocol))
    const detail = {
      source_ids: [...source_ids],
      related_ids: [],
      questions,
      url,
      facts: [],
    }
    articles.set(id, {
      id,
      kind,
      title,
      subtitle,
      summary,
      tags,
      keywords,
      detail,
      origin,
      fact,
    })
    return fact
    function fact(field_path, label, value, options = {}) {
      if (value == null || value === '') return
      options = { ...options, ...revisions.get(id + ':' + field_path) }
      const sids = options.sources ?? (kind === 'source' ? [id] : source_ids)
      if (kind !== 'source')
        for (const sid of sids)
          if (!detail.source_ids.includes(sid)) detail.source_ids.push(sid)
      const assertion_id = id + ':' + field_path.replaceAll('.', '-')
      const assertion = {
        id: assertion_id,
        entity_id: id,
        field_path,
        excerpt: String(value),
        source_ids: sids,
        version: options.version === undefined ? version : options.version,
        locator:
          options.locator ??
          'wiki_payload.json · ' +
            (kind === 'process' ? 'processes' : kind + 's') +
            '[' +
            id +
            '].' +
            field_path,
        status: options.status ?? '资料卡摘要 · 外部原文待逐项核对',
        conditions: options.conditions ?? [subtitle],
        conflicts: options.conflicts ?? [],
        missing_fields: options.missing_fields,
        evidence_type: options.evidence_type,
      }
      detail.facts.push({
        label,
        value: String(value),
        source_ids: sids,
        assertion_id,
        assertion,
      })
      return assertion_id
    }
  }

  const fromPdf = (sid, doc, locator, conditions, conflicts = []) => ({
    sources: [sid],
    version: doc === ahu ? null : doc.document_version,
    locator: doc.file_name + ' · ' + locator,
    status: '原厂文献事实摘要 · 不可直接执行',
    conditions,
    conflicts,
  })
  for (const film of films) {
    const fact = add(
      'film',
      film.id,
      film.title,
      film.category,
      film.summary,
      film.tags,
      film.source_ids,
      film.questions,
    )
    film.facts.forEach(({ label, value, source_ids }, i) => {
      const primary =
        film.id === 'F001'
          ? {
              0: fromPdf(
                'S100',
                kodak,
                'p.1 · Base / 介绍',
                ['2026 年 3 月技术表所述 AHU 版'],
                ['旧版 remjet 与新版沿用片号，分装身份需另证'],
              ),
              1: fromPdf('S100', kodak, 'p.1 · Exposure Indexes', [
                '5500 K 日光',
                '3200 K 须带 80A 滤镜',
              ]),
              3: fromPdf(
                'S059',
                ahu,
                'p.3 · Considerations for Filmmakers §1',
                ['VISION3 AHU', '跳漂'],
              ),
            }[i]
          : null
      fact('facts.' + i, label, value, primary ?? { sources: source_ids })
    })
    if (film.id === 'F001') {
      fact(
        'structure',
        '名称沿革',
        'VISION3 换用 AHU 时改了订货号，5207 和 7207 等片号沿用。仅凭片号无法确认旧库存或分装卷的结构。',
        fromPdf('S059', ahu, 'p.3 · Considerations for Filmmakers §3', [
          '新旧版本过渡期',
        ]),
      )
      fact(
        'processing',
        '原定工艺',
        '该版原厂技术表仍指定 ECN-2。没有 remjet 不能证明另一套工艺适用。',
        fromPdf('S100', kodak, 'p.2 · Processing', ['H-1-5207，2026 年 3 月']),
      )
    }
  }
  const note = add(
    'film',
    'pdf-hp5',
    'ILFORD HP5 Plus',
    '黑白负片 · 原厂资料补记',
    '从 35 mm 到页片，同一名称下的片基并不相同。原厂标称 ISO 和拍摄时采用的 EI 也要分开看。',
    ['ISO 400', '135', '120', '页片'],
    ['doc-hp5', 'S028'],
    ['手上的包装能否确认是 HP5 Plus？历史 HP5 不能只按名称合并。'],
    ['HP5+', '35mm', '黑白胶片'],
    null,
    'supplement',
  )
  const hp = (locator) =>
    fromPdf('doc-hp5', hp5, locator, ['HP5 Plus · 2018 年 11 月技术表'])
  note(
    'use',
    '用途',
    '这款高速黑白片面向运动、现场光与日常拍摄。',
    hp('p.1 · HP5 Plus'),
  )
  note(
    'rating',
    '感光度',
    '标称 ISO 400/27°。说明中的实用曝光指数来自拍摄评价；实际拍摄 EI 需由拍摄者记录。',
    hp('p.1 · Exposure Rating'),
  )
  note(
    'base',
    '片基与幅面',
    '35 mm 使用 0.125 mm 醋酸片基，120 卷片使用 0.110 mm 透明醋酸片基，页片使用 0.180 mm 聚酯片基。',
    hp('p.1 · 35mm / roll / sheet film'),
  )
  note(
    'equipment',
    '显影条件',
    '技术表区分间歇、连续搅拌和未预洗的旋转处理。必须核对设备、显影液及稀释条件。',
    hp('p.3 · Development Times'),
  )

  const extraTerms = {
    'proc-bleach-bypass': ['漂白旁路', '跳漂', '留银'],
    'proc-ahu-bleach-bypass': ['漂白旁路', '跳漂', '留银'],
    'proc-e6-film-in-c41': ['交叉冲洗', '交叉负冲', '正片负冲'],
    'proc-c41-film-in-e6': ['交叉冲洗', '负片正冲'],
    'proc-ecn2-film-in-c41': ['交叉冲洗'],
    'proc-5207-reversal': ['交叉冲洗'],
    'proc-ilford-bw-reversal': ['黑白反转'],
    'proc-foma-reversal': ['黑白反转'],
  }
  for (const p of processes) {
    const fact = add(
      'process',
      p.id,
      p.name,
      p.family + ' · 仅供研究',
      p.key_point,
      [p.family],
      p.source_ids,
      [],
      extraTerms[p.id] ?? [],
    )
    const conditions = [p.input, p.evidence_status]
    for (const [key, label] of Object.entries({
      input: '材料',
      output: '目标',
      evidence_status: '资料依据',
      key_point: '研究要点',
      limitations: '适用边界',
    })) {
      fact(key, label, p[key], {
        conditions,
        status: '工艺研究 · ' + p.evidence_status + ' · 不可执行',
      })
    }
    if (p.id === 'proc-c41') {
      fact(
        'capacity',
        '套药版本 · Cs41',
        '液体套药说明的常规容量表将 960 ml 工作液对应到 8 卷 135-36 或 120。封面另写最多 24 卷，扩容讨论另有条件。无法据此推算本批次余量。',
        fromPdf(
          'doc-cs41',
          cs41,
          'p.2 · Solution Capacities / More Chemistry Capacity；p.1 封面',
          ['Cs41 液体套药 9/26', '960 ml，135-36 或 120'],
          ['常规表和扩容上限条件不同'],
        ),
      )
    }
  }
  for (const w of works) {
    const fact = add(
      'work',
      w.id,
      w.title,
      String(w.year) + ' · 参考作品',
      w.film_or_process,
      [],
      w.source_ids,
    )
    fact('film_or_process', '材料关系', w.film_or_process, {
      conditions: [w.note],
    })
    fact('note', '证据边界', w.note)
    fact('confidence', '研究者评注', w.confidence)
  }
  for (const s of sources) {
    const fact = add(
      'source',
      s.id,
      s.title,
      s.owner + ' · ' + s.category,
      s.coverage,
      [s.category],
      [],
      [],
      [],
      s.url,
    )
    for (const [key, label] of Object.entries({
      verification: '查阅状态',
      quality_notes: '核对说明',
      access: '获取范围',
      checked_on: '记录日期',
      reuse: '使用范围',
    })) {
      fact(key, label, s[key], { status: '来源索引 · ' + s.verification })
    }
  }
  for (const [id, doc, title, summary] of [
    [
      'doc-hp5',
      hp5,
      'HP5 Plus · Technical Information',
      '感光度、片基与不同设备的显影条件。',
    ],
    [
      'doc-cs41',
      cs41,
      'Cs41 · Color Simplified 2-Bath Process',
      '套药版本、工作液常规容量与扩容说明。',
    ],
  ]) {
    const fact = add(
      'source',
      id,
      title,
      doc.publisher,
      summary,
      ['原厂文献补记'],
      [],
      [],
      [],
      doc.url,
      'supplement',
    )
    for (const [k, label] of [
      ['document_version', '文献版本'],
      ['download_date', '获取日期'],
      ['sha256', '研究原件校验值'],
    ]) {
      fact(k, label, doc[k], {
        version: doc.document_version,
        locator: 'Sources_Manifest.json · ' + doc.file_name + ' · ' + k,
        status: '研究原件元数据',
      })
    }
  }
  const link = (id, target) => {
    const item = articles.get(id)
    assert(item && articles.has(target), id + ' → ' + target)
    if (!item.detail.related_ids.includes(target))
      item.detail.related_ids.push(target)
  }
  const pair = (a, b) => {
    link(a, b)
    link(b, a)
  }
  for (const film of films)
    for (const proc of film.process_ids) pair(film.id, proc)
  pair('F011', 'W001')
  pair('F011', 'W002')
  pair('proc-e6', 'W002')
  pair('proc-bleach-bypass', 'proc-ahu-bleach-bypass')
  pair('proc-ecn2', 'proc-ecn2b')
  integrateResearch(research, articles, add, pair)
  extend?.(articles, add)
  const ids = new Set()
  for (const item of articles.values()) {
    for (const sid of item.detail.source_ids) {
      assert.equal(articles.get(sid)?.kind, 'source')
      link(sid, item.id)
    }
    for (const f of item.detail.facts) {
      assert(!ids.has(f.assertion_id))
      ids.add(f.assertion_id)
    }
  }
  return [...articles.values()]
}
