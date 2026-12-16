import React, { useMemo, useRef, useState } from 'react'
import { Pressable, Text, View, type ScrollView, type LayoutChangeEvent } from 'react-native'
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
import { C, Body, H, Page, Btn, Link, IconBtn, style as s } from './kit'
import { BrandMark } from './BrandMark'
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
        style={[s.row, { minHeight: 42, gap: 6 }]}
      >
        <FileText size={15} color={limited ? C.accent : C.hint} />
        <Text style={[s.muted, { color: limited ? C.accent : C.hint, fontSize: 13, flexShrink: 1 }]}>
          {reference || (
            <>
              {show ? '收起出处' : limited ? '查看出处与限制' : '查看出处'}
              {ids.length > 1 ? '　' + ids.length + ' 份' : ids.length === 1 ? '　' + ids[0] : ''}
            </>
          )}
        </Text>
        {show ? <ChevronDown color={C.hint} size={15} /> : <ChevronRight size={15} color={C.hint} />}
      </Pressable>
      {show && (
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderLeftColor: '#c9c9be',
            borderLeftWidth: 2,
            backgroundColor: '#f0f0eb',
            gap: 11,
            marginBottom: 12,
          }}
        >
          {!e && <Body muted>未收录这条资料的定位与适用条件。</Body>}
          {fields.map(([name, value]) =>
            value ? (
              <View key={name} style={{ gap: 4 }}>
                <Text
                  style={[
                    s.meta,
                    { color: name === '差异与限制' || name === '尚缺信息' ? C.accent : C.hint },
                  ]}
                >
                  {name}
                </Text>
                <Body css={{ fontSize: 14, lineHeight: 22 }}>{value}</Body>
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
                  { minHeight: 44, borderTopColor: C.line, borderTopWidth: 1, paddingTop: 8 },
                ]}
              >
                <Text
                  style={{ fontSize: 15, lineHeight: 22, fontWeight: '600', flex: 1, color: C.green }}
                >
                  {id}　{source?.title ?? '查看出处'}
                </Text>
                <ArrowUpRight color={C.green} size={18} />
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}

// Keep material/format information next to the specimen. Exposure and
// processing notes stay intact in the expandable technical section.
// For packaging cards, show human-readable box details first and fold raw
// archive locator codes into the expandable section.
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
  same: { fg: '#1b6640', bg: '#e7f4ec', border: '#badcc7' },
  candidate: { fg: '#8c5500', bg: '#fbf3df', border: '#e6d19e' },
  different: { fg: '#a8321b', bg: '#fbeae5', border: '#e9bfb4' },
  series: { fg: '#27527c', bg: '#eaf1f8', border: '#c3d6e8' },
  context: { fg: '#235a3d', bg: '#ebf3ee', border: '#c4dbc9' },
  documented: { fg: '#333633', bg: '#eeeeeb', border: '#d2d4ce' },
}

function LinkedEntry({
  item,
  links,
  catalog,
  open,
}: {
  item: Summary
  links?: ReadingLink[]
  catalog: Catalog
  open: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const evidenceIds = useMemo(
    () => (links ? [...new Set(links.flatMap((l) => l.evidence_ids))] : []),
    [links],
  )
  // Lazily fetch cross-entry assertions only when the reader opens the evidence drawer.
  const claims = useMemo(
    () => (expanded && evidenceIds.length ? catalog.assertions(evidenceIds) : []),
    [catalog, evidenceIds, expanded],
  )
  if (!links?.length) return <Entry item={item} open={open} />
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
          borderLeftColor: '#dcdbd2',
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
                  <Text style={{ fontSize: 12, fontWeight: '700', color: tone.fg }}>{badge}</Text>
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
              <Text style={[s.muted, { fontSize: 13, lineHeight: 19 }]}>{link.scope}</Text>
            </View>
          )
        })}
        {expanded && evidenceIds.length > 0 && (
          <View
            testID={'library-link-claims-' + item.id}
            style={{
              backgroundColor: '#f3f2ec',
              borderColor: '#dfded5',
              borderWidth: 1,
              borderRadius: 8,
              padding: 11,
              gap: 9,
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
                    <Body css={{ fontSize: 14, lineHeight: 21 }}>{c.excerpt}</Body>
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

function PackagingPlacard({ a }: { a: Article }) {
  const displayTags = a.tags.slice(1)
  return (
    <View
      testID={'library-placard-' + a.id}
      style={{
        backgroundColor: '#f6f4ec',
        borderColor: '#dcd7c9',
        borderWidth: 1,
        borderLeftColor: C.accent,
        borderLeftWidth: 3,
        borderRadius: 9,
        paddingHorizontal: 13,
        paddingVertical: 11,
        gap: 8,
      }}
    >
      <View style={[s.row, { gap: 6 }]}>
        <Package size={15} color={C.accent} />
        <Text style={[s.meta, { color: C.accent, letterSpacing: 0.8 }]}>包装实物记录</Text>
      </View>
      {displayTags.length > 0 && (
        <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
          {displayTags.map((tag) => (
            <View
              key={tag}
              style={{
                backgroundColor: '#eae6da',
                borderRadius: 5,
                paddingHorizontal: 8,
                paddingVertical: 3,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const headings: Record<Kind, string> = {
  film: '材料与规格',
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
type RelatedBucket = 'film' | 'process' | 'work' | 'story' | 'packaging' | 'brand' | 'raw' | 'source'
const relatedBuckets: { key: RelatedBucket; label: string; match: (item: Summary) => boolean }[] = [
  { key: 'film', label: '相关胶片', match: (x) => x.kind === 'film' },
  { key: 'process', label: '关联工艺', match: (x) => x.kind === 'process' },
  { key: 'work', label: '参考作品', match: (x) => x.kind === 'work' },
  { key: 'story', label: '相关故事', match: (x) => x.kind === 'source' && x.section === 'story' },
  {
    key: 'packaging',
    label: '相关包装',
    match: (x) => x.kind === 'source' && x.section === 'packaging',
  },
  { key: 'brand', label: '相关品牌', match: (x) => x.kind === 'source' && x.section === 'brand' },
  { key: 'raw', label: '历史目录线索', match: (x) => x.kind === 'raw' },
  { key: 'source', label: '相关文献', match: (x) => x.kind === 'source' && !x.section },
]
function Chapters({
  a,
  open,
  catalog,
  reader,
  exhibit,
  read,
}: Navigation & Reading & { catalog: Catalog; reader: React.RefObject<ScrollView | null> }) {
  const [expanded, setExpanded] = useState(false)
  const [questions, setQuestions] = useState(false)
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
  // Scope the edition to the statement it qualifies. Editing dates elsewhere
  // in a card do not establish an emulsion's production date.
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
  const jump = (section: string, label: string, count?: number) => (
    <Pressable
      key={section}
      testID={'library-jump-' + section}
      accessibilityRole="button"
      onPress={() => scrollTo(section)}
      style={({ pressed }) => [s.row, { minHeight: 44, gap: 4, opacity: pressed ? 0.55 : 1 }]}
    >
      <Text style={{ fontSize: 14, fontWeight: '600', color: C.green }}>
        {label}
        {count ? ' ' + count : ''}
      </Text>
      <ChevronDown color={C.green} size={14} />
    </Pressable>
  )
  const cite = (f: Fact) => (
    <Citation key={f.assertion_id} {...{ a, f, open }} e={evidence.get(f.assertion_id)} />
  )
  const section = (f: Fact) => {
    const e = evidence.get(f.assertion_id)
    const limited = !!e?.conflicts.length || !!e?.missing_fields?.length
    const showCitation = a.section !== 'packaging' || limited
    return (
      <View
        key={f.assertion_id}
        testID={'library-fact-' + f.assertion_id}
        style={[s.divider, { paddingTop: 12, paddingBottom: showCitation ? 0 : 12, gap: 4 }]}
      >
        <Text style={[s.body, { fontWeight: '700' }]}>{friendlyFactLabel(f.label)}</Text>
        <Body>{f.value}</Body>
        {showCitation && cite(f)}
      </View>
    )
  }
  return (
    <View testID={'library-detail-' + a.id} style={{ gap: 16 }}>
      {a.kind === 'film' && <Specimen a={a} sources={() => scrollTo('sources')} />}
      {a.section === 'packaging' && (
        <>
          <Specimen a={a} packagingMode sources={() => scrollTo('sources')} />
          <PackagingPlacard a={a} />
        </>
      )}
      {a.section === 'brand' && (
        <View style={{ paddingTop: 4 }}>
          <BrandMark brandId={a.id} title={a.title} size="lg" />
        </View>
      )}
      <View style={{ gap: 7 }}>
        <Text
          style={[
            s.meta,
            {
              color:
                a.kind === 'film' || a.section === 'story'
                  ? C.green
                  : C.accent,
              lineHeight: 18,
            },
          ]}
        >
          {a.subtitle}
        </Text>
        <Text selectable style={s.title}>
          {name}
        </Text>
        {name !== a.title && (
          <Text style={[s.head, { fontSize: 18 }]}>{a.title.slice(a.title.indexOf('：') + 1)}</Text>
        )}
        {!!lead && (
          <View testID={intro ? 'library-fact-' + intro.assertion_id : undefined}>
            <Body css={a.section === 'story' ? { fontSize: 16, lineHeight: 28 } : undefined}>
              {lead}
            </Body>
            {!!context && (
              <Body muted css={{ marginTop: 7 }}>
                {context}
              </Body>
            )}
            {intro && cite(intro)}
          </View>
        )}
        {a.url && <Link title="打开来源原文" url={a.url} />}
      </View>
      {exhibit && <ExhibitLink {...{ exhibit, read }} work={a.kind === 'work' ? a.id : undefined} />}
      {!!(a.stages.length || research || related.length || a.sources.length) && (
        <View
          style={[
            s.row,
            s.divider,
            { flexWrap: 'wrap', columnGap: 16, rowGap: 0, borderTopColor: C.line, borderTopWidth: 1 },
          ]}
        >
          {a.stages.length ? jump('stages', '过程概览') : null}
          {research ? jump('research', research, a.observations.length || a.documents.length) : null}
          {related.length ? jump('related', '关联阅读', related.length) : null}
          {a.sources.length ? jump('sources', '出处', a.sources.length) : null}
        </View>
      )}
      {first.length > 0 && (
        <View>
          <Text style={[s.head, s.divider, { paddingBottom: 10 }]}>{factHeading}</Text>
          {first.map(section)}
          {rest.length > 0 && (
            <View>
              <Pressable
                testID="library-all-facts"
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setExpanded(!expanded)}
                style={[s.spread, { minHeight: 49, paddingVertical: 10 }]}
              >
                <Text style={[s.body, { fontWeight: '600', flex: 1 }]}>
                  {expanded
                    ? '收起更多资料'
                    : a.section === 'packaging'
                      ? '展开其余 ' + rest.length + ' 条档案记录'
                      : '展开其余 ' + rest.length + ' 条资料'}
                </Text>
                {expanded ? (
                  <ChevronDown color={C.ink} size={18} />
                ) : (
                  <ChevronRight color={C.ink} size={18} />
                )}
              </Pressable>
              {expanded ? (
                rest.map(section)
              ) : (
                <Text style={s.muted} numberOfLines={2}>
                  {rest.map((f) => friendlyFactLabel(f.label)).join('　/　')}
                </Text>
              )}
            </View>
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
      {a.questions.length > 0 && (
        <View style={[s.divider, { gap: 8 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: questions }}
            onPress={() => setQuestions(!questions)}
            style={[s.spread, { minHeight: 48 }]}
          >
            <Text style={[s.body, { fontWeight: '600' }]}>待查问题　{a.questions.length}</Text>
            {questions ? (
              <ChevronDown color={C.ink} size={18} />
            ) : (
              <ChevronRight color={C.ink} size={18} />
            )}
          </Pressable>
          {questions && a.questions.map((q) => <Body key={q}>{q}</Body>)}
        </View>
      )}
      {related.length > 0 && (
        <View testID="library-section-related" onLayout={place('related')} style={{ gap: 16 }}>
          {relatedBuckets.map((bucket) => {
            const items = related.filter(bucket.match)
            return items.length > 0 ? (
              <View key={bucket.key}>
                <H>{bucket.label}</H>
                {items.map((item) => (
                  <LinkedEntry
                    key={item.id}
                    item={item}
                    links={linksByTarget.get(item.id)}
                    catalog={catalog}
                    open={open}
                  />
                ))}
              </View>
            ) : null
          })}
        </View>
      )}
      {a.sources.length > 0 && (
        <View testID="library-section-sources" onLayout={place('sources')}>
          <H>出处与版本</H>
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
          <Btn label={a.kind === 'process' ? '按此目标建立一卷' : '建立这一卷'} action={start} />
        ) : undefined
      }
    >
      <Chapters {...{ a, open, catalog, reader, exhibit, read }} />
    </Page>
  )
}
