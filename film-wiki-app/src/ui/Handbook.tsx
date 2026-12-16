import React, { useMemo, useState } from 'react'
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { ArrowUpRight, Search, X } from 'lucide-react-native'
import type { Article, Catalog } from '../catalog'
import { key, terms } from '../catalog/search'
import { IndexTab } from './LibraryEntries'
import { Body, C, IconBtn, Page, style as s } from './kit'

const sides = ['left', 'right'] as const
type Side = (typeof sides)[number]
const styles = StyleSheet.create({
  action: { ...s.row, minHeight: 44, gap: 5, justifyContent: 'center' },
  link: { color: C.green, fontSize: 14, fontWeight: '600' },
  cell: { paddingVertical: 11, gap: 5 },
  value: { color: C.ink, fontSize: 15, lineHeight: 22 },
  rule: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
})

export function Handbook({
  source,
  catalog,
  open,
  back,
}: {
  source: Article
  catalog: Catalog
  open: (id: string) => void
  back: () => void
}) {
  const films = useMemo(() => source.related.filter((item) => item.kind === 'film'), [source])
  const [query, setQuery] = useState('')
  const words = terms(query)
  const needle = key(query)
  // Several distinct stocks can share a code. Rank all exact tags ahead of incidental title hits.
  const matches = films
    .filter((item) =>
      words.every((word) => [item.title, ...item.tags].some((field) => key(field).includes(word))),
    )
    .map((item) => ({ item, tag: needle && item.tags.find((t) => key(t) === needle) }))
    .sort((a, b) => Number(!!b.tag) - Number(!!a.tag))
  const [focus, setFocus] = useState<Side>('right')
  const [ids, select] = useState(() => ({ left: films[0]?.id, right: films[1]?.id }))
  const [heights, measure] = useState<Record<string, number>>({})
  const { pair, labels } = useMemo(() => {
    // Only compare claims citing this document, not unrelated notes about the same stock.
    const items = sides.map((side) => {
      const item = ids[side] && catalog.get(ids[side])
      if (!item) return null
      const facts = item.facts.filter((fact) => fact.source_ids.includes(source.id))
      return { item, facts }
    })
    const all = items.flatMap((entry) => entry?.facts ?? [])
    const evidence = new Map(
      catalog.assertions(all.map((fact) => fact.assertion_id)).map((e) => [e.id, e]),
    )
    const pair = items.map((entry) => {
      if (!entry) return null
      const { item, facts } = entry
      const refs = facts.flatMap((fact) => evidence.get(fact.assertion_id) ?? [])
      return {
        item,
        facts,
        designation: facts.find((fact) => fact.label === '手册标记')?.value,
        versions: [...new Set(refs.map((e) => e.version || '原件未标明'))],
        locations: [...new Set(refs.map((e) => e.locator))],
      }
    })
    const labels = [...new Set(all.map((fact) => fact.label))].filter((label) => label !== '手册标记')
    return { pair, labels }
  }, [catalog, source, ids])

  const sourceButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="查看手册出处"
      onPress={() => open(source.id)}
      style={styles.action}
    >
      <Text style={styles.link}>{source.id}</Text>
      <ArrowUpRight size={17} color={C.green} />
    </Pressable>
  )

  return (
    <Page title="手册对读" back={back} right={sourceButton}>
      <View style={{ gap: 5 }}>
        <Text style={s.head}>{source.title}</Text>
        {source.documents.length === 1 && !!source.documents[0].version && (
          <Body muted>{source.documents[0].version}</Body>
        )}
      </View>
      {films.length > 2 && (
        <View style={{ gap: 8 }}>
          <View style={s.row}>
            {sides.map((side) => (
              <Pressable
                key={side}
                testID={'library-compare-target-' + side}
                accessibilityRole="radio"
                accessibilityState={{ checked: side === focus }}
                onPress={() => setFocus(side)}
                style={[
                  styles.action,
                  { flex: 1, backgroundColor: focus === side ? C.green : C.muted, borderRadius: 9 },
                ]}
              >
                <Text style={[styles.link, { color: focus === side ? 'white' : C.ink }]}>
                  {side === 'left' ? '更换左栏' : '更换右栏'}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={[s.row, { backgroundColor: C.muted, borderRadius: 9, paddingHorizontal: 11 }]}>
            <Search size={18} color={C.hint} />
            <TextInput
              testID="library-compare-query"
              accessibilityLabel="册内查找"
              value={query}
              onChangeText={setQuery}
              style={{ flex: 1, minHeight: 44, fontSize: 16, color: C.ink }}
              placeholder="查找本册型号或标记"
              placeholderTextColor={C.hint}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {!!query && (
              <IconBtn label="清空册内查找" action={() => setQuery('')}>
                <X color={C.ink} size={17} />
              </IconBtn>
            )}
          </View>
          {!matches.length && <Body muted>本册未找到匹配的专题，已保留当前两栏。</Body>}
          <ScrollView
            key={query}
            horizontal
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 8 }}
            showsHorizontalScrollIndicator={false}
          >
            {matches.map(({ item, tag }) => {
              const selected = ids.left === item.id || ids.right === item.id
              return (
                <Pressable
                  key={item.id}
                  testID={'library-compare-' + item.id}
                  disabled={selected}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: selected, selected }}
                  onPress={() => {
                    Keyboard.dismiss()
                    select((now) => ({ ...now, [focus]: item.id }))
                  }}
                  style={({ pressed }) => ({
                    width: 116,
                    justifyContent: 'center',
                    padding: 8,
                    minHeight: 44,
                    borderWidth: 1,
                    borderColor: selected ? C.green : C.line,
                    borderRadius: 7,
                    backgroundColor: selected ? '#e7efe7' : pressed ? C.muted : C.paper,
                  })}
                >
                  {!!tag && <Text style={[s.meta, { color: '#953750' }]}>{tag}</Text>}
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 17,
                      color: selected ? C.green : C.ink,
                      fontWeight: '600',
                    }}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      )}
      {films.length < 2 || pair.some((article) => !article?.facts.length) ? (
        <Body muted>这两张专题缺少同一份文献的可对照资料。</Body>
      ) : (
        <View style={[s.row, { alignItems: 'flex-start', gap: 13 }]}>
          {pair.map((entry, i) => {
            if (!entry) return null
            const side = sides[i]
            // Measure the contents, not the padded cell, so a shorter replacement
            // or a width change can shrink a row as well as grow it.
            const aligned = (label: string, children: React.ReactNode) => (
              <View
                key={label}
                style={[
                  styles.rule,
                  { minHeight: (heights[1 - i + label] || 0) + StyleSheet.hairlineWidth },
                ]}
              >
                <View
                  onLayout={(event) => {
                    const h = event.nativeEvent.layout.height
                    measure((old) => (old[i + label] === h ? old : { ...old, [i + label]: h }))
                  }}
                >
                  {children}
                </View>
              </View>
            )
            return (
              <View testID={'library-' + side} key={side} style={{ flex: 1, minWidth: 0 }}>
                {aligned(
                  'cover',
                  <View style={{ gap: 6 }}>
                    {films.length > 2 && (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setFocus(side)}
                        style={{
                          paddingVertical: 5,
                          paddingHorizontal: 8,
                          borderRadius: 6,
                          alignSelf: 'flex-start',
                          backgroundColor: focus === side ? '#e3efe8' : C.muted,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: focus === side ? C.green : C.hint,
                          }}
                        >
                          {side === 'left' ? '左栏' : '右栏'}
                          {focus === side ? ' · 正在替换' : ' · 点此选栏'}
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      testID={'library-compare-read-' + entry.item.id}
                      onPress={() => open(entry.item.id)}
                    >
                      <IndexTab item={entry.item} large designation={entry.designation || '标记未收录'} />
                      <View style={styles.action}>
                        <Text style={styles.link}>阅读专题</Text>
                        <ArrowUpRight size={16} color={C.green} />
                      </View>
                    </Pressable>
                  </View>,
                )}
                {labels.map((label) => {
                  const values = entry.facts.filter((f) => f.label === label)
                  const other = pair[1 - i]?.facts.filter((f) => f.label === label) ?? []
                  const different =
                    values.length > 0 &&
                    other.length > 0 &&
                    values.some((v) => !other.some((o) => o.value === v.value))
                  return aligned(
                    label,
                    <View style={styles.cell}>
                      <Text style={[s.meta, different && { color: C.green }]}>{label}</Text>
                      {values.length ? (
                        values.map((f) => (
                          <Text key={f.assertion_id} selectable style={styles.value}>
                            {f.value}
                          </Text>
                        ))
                      ) : (
                        <Body muted>本条未收录</Body>
                      )}
                    </View>,
                  )
                })}
                <View style={styles.cell}>
                  <Text style={s.meta}>出处　{source.id}</Text>
                  {entry.versions.map((version) => (
                    <Body muted key={version}>
                      {version}
                    </Body>
                  ))}
                  {entry.locations.map((location) => (
                    <Body muted key={location}>
                      {location}
                    </Body>
                  ))}
                </View>
              </View>
            )
          })}
        </View>
      )}
    </Page>
  )
}
