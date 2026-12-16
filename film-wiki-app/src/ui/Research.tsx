import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react-native'
import type { Article, Assertion, CodeReference, Observation, ResearchDocument } from '../catalog'
import { Body, C, Link, style as s } from './kit'

const style = StyleSheet.create({
  section: { gap: 9, marginTop: 8 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  title: { fontSize: 16, lineHeight: 23, color: C.ink, fontWeight: '700', flexShrink: 1 },
  number: { ...s.meta, fontVariant: ['tabular-nums'] },
  link: { color: C.accent, fontSize: 15, fontWeight: '600' },
  action: { ...s.row, minHeight: 44, gap: 6 },
  note: { gap: 4, borderLeftColor: C.line, borderLeftWidth: 2, paddingLeft: 12 },
})

function Heading({ title, count }: { title: string; count: string }) {
  return (
    <View style={s.spread}>
      <Text accessibilityRole="header" style={s.head}>
        {title}
      </Text>
      <Text style={style.number}>{count}</Text>
    </View>
  )
}

function parameter({ value, unit }: Observation['parameters'][number]) {
  if (value === null) return '原文未说明'
  const text = typeof value === 'boolean' ? (value ? '是' : '否') : String(value)
  return unit ? text + ' ' + unit : text
}

function ObservationRow({
  row,
  assertion,
  open,
}: {
  row: Observation
  assertion?: Assertion
  open: (id: string) => void
}) {
  const [expanded, toggle] = useState(false)
  const Chevron = expanded ? ChevronDown : ChevronRight
  return (
    <View style={s.divider}>
      <Pressable
        testID={'library-observation-' + row.id}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={{ gap: 6, paddingVertical: 14 }}
        onPress={() => toggle(!expanded)}
      >
        <View style={s.row}>
          <Text style={[style.title, { flex: 1 }]}>{row.owner}</Text>
          <Text style={style.number}>{row.date}</Text>
          <Chevron size={17} color={C.hint} />
        </View>
        <Text style={s.muted}>{row.film}</Text>
        <Text style={s.body}>{row.outcome_reported}</Text>
        <Text
          style={[
            s.meta,
            { lineHeight: 19, color: assertion?.status.includes('失败') ? C.accent : C.hint },
          ]}
        >
          {assertion?.status || '查证状态未收录'}
        </Text>
      </Pressable>
      {expanded && (
        <View testID={'library-observation-body-' + row.id} style={{ gap: 12, paddingBottom: 12 }}>
          <Text selectable style={style.title}>
            {row.process_label}
          </Text>
          {!!row.parameters.length && (
            <View>
              {row.parameters.map((p) => (
                <View
                  key={p.key}
                  style={[style.line, s.row, { alignItems: 'flex-start', paddingVertical: 7 }]}
                >
                  <Text style={[s.muted, { width: '44%' }]}>
                    {p.label}
                    {p.value === null && p.unit ? '（' + p.unit + '）' : ''}
                  </Text>
                  <Text
                    selectable
                    style={[
                      s.body,
                      { flex: 1, fontSize: 15, lineHeight: 21, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    {parameter(p)}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {!!row.missing_fields.length && (
            <View style={style.note}>
              <Text style={s.meta}>本次记录缺项</Text>
              <Body>{row.missing_fields.join('、')}</Body>
            </View>
          )}
          {assertion && (
            <View style={{ gap: 5 }}>
              <Text style={s.meta}>关联证据与限制</Text>
              {assertion.conditions.map((v, i) => (
                <Body muted key={i}>
                  {v}
                </Body>
              ))}
              {assertion.conflicts.map((v, i) => (
                <Body key={i}>{v}</Body>
              ))}
              <Body muted>{assertion.locator}</Body>
              <Body muted>版次　{assertion.version || '原件未标明'}</Body>
            </View>
          )}
          <Body muted>
            记录编号　{row.id}
            {'\n'}证据编号　{row.assertion_id}
          </Body>
          <View style={[s.row, { flexWrap: 'wrap', columnGap: 18 }]}>
            {row.source_ids.map((id) => (
              <Pressable
                key={id}
                testID={'library-observation-source-' + row.id + '-' + id}
                accessibilityRole="button"
                style={style.action}
                onPress={() => open(id)}
              >
                <Text style={style.link}>出处 {id} ↗</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  )
}

function DocumentRow({ doc }: { doc: ResearchDocument }) {
  const [expanded, toggle] = useState(false)
  const Chevron = expanded ? ChevronDown : ChevronRight
  return (
    <View testID={'library-document-' + doc.id} style={[s.divider, { gap: 6, paddingVertical: 10 }]}>
      <View style={[s.spread, { flexWrap: 'wrap' }]}>
        <Text style={[s.meta, { color: C.green }]}>{doc.basis}</Text>
        <Text style={style.number}>{doc.pages} 页</Text>
      </View>
      <Text selectable style={style.title}>
        {doc.title}
      </Text>
      <Body muted>版次　{doc.version || '原件未标明'}</Body>
      <View style={[s.spread, { flexWrap: 'wrap', rowGap: 0 }]}>
        {/^https?:\/\//i.test(doc.url) && (
          <View testID={'library-document-link-' + doc.id}>
            <Link title={doc.basis.includes('镜像') ? '访问镜像' : '访问文献'} url={doc.url} />
          </View>
        )}
        <Pressable
          testID={'library-document-check-' + doc.id}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          style={style.action}
          onPress={() => toggle(!expanded)}
        >
          <Text style={s.muted}>核对信息</Text>
          <Chevron size={16} color={C.hint} />
        </Pressable>
      </View>
      {expanded && (
        <View style={style.note}>
          <Body muted>
            文件 {doc.id}　核对日期 {doc.checked_on}
          </Body>
          {!!doc.url && <Body muted>{doc.url}</Body>}
          <Text style={s.meta}>SHA-256</Text>
          <Body muted>{doc.sha256}</Body>
        </View>
      )}
    </View>
  )
}

function Chronology({ entries }: { entries: CodeReference[] }) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(6)
  const term = query.trim().normalize('NFKC')
  const matches = entries.filter((row) => row.code.includes(term))
  function change(next: string) {
    setQuery(next)
    setLimit(6)
  }
  return (
    <View testID="library-chronology" style={style.section}>
      <Heading title="年表中的片号" count={matches.length + ' / ' + entries.length} />
      <Body muted>年份对应年表章节，序号对应章内条目。</Body>
      <View style={[s.row, { backgroundColor: C.muted, paddingHorizontal: 12, borderRadius: 10 }]}>
        <Search size={18} color={C.hint} />
        <TextInput
          testID="library-code-query"
          accessibilityLabel="搜索年表片号"
          value={query}
          onChangeText={change}
          keyboardType="number-pad"
          style={{ color: C.ink, fontSize: 16, flex: 1, minHeight: 46 }}
          placeholder="输入片号查找章节"
          placeholderTextColor={C.hint}
        />
        {!!query && (
          <Pressable
            testID="library-code-clear"
            accessibilityRole="button"
            accessibilityLabel="清空片号"
            hitSlop={6}
            style={style.action}
            onPress={() => change('')}
          >
            <X size={18} color={C.hint} />
          </Pressable>
        )}
      </View>
      {!matches.length && <Body muted>这份年表中未检索到对应片号。</Body>}
      {matches.slice(0, limit).map((row) => (
        <View
          testID={'library-code-' + row.code}
          key={row.code}
          style={[s.row, style.line, { paddingVertical: 6, alignItems: 'flex-start' }]}
        >
          <View style={{ width: '23%' }}>
            <Text selectable style={[style.title, { fontVariant: ['tabular-nums'] }]}>
              {row.code}
            </Text>
            {row.needs_review && <Text style={[s.meta, { color: C.accent }]}>待核</Text>}
          </View>
          <View style={{ gap: 4, flex: 1 }}>
            {row.locators.map(({ year, bullet, offset }) => (
              <Body key={year + '-' + bullet + '-' + offset} muted>
                {year} 章 · 第 {bullet} 条 · 偏移 {offset}
              </Body>
            ))}
          </View>
        </View>
      ))}
      {matches.length > limit && (
        <Pressable
          testID="library-codes-more"
          accessibilityRole="button"
          onPress={() => setLimit((n) => n + 20)}
          style={style.action}
        >
          <Text style={style.link}>查看更多片号</Text>
          <ChevronDown size={16} color={C.accent} />
        </Pressable>
      )}
    </View>
  )
}

export function Stages({ a }: { a: Article }) {
  return (
    <View testID="library-stages" style={style.section}>
      <Heading title="过程概览" count="概念阶段" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {a.stages.map((stage, i) => (
          <View
            key={i}
            style={[s.row, style.line, { width: '50%', paddingRight: 8, paddingVertical: 8, gap: 6 }]}
          >
            <Text style={style.number}>{String(i + 1).padStart(2, '0')}</Text>
            <Text style={[s.body, { flex: 1, fontSize: 15 }]}>{stage}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export function Research({
  a,
  open,
  evidence,
}: {
  a: Article
  open: (id: string) => void
  evidence: ReadonlyMap<string, Assertion>
}) {
  return (
    <>
      {!!a.observations.length && (
        <View testID="library-observations" style={style.section}>
          <Heading title="相关记录" count={a.observations.length + ' 条'} />
          {a.observations.map((row) => (
            <ObservationRow
              row={row}
              key={row.id}
              assertion={evidence.get(row.assertion_id)}
              open={open}
            />
          ))}
        </View>
      )}
      {!!a.documents.length && (
        <View testID="library-documents" style={style.section}>
          <Heading title="原件与版次" count={a.documents.length + ' 份'} />
          <Body muted>离线可读摘要与定位，原件需联网查看。</Body>
          {a.documents.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} />
          ))}
        </View>
      )}
      {!!a.chronology.length && <Chronology key={a.id} entries={a.chronology} />}
    </>
  )
}
