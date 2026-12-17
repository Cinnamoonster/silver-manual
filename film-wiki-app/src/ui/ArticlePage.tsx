import React, { useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native'
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  FileText,
  ArrowUpRight,
  Link2,
  Package,
} from 'lucide-react-native'
import type { Article, Assertion, Catalog, Kind, ReadingLink, Section, Summary } from '../catalog'
import { formatProductionStatusBadge } from '../filmFilter'
import { C, Body, Fold, Page, Btn, Link, IconBtn, style as s } from './kit'
import { FONT, PALETTE, TYPE } from './theme'
import { BrandMark } from './BrandMark'
import { Carton } from './Carton'
import { Specimen } from './Specimen'
import { ExhibitLink, type Exhibit } from './Exhibits'
import { Entry, filmIntro, filmReference, kinds, sectionTitles, short } from './LibraryEntries'
import { Research, Stages } from './Research'
import { ReadingTrail, type TrailProps } from './ReadingTrail'
import {
  cleanLocator,
  formatLinkBadge,
  friendlyFactLabel,
  isArchivalMetadataFact,
} from './copyFilter'

type Fact = Article['facts'][number]
type Navigation = { a: Article; open: (id: string) => void }
type Reading = { exhibit?: Exhibit; read: (exhibit: Exhibit) => void }

function extractFilmQuickSpecs(a: Article) {
  const hay = [a.title, a.subtitle, ...a.tags, ...a.facts.map((f) => `${f.label} ${f.value}`)].join(' ')
  const isoFact = a.facts.find((f) => /感光度|ISO|EI/i.test(f.label))
  const isoMatch =
    /(?:ISO|EI)\s*\d{2,4}(?:\s*\/\s*\d+°)?/i.exec(isoFact?.value ?? '') ||
    /(?:ISO|EI)\s*\d{2,4}/i.exec(a.tags.join(' ')) ||
    /(?:ISO|EI)\s*\d{2,4}/i.exec(hay)
  const iso = isoMatch ? isoMatch[0].replace(/\s+/g, ' ').toUpperCase() : '未标明'

  const procFact = a.facts.find((f) => /工艺|冲洗/i.test(f.label))
  const procTag = a.tags.find((t) => /^(C-41|CN-16|E-6|ECN-2|ECP-2|AN-6|K-14|黑白)/i.test(t))
  let process = procTag || ''
  if (!process && procFact) {
    const pm = /(C-41|CN-16|E-6|ECN-2|ECP-2|K-14|黑白反转|黑白负片|彩色负片|彩色反转)/i.exec(procFact.value)
    process = pm ? pm[0] : procFact.value.slice(0, 12)
  }
  if (!process) {
    if (/黑白反转/.test(hay)) process = '黑白反转'
    else if (/黑白/.test(hay)) process = '常规黑白'
    else if (/反转|正片|E-6/i.test(hay)) process = 'E-6'
    else if (/ECN-2|电影.*负/i.test(hay)) process = 'ECN-2'
    else if (/C-41|彩.*负/i.test(hay)) process = 'C-41'
    else process = '见正文说明'
  }

  let filmType = '传统银盐'
  if (/C-41.*黑白|染料.*黑白|XP2/i.test(hay)) filmType = 'C-41 染料黑白'
  else if (/电影.*正片|拷贝正片/.test(hay)) filmType = '电影拷贝正片'
  else if (/电影.*负|VISION3|5207|REALA 500D/i.test(hay)) filmType = '电影彩色负片'
  else if (/黑白红外|Infrared/i.test(hay)) filmType = '黑白红外'
  else if (/原生黑白反转|SCALA|R100/i.test(hay)) filmType = '黑白反转片'
  else if (/彩色反转|正片|Velvia|Provia|Astia|Sensia|Ektachrome/i.test(hay)) filmType = '彩色反转片'
  else if (/彩色负片|彩负|Portra|Gold|Superia|Fujicolor|乐凯 C|Aerocolor/i.test(hay)) filmType = '彩色负片'
  else if (/黑白/.test(hay)) filmType = '黑白负片'

  const fmtList = ['135', '120', '220', '127', '页片', '16 mm', '35 mm'].filter((fmt) =>
    a.tags.some((t) => t.toLowerCase() === fmt.toLowerCase()) ||
    new RegExp(`(?:^|\\s|、|/|，)${fmt.replace(' ', '\\s*')}(?:$|\\s|、|/|，|卷)`).test(hay),
  )
  const formats = fmtList.length ? fmtList.slice(0, 3).join(' · ') : '见正文规格'

  return [
    { label: '类型', value: filmType },
    { label: '标称感光度', value: iso },
    { label: '标准工艺', value: process },
    { label: '常见画幅', value: formats },
  ]
}

function FilmSpecsCard({ a }: { a: Article }) {
  const specs = useMemo(() => extractFilmQuickSpecs(a), [a])
  const statusInfo = useMemo(
    () => (a.productionStatus ? formatProductionStatusBadge(a.productionStatus) : null),
    [a.productionStatus],
  )
  const statusPalette = statusInfo
    ? {
        green: { bg: PALETTE.greenBg, fg: PALETTE.green, border: PALETTE.greenBorder },
        amber: { bg: PALETTE.amberBg, fg: PALETTE.amber, border: PALETTE.amberBorder },
        blue: { bg: PALETTE.slateBg, fg: PALETTE.slate, border: PALETTE.slateBorder },
        muted: { bg: PALETTE.well, fg: PALETTE.hint, border: PALETTE.border },
      }[statusInfo.tone]
    : null
  return (
    <View
      testID="film-quick-specs"
      style={{
        backgroundColor: PALETTE.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: PALETTE.border,
        padding: 12,
        gap: 10,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          rowGap: 10,
          columnGap: 10,
        }}
      >
        {specs.map((item) => (
          <View
            key={item.label}
            style={{
              width: '48%',
              backgroundColor: PALETTE.paperWarm,
              borderRadius: 8,
              paddingHorizontal: 10,
              paddingVertical: 8,
              gap: 3,
            }}
          >
            <Text style={TYPE.kicker}>{item.label}</Text>
            <Text
              style={{
                fontFamily: /^[A-Z0-9\s·/-]+$/i.test(item.value) ? FONT.mono : FONT.sans,
                fontSize: 14,
                fontWeight: '700',
                color: PALETTE.ink,
              }}
              numberOfLines={1}
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>
      {statusInfo && statusPalette && (
        <View
          testID="film-production-status"
          style={{
            backgroundColor: statusPalette.bg,
            borderColor: statusPalette.border,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 8,
            gap: 3,
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: statusPalette.fg }}>
            {statusInfo.full}
          </Text>
          {!!a.productionStatus?.note && (
            <Text style={{ fontSize: 12, lineHeight: 17, color: PALETTE.inkSoft }}>
              {a.productionStatus.note}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}

function Citation({ a, f, e, open }: Navigation & { f: Fact; e?: Assertion }) {
  const [show, set] = useState(false)
  const ids = [...new Set([...f.source_ids, ...(e?.source_ids ?? [])])]
  const limited = !!e?.conflicts.length || !!e?.missing_fields?.length
  const reference = a.kind === 'film' ? filmReference(a, f, e).label : ''
  const fields = e
    ? ([
        ['原文定位', e.locator],
        ['文献或资料版次', e.version || '原件未标明'],
        ['适用条件', e.conditions.join('\n')],
        ['证据摘录', e.excerpt !== f.value ? e.excerpt : ''],
        ['差异与限制', e.conflicts.join('\n')],
        ['尚缺信息', e.missing_fields?.join('、')],
        ['核对状态', e.status],
      ] as const)
    : []
  return (
    <View>
      <Pressable
        testID={'library-evidence-' + f.assertion_id}
        accessibilityRole="button"
        accessibilityLabel={reference ? f.label + '的出处，' + reference : f.label + '的出处与限制'}
        accessibilityState={{ expanded: show }}
        onPress={() => set(!show)}
        style={[s.row, { minHeight: 36, gap: 6 }]}
      >
        <FileText size={14} color={limited ? C.accent : C.hint} />
        <Text style={[s.muted, { color: limited ? C.accent : C.hint, fontSize: 12.5, flexShrink: 1 }]}>
          {friendlyFactLabel(f.label)} ·{' '}
          {reference || (
            <>
              {show ? '收起出处' : limited ? '查看出处与限制' : '查看出处'}
              {ids.length > 1 ? ' ' + ids.length + ' 份' : ids.length === 1 ? ' ' + ids[0] : ''}
            </>
          )}
        </Text>
        {show ? <ChevronDown color={C.hint} size={14} /> : <ChevronRight size={14} color={C.hint} />}
      </Pressable>
      {show && (
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderLeftColor: PALETTE.borderStrong,
            borderLeftWidth: 2,
            backgroundColor: PALETTE.paperWarm,
            borderRadius: 6,
            gap: 9,
            marginBottom: 8,
          }}
        >
          {!e && <Body muted>未收录这条资料的定位与适用条件。</Body>}
          {fields.map(([name, value]) =>
            value ? (
              <View key={name} style={{ gap: 3 }}>
                <Text
                  style={[
                    s.meta,
                    { color: name === '差异与限制' || name === '尚缺信息' ? C.accent : C.hint },
                  ]}
                >
                  {name}
                </Text>
                <Body css={{ fontSize: 13.5, lineHeight: 20 }}>{value}</Body>
              </View>
            ) : null,
          )}
          {ids.map((id) => {
            if (id === a.id)
              return a.url ? (
                <Link key={id} url={a.url} title="打开本页原文" />
              ) : (
                <Body key={id} muted>
                  本页出处 · {id}
                </Body>
              )
            const source = a.sources.find((src) => src.id === id)
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={() => open(id)}
                style={[
                  s.row,
                  { minHeight: 40, borderTopColor: C.line, borderTopWidth: 1, paddingTop: 8 },
                ]}
              >
                <Text
                  style={{ fontSize: 14, lineHeight: 20, fontWeight: '600', flex: 1, color: C.green }}
                >
                  {id}　{source?.title ?? '查看出处'}
                </Text>
                <ArrowUpRight color={C.green} size={16} />
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}

function leadFacts(a: Article, facts: Fact[], evidence: ReadonlyMap<string, Assertion>) {
  if (a.section === 'packaging') {
    const interesting = facts.filter((f) => !isArchivalMetadataFact(f.label))
    const archival = facts.filter((f) => isArchivalMetadataFact(f.label))
    const ordered = [...interesting, ...archival]
    const first = interesting.length ? interesting.slice(0, 4) : ordered.slice(0, 3)
    const firstSet = new Set(first)
    return { first, rest: ordered.filter((f) => !firstSet.has(f)) }
  }
  const preferred: Partial<Record<Kind, string[]>> = {
    film: ['base'],
    process: ['input', 'output', 'limitations'],
    source: ['verification', 'quality_notes', 'literal_codes', ...a.documents.map((d) => d.id)],
    raw: ['DX full', 'Name', 'Manufacturer'],
  }
  const preferredFields = preferred[a.kind] ?? []
  const ordered = preferredFields.flatMap(
    (field) => facts.find((f) => evidence.get(f.assertion_id)?.field_path === field) ?? [],
  )
  const first = new Set(
    a.kind === 'film' && ordered.length ? ordered : [...new Set([...ordered, ...facts])].slice(0, 3),
  )
  return { first: [...first], rest: facts.filter((f) => !first.has(f)) }
}

const relationTone: Record<
  ReadingLink['relation'],
  { fg: string; bg: string; border: string }
> = {
  same: { fg: PALETTE.green, bg: PALETTE.greenBg, border: PALETTE.greenBorder },
  candidate: { fg: PALETTE.amber, bg: PALETTE.amberBg, border: PALETTE.amberBorder },
  different: { fg: PALETTE.accent, bg: PALETTE.accentBg, border: PALETTE.accentBorder },
  series: { fg: PALETTE.slate, bg: PALETTE.slateBg, border: PALETTE.slateBorder },
  context: { fg: PALETTE.green, bg: PALETTE.greenBg, border: PALETTE.greenBorder },
  documented: { fg: PALETTE.inkSoft, bg: PALETTE.well, border: PALETTE.border },
}

function LinkedEntry({
  item,
  links,
  catalog,
  open,
  compact = false,
}: {
  item: Summary
  links?: ReadingLink[]
  catalog: Catalog
  open: (id: string) => void
  compact?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const evidenceIds = useMemo(
    () => (links ? [...new Set(links.flatMap((l) => l.evidence_ids))] : []),
    [links],
  )
  const claims = useMemo(
    () => (expanded && evidenceIds.length ? catalog.assertions(evidenceIds) : []),
    [catalog, evidenceIds, expanded],
  )
  if (!links?.length || compact) return <Entry item={item} open={open} />
  return (
    <View testID={'library-linked-' + item.id}>
      <Entry item={item} open={open} />
      <View
        style={{
          marginTop: -4,
          marginBottom: 10,
          marginLeft: 10,
          paddingLeft: 12,
          paddingVertical: 6,
          borderLeftWidth: 2,
          borderLeftColor: PALETTE.border,
          gap: 6,
        }}
      >
        {links.map((link, idx) => {
          const tone = relationTone[link.relation]
          const badge = formatLinkBadge(link)
          return (
            <View key={link.relation + '-' + link.label + '-' + idx} style={{ gap: 4 }}>
              <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
                <View
                  style={{
                    backgroundColor: tone.bg,
                    borderColor: tone.border,
                    borderWidth: 1,
                    borderRadius: 5,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: tone.fg }}>{badge}</Text>
                </View>
                {idx === 0 && evidenceIds.length > 0 && (
                  <Pressable
                    testID={'library-link-evidence-' + item.id}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setExpanded(!expanded)}
                    style={[s.row, { minHeight: 28, gap: 4 }]}
                  >
                    <Link2 size={13} color={C.hint} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: C.hint }}>
                      {expanded ? '收起依据' : '依据 ' + evidenceIds.length}
                    </Text>
                    {expanded ? (
                      <ChevronDown size={13} color={C.hint} />
                    ) : (
                      <ChevronRight size={13} color={C.hint} />
                    )}
                  </Pressable>
                )}
              </View>
              <Text style={[s.muted, { fontSize: 12.5, lineHeight: 18 }]}>{link.scope}</Text>
            </View>
          )
        })}
        {expanded && evidenceIds.length > 0 && (
          <View
            testID={'library-link-claims-' + item.id}
            style={{
              backgroundColor: PALETTE.paperWarm,
              borderColor: PALETTE.border,
              borderWidth: 1,
              borderRadius: 8,
              padding: 10,
              gap: 8,
            }}
          >
            {claims.length === 0 ? (
              <Body muted>暂无可展开的引用摘录。</Body>
            ) : (
              claims.map((c) => {
                const sourceCaption = cleanLocator(
                  [c.locator, c.version].filter(Boolean).join(' · '),
                )
                return (
                  <View key={c.id} style={[s.divider, { paddingBottom: 8, gap: 4 }]}>
                    <Body css={{ fontSize: 13.5, lineHeight: 20 }}>{c.excerpt}</Body>
                    {!!sourceCaption && (
                      <Text style={[s.meta, { color: C.hint, letterSpacing: 0 }]}>
                        {sourceCaption}
                      </Text>
                    )}
                    {c.conflicts.length > 0 && (
                      <Text style={[s.muted, { fontSize: 12, color: C.accent }]}>
                        注：{c.conflicts.join('；')}
                      </Text>
                    )}
                  </View>
                )
              })
            )}
          </View>
        )}
      </View>
    </View>
  )
}

function PackagingGallery({
  items,
  open,
}: {
  items: Summary[]
  open: (id: string) => void
}) {
  return (
    <View testID="film-packaging-gallery" style={{ gap: 8 }}>
      <View style={s.spread}>
        <Text style={TYPE.sectionTitle}>历代外包装档案</Text>
        <Text style={TYPE.caption}>共 {items.length} 件 · 左右滑动翻看</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
      >
        {items.map((item) => (
          <Pressable
            key={item.id}
            testID={'library-packaging-tile-' + item.id}
            accessibilityRole="button"
            onPress={() => open(item.id)}
            style={({ pressed }) => ({
              width: 152,
              backgroundColor: PALETTE.card,
              borderColor: PALETTE.border,
              borderWidth: 1,
              borderRadius: 11,
              padding: 10,
              gap: 7,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Carton item={item} height={74} />
            <View style={{ gap: 2 }}>
              <Text
                style={{ fontFamily: FONT.mono, fontSize: 11, fontWeight: '700', color: PALETTE.accent }}
                numberOfLines={1}
              >
                {item.subtitle}
              </Text>
              <Text
                style={{ fontFamily: FONT.sans, fontSize: 13, fontWeight: '700', color: PALETTE.ink }}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              {item.tags.length > 1 && (
                <Text style={{ fontSize: 11, color: PALETTE.hint }} numberOfLines={1}>
                  {item.tags.slice(1, 3).join(' · ')}
                </Text>
              )}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

function PackagingPlacard({ a }: { a: Article }) {
  const displayTags = a.tags.slice(1)
  return (
    <View
      testID={'library-placard-' + a.id}
      style={{
        backgroundColor: PALETTE.card,
        borderColor: PALETTE.border,
        borderWidth: 1,
        borderLeftColor: PALETTE.accent,
        borderLeftWidth: 3,
        borderRadius: 10,
        paddingHorizontal: 13,
        paddingVertical: 11,
        gap: 8,
      }}
    >
      <View style={[s.row, { gap: 6 }]}>
        <Package size={15} color={PALETTE.accent} />
        <Text style={[TYPE.kicker, { color: PALETTE.accent }]}>包装实物记录</Text>
      </View>
      {displayTags.length > 0 && (
        <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
          {displayTags.map((tag) => (
            <View
              key={tag}
              style={{
                backgroundColor: PALETTE.well,
                borderRadius: 5,
                paddingHorizontal: 8,
                paddingVertical: 3,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: PALETTE.ink }}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const headings: Record<Kind, string> = {
  film: '材料与规格详情',
  process: '工艺与适用范围',
  raw: '目录原文',
  work: '用材与出处',
  source: '资料要点',
}
const sectionHeadings: Record<Section, string> = {
  story: '补充记录',
  brand: '品牌档案要点',
  packaging: '包装要点',
}

function Chapters({
  a,
  open,
  catalog,
  reader,
  exhibit,
  read,
}: Navigation & Reading & { catalog: Catalog; reader: React.RefObject<ScrollView | null> }) {
  const [expanded, setExpanded] = useState(false)
  const offsets = useRef<Record<string, number>>({})
  const place = (section: string) => (event: LayoutChangeEvent) => {
    offsets.current[section] = event.nativeEvent.layout.y
  }
  const evidence = useMemo(
    () => new Map(catalog.assertions(a.facts.map((f) => f.assertion_id)).map((e) => [e.id, e])),
    [a, catalog],
  )
  const intro =
    a.kind === 'film'
      ? filmIntro(a)
      : a.section === 'story'
        ? a.facts.find((f) => f.assertion_id === a.id + ':body') ??
          a.facts.find((f) => f.value.trim().startsWith(a.summary.trim()))
        : a.facts.find((f) => f.value.trim() === a.summary.trim())
  const lead = intro?.value ?? (a.kind === 'film' ? '' : a.summary)
  const { first, rest } = leadFacts(
    a,
    a.facts.filter((f) => f !== intro),
    evidence,
  )
  const name = a.kind === 'film' ? short(a.title) : a.title
  const scope = a.kind === 'film' && intro ? evidence.get(intro.assertion_id) : undefined
  const context =
    scope?.status.includes('历史手册') && scope.version
      ? scope.version
      : scope?.conditions.filter((v) => v !== a.title && v !== a.subtitle).join('　')
  const related = a.related.filter((item) => item.id !== a.id)
  const linksByTarget = useMemo(() => {
    const map = new Map<string, ReadingLink[]>()
    for (const link of a.links ?? []) {
      const bucket = map.get(link.id) ?? []
      bucket.push(link)
      map.set(link.id, bucket)
    }
    return map
  }, [a.links])
  const factHeading = a.section ? sectionHeadings[a.section] : headings[a.kind]
  const research = a.observations.length
    ? '研究记录'
    : a.chronology.length
      ? '年表片号'
      : a.documents.length
        ? '原件版次'
        : ''
  const scrollTo = (section: string) =>
    reader.current?.scrollTo({ y: offsets.current[section] ?? 0, animated: false })

  const relatedProcesses = related.filter((x) => x.kind === 'process')
  const relatedStories = related.filter((x) => x.kind === 'source' && x.section === 'story')
  const relatedPackaging = related.filter((x) => x.kind === 'source' && x.section === 'packaging')
  const relatedBrands = related.filter((x) => x.kind === 'source' && x.section === 'brand')
  const relatedFilms = related.filter((x) => x.kind === 'film')
  const relatedWorks = related.filter((x) => x.kind === 'work')
  const relatedRaw = related.filter((x) => x.kind === 'raw')
  const relatedSources = related.filter((x) => x.kind === 'source' && !x.section)

  const isFilmPage = a.kind === 'film'
  const allDisplayFacts = [...first, ...(expanded ? rest : [])]

  const renderFactRow = (f: Fact, idx: number, total: number) => {
    const e = evidence.get(f.assertion_id)
    const limited = !!e?.conflicts.length || !!e?.missing_fields?.length
    const inlineCite = !isFilmPage && (a.section !== 'packaging' || limited)
    return (
      <View
        key={f.assertion_id}
        testID={'library-fact-' + f.assertion_id}
        style={{
          paddingVertical: 10,
          borderBottomWidth: idx < total - 1 ? 1 : 0,
          borderBottomColor: PALETTE.border,
          gap: 4,
        }}
      >
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: PALETTE.ink }}>
          {friendlyFactLabel(f.label)}
        </Text>
        <Body css={{ fontSize: 14.5, lineHeight: 22, color: PALETTE.inkSoft }}>{f.value}</Body>
        {inlineCite && <Citation {...{ a, f, open }} e={e} />}
      </View>
    )
  }

  return (
    <View testID={'library-detail-' + a.id} style={{ gap: 16 }}>
      {isFilmPage && <Specimen a={a} sources={() => scrollTo('archival')} />}
      {a.section === 'packaging' && (
        <>
          <Specimen a={a} packagingMode sources={() => scrollTo('archival')} />
          <PackagingPlacard a={a} />
        </>
      )}
      {a.section === 'brand' && (
        <View style={{ paddingTop: 4 }}>
          <BrandMark brandId={a.id} title={a.title} size="lg" />
        </View>
      )}

      {/* Title & Editorial Lead */}
      <View style={{ gap: 6 }}>
        <Text
          style={[
            TYPE.kicker,
            {
              color: isFilmPage || a.section === 'story' ? PALETTE.green : PALETTE.accent,
            },
          ]}
        >
          {a.subtitle}
        </Text>
        <Text selectable style={TYPE.pageTitle}>
          {name}
        </Text>
        {name !== a.title && (
          <Text style={[TYPE.sectionTitle, { color: PALETTE.inkSoft }]}>
            {a.title.slice(a.title.indexOf('：') + 1)}
          </Text>
        )}
        {!!lead && (
          <View testID={intro ? 'library-fact-' + intro.assertion_id : undefined} style={{ marginTop: 2 }}>
            <Body
              css={
                a.section === 'story'
                  ? { fontSize: 15.5, lineHeight: 27, color: PALETTE.ink }
                  : { fontSize: 15, lineHeight: 24, color: PALETTE.inkSoft }
              }
            >
              {lead}
            </Body>
            {!!context && (
              <Text style={[TYPE.caption, { marginTop: 6 }]}>{context}</Text>
            )}
          </View>
        )}
        {a.url && <Link title="打开来源原文" url={a.url} />}
      </View>

      {/* Core 4-Cell Quick Specs for Films */}
      {isFilmPage && <FilmSpecsCard a={a} />}

      {exhibit && <ExhibitLink {...{ exhibit, read }} work={a.kind === 'work' ? a.id : undefined} />}

      {/* Material & Technical Details Card */}
      {first.length > 0 && (
        <View
          style={{
            backgroundColor: PALETTE.card,
            borderRadius: 13,
            borderWidth: 1,
            borderColor: PALETTE.border,
            paddingHorizontal: 14,
            paddingTop: 12,
            paddingBottom: 6,
          }}
        >
          <View
            style={[
              s.spread,
              { paddingBottom: 9, borderBottomWidth: 1, borderBottomColor: PALETTE.border },
            ]}
          >
            <Text style={TYPE.sectionTitle}>{factHeading}</Text>
            {a.facts.length > 0 && (
              <Text style={TYPE.kicker}>{a.facts.length} 项记录</Text>
            )}
          </View>
          {allDisplayFacts.map((f, idx) => renderFactRow(f, idx, allDisplayFacts.length))}
          {rest.length > 0 && (
            <Pressable
              testID="library-all-facts"
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setExpanded(!expanded)}
              style={[
                s.spread,
                {
                  minHeight: 46,
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderTopColor: PALETTE.border,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: PALETTE.ink }}>
                  {expanded
                    ? '收起其余资料'
                    : a.section === 'packaging'
                      ? `展开其余 ${rest.length} 条包装记录`
                      : `展开其余 ${rest.length} 条规格说明`}
                </Text>
                {!expanded && (
                  <Text style={TYPE.caption} numberOfLines={1}>
                    {rest.map((f) => friendlyFactLabel(f.label)).join(' · ')}
                  </Text>
                )}
              </View>
              {expanded ? (
                <ChevronDown color={PALETTE.hint} size={17} />
              ) : (
                <ChevronRight color={PALETTE.hint} size={17} />
              )}
            </Pressable>
          )}
        </View>
      )}

      {!!a.stages.length && (
        <View testID="library-section-stages" onLayout={place('stages')}>
          <Stages a={a} />
        </View>
      )}

      {!!research && (
        <View testID="library-section-research" onLayout={place('research')} style={{ gap: 16 }}>
          <Research {...{ a, open, evidence }} />
        </View>
      )}

      {/* Mainline Reading Links: Process, Stories, Packaging Gallery, Brand, Related Films & Works */}
      {relatedProcesses.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={TYPE.sectionTitle}>适用与参考工艺</Text>
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: PALETTE.border,
              paddingHorizontal: 12,
            }}
          >
            {relatedProcesses.map((item) => (
              <Entry key={item.id} item={item} open={open} />
            ))}
          </View>
        </View>
      )}

      {relatedStories.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={TYPE.sectionTitle}>相关故事</Text>
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: PALETTE.border,
              paddingHorizontal: 12,
            }}
          >
            {relatedStories.map((item) => (
              <Entry key={item.id} item={item} open={open} />
            ))}
          </View>
        </View>
      )}

      {relatedPackaging.length > 0 && (
        <PackagingGallery items={relatedPackaging} open={open} />
      )}

      {relatedBrands.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={TYPE.sectionTitle}>所属品牌</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {relatedBrands.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => open(item.id)}
                style={({ pressed }) => [
                  s.row,
                  {
                    backgroundColor: PALETTE.card,
                    borderColor: PALETTE.border,
                    borderWidth: 1,
                    borderRadius: 10,
                    paddingVertical: 8,
                    paddingLeft: 8,
                    paddingRight: 13,
                    gap: 9,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <BrandMark brandId={item.id} title={item.title} size="sm" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: PALETTE.ink }}>{item.title}</Text>
                <ChevronRight size={15} color={PALETTE.hint} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {relatedFilms.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={TYPE.sectionTitle}>相关胶片</Text>
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: PALETTE.border,
              paddingHorizontal: 12,
            }}
          >
            {relatedFilms.map((item) => (
              <Entry key={item.id} item={item} open={open} />
            ))}
          </View>
        </View>
      )}

      {relatedWorks.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={TYPE.sectionTitle}>影像作品</Text>
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: PALETTE.border,
              paddingHorizontal: 12,
            }}
          >
            {relatedWorks.map((item) => (
              <Entry key={item.id} item={item} open={open} />
            ))}
          </View>
        </View>
      )}

      {/* Archival & Provenance Drawer (Citations, Sources, Raw Directory, Open Questions) */}
      {(a.sources.length > 0 ||
        relatedRaw.length > 0 ||
        relatedSources.length > 0 ||
        a.questions.length > 0 ||
        (isFilmPage && a.facts.length > 0)) && (
        <View
          testID="library-section-sources"
          onLayout={place('archival')}
          style={{
            backgroundColor: PALETTE.well,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: PALETTE.border,
            paddingHorizontal: 14,
            paddingVertical: 4,
          }}
        >
          <Fold
            title="档案考据与文献出处"
            badge={
              [
                a.sources.length ? `${a.sources.length} 文献` : '',
                relatedRaw.length ? `${relatedRaw.length} 目录` : '',
              ]
                .filter(Boolean)
                .join(' · ') || '查证'
            }
          >
            {isFilmPage && a.facts.length > 0 && (
              <View style={{ gap: 4 }}>
                <Text style={TYPE.kicker}>逐条规格出处与限定条件</Text>
                {a.facts.map((f) => (
                  <Citation
                    key={f.assertion_id}
                    {...{ a, f, open }}
                    e={evidence.get(f.assertion_id)}
                  />
                ))}
              </View>
            )}
            {a.sources.length > 0 && (
              <View style={{ gap: 4 }}>
                <Text style={TYPE.kicker}>主要参考文献</Text>
                {a.sources.map((item) => (
                  <LinkedEntry
                    key={item.id}
                    item={item}
                    links={linksByTarget.get(item.id)}
                    catalog={catalog}
                    open={open}
                  />
                ))}
              </View>
            )}
            {relatedSources.length > 0 && (
              <View style={{ gap: 4 }}>
                <Text style={TYPE.kicker}>延伸文献</Text>
                {relatedSources.map((item) => (
                  <Entry key={item.id} item={item} open={open} />
                ))}
              </View>
            )}
            {relatedRaw.length > 0 && (
              <View style={{ gap: 4 }}>
                <Text style={TYPE.kicker}>历史目录线索（{relatedRaw.length}）</Text>
                {relatedRaw.slice(0, 10).map((item) => (
                  <Entry key={item.id} item={item} open={open} />
                ))}
              </View>
            )}
            {a.questions.length > 0 && (
              <View style={{ gap: 6 }}>
                <Text style={TYPE.kicker}>待核对问题（{a.questions.length}）</Text>
                {a.questions.map((q) => (
                  <Body key={q} muted css={{ fontSize: 13.5 }}>
                    • {q}
                  </Body>
                ))}
              </View>
            )}
          </Fold>
        </View>
      )}
      {isFilmPage && (
        <View
          testID="film-errata-link"
          style={{
            alignItems: 'center',
            paddingTop: 2,
          }}
        >
          <Link
            title="勘误或补充这款胶片信息"
            url={
              'https://github.com/Cinnamoonster/silver-manual/issues/new?template=report-status-or-errata.yml&title=' +
              encodeURIComponent(`[勘误/补充] ${name} (${a.id})`)
            }
          />
        </View>
      )}
    </View>
  )
}

export function Detail({
  a,
  open,
  back,
  star,
  marked,
  start,
  catalog,
  exhibit,
  read,
  trail,
  returnTo,
}: Navigation &
  TrailProps &
  Reading & {
    back: () => void
    star: () => void
    marked: boolean
    start: () => void
    catalog: Catalog
  }) {
  const roll = a.kind === 'film' || a.kind === 'raw' || a.kind === 'process'
  const reader = useRef<ScrollView>(null)
  return (
    <Page
      scrollRef={reader}
      title={
        a.section
          ? sectionTitles[a.section]
          : a.kind === 'source'
            ? '出处　' + a.id
            : kinds[a.kind]
      }
      back={back}
      right={
        <>
          {trail.length > 0 && <ReadingTrail {...{ trail, returnTo }} />}
          <IconBtn action={star} label={marked ? '取消收藏' : '收藏'}>
            <Bookmark color={C.ink} fill={marked ? C.ink : 'none'} />
          </IconBtn>
        </>
      }
      footer={
        roll ? (
          <Btn label={a.kind === 'process' ? '按此目标建立一卷' : '建立这一卷并规划冲洗'} action={start} />
        ) : undefined
      }
    >
      <Chapters {...{ a, open, catalog, reader, exhibit, read }} />
    </Page>
  )
}
