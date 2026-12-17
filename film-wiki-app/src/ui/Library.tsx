import React, { useState, useMemo, useDeferredValue } from 'react'
import { View, Pressable, Text, ScrollView, TextInput, FlatList } from 'react-native'
import { Bookmark, ChevronDown, Search, Settings2, X } from 'lucide-react-native'
import type { Article, Catalog, Kind, Section, Summary } from '../catalog'
import { key, terms } from '../catalog/search'
import { C, Body, H, IconBtn, style as s } from './kit'
import { FilmIndex } from './FilmIndex'
import { Mark } from './Objects'
import { highlights, LibraryHome } from './LibraryHome'
import type { ExhibitsProps } from './Exhibits'
import { Entry, kinds, sectionTitles } from './LibraryEntries'
export { short } from './LibraryEntries'

const filters = {
  all: '精选',
  film: '胶片',
  story: '故事',
  brand: '品牌',
  packaging: '包装',
  process: '工艺',
  work: '作品',
  raw: '原始目录',
  source: '出处',
  star: '收藏',
} as const
const primaryTabKeys: (keyof typeof filters)[] = ['all', 'film', 'story', 'brand', 'packaging', 'process']
const sectionOrder: Section[] = ['story', 'brand', 'packaging']
type ReaderProps = { catalog: Catalog; open: (id: string) => void }
const pageSize = 25
function Results({
  catalog,
  open,
  stars,
  q,
  kind,
  section,
  availableSections,
  clearFilter,
  openDirectory,
  openSection,
}: ReaderProps & {
  stars?: Summary[]
  q: string
  kind?: Kind
  section?: Section
  availableSections: Section[]
  clearFilter: () => void
  openDirectory: () => void
  openSection: (sec: Section) => void
}) {
  // Mounted per (query, category). The 26th row belongs to the next page.
  const fetchPage = (offset: number) => {
    const hits = catalog.search(q, section ? 'source' : kind, pageSize + 1, offset, section)
    return { items: hits.slice(0, pageSize), more: hits.length > pageSize }
  }
  const [page, setPage] = useState(() => (stars ? { items: [], more: false } : fetchPage(0)))
  // Keep the preview separate from the film page, its count and its next offset.
  const directory = useMemo(
    () => (kind === 'film' && q ? catalog.search(q, 'raw', 3, 0) : []),
    [catalog, kind, q],
  )
  const companion = useMemo(() => {
    if (kind !== 'film' || !q) return { packaging: 0, story: 0 }
    return {
      packaging: availableSections.includes('packaging')
        ? catalog.search(q, 'source', 26, 0, 'packaging').length
        : 0,
      story: availableSections.includes('story')
        ? catalog.search(q, 'source', 26, 0, 'story').length
        : 0,
    }
  }, [availableSections, catalog, kind, q])
  const words = stars ? terms(q) : []
  const rows = !stars
    ? page.items
    : !q
      ? stars
      : stars.filter((a) => {
          const fields = [a.title, a.subtitle, a.summary, ...a.tags].map(key)
          return words.length > 0 && words.every((term) => fields.some((field) => field.includes(term)))
        })
  const preview = !rows.length && directory.length > 0
  const lead = stars
    ? '已收藏'
    : section
      ? sectionTitles[section]
      : preview
        ? kinds.raw
        : kind
          ? kinds[kind]
          : '检索结果'
  // Mixed results keep the order supplied by Catalog, including distinct rows with identical titles.
  const hasRaw = !stars && rows.some((r) => r.kind === 'raw')
  const searchAll = (
    <Pressable accessibilityRole="button" onPress={clearFilter} style={{ paddingVertical: 14 }}>
      <Text style={{ color: C.accent, fontWeight: '600', fontSize: 16 }}>在全部资料中查找 ↗</Text>
    </Pressable>
  )
  return (
    <FlatList<Summary>
      testID="library-list"
      data={preview ? directory : rows}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
      ListHeaderComponent={
        <View style={{ marginTop: 15, gap: 6, paddingBottom: 8 }}>
          <View style={[s.spread, { flexWrap: 'wrap' }]}>
            <Text style={s.head}>{lead}</Text>
            {rows.length > 0 && (
              <Text style={[s.muted, directory.length > 0 && { marginRight: 'auto' }]}>
                {page.more ? '已显示 ' : ''}
                {rows.length} 条
              </Text>
            )}
            {directory.length > 0 && (
              <Pressable
                testID="library-raw-all"
                accessibilityRole="button"
                accessibilityLabel="查看全部目录线索"
                onPress={openDirectory}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={[s.muted, { color: C.green, fontWeight: '600' }]}>
                  {preview ? '查看全部' : '目录线索'} ↗
                </Text>
              </Pressable>
            )}
          </View>
          {hasRaw && <Body muted>按历史目录逐行收录，同名版本分列。</Body>}
          {section === 'packaging' && <Body muted>收录历代胶片外盒与说明书文字记录。</Body>}
          {kind === 'film' && (companion.packaging > 0 || companion.story > 0) && (
            <View style={[s.row, { flexWrap: 'wrap', gap: 8, paddingTop: 2 }]}>
              {companion.packaging > 0 && (
                <Pressable
                  testID="library-companion-packaging"
                  accessibilityRole="button"
                  onPress={() => openSection('packaging')}
                  style={{
                    backgroundColor: '#f4efe6',
                    borderColor: '#dcd2c0',
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: C.accent }}>
                    相关包装 {companion.packaging > 25 ? '25+' : companion.packaging} 件 ↗
                  </Text>
                </Pressable>
              )}
              {companion.story > 0 && (
                <Pressable
                  testID="library-companion-story"
                  accessibilityRole="button"
                  onPress={() => openSection('story')}
                  style={{
                    backgroundColor: '#ecf1ec',
                    borderColor: '#cad8cc',
                    borderWidth: 1,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: C.green }}>
                    相关故事 {companion.story > 25 ? '25+' : companion.story} 篇 ↗
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={{ gap: 15, paddingVertical: 24 }}>
          <H>
            {stars && !stars.length
              ? '还没有收藏，打开条目点书签即可'
              : kind === 'film' && q
                ? '没有找到与「' + q + '」匹配的胶片专题或目录线索'
                : q
                  ? '未找到与「' + q + '」匹配的条目'
                  : '暂无条目'}
          </H>
          {q && (kind || stars) ? (
            searchAll
          ) : !stars ? (
            <Body muted>可按盒上的片号、胶片名称或冲洗工艺检索。</Body>
          ) : null}
        </View>
      }
      ListFooterComponent={
        page.more ? (
          <Pressable
            accessibilityRole="button"
            testID="library-more"
            style={[
              s.row,
              {
                marginTop: 16,
                justifyContent: 'center',
                backgroundColor: C.muted,
                padding: 15,
                borderRadius: 12,
              },
            ]}
            onPress={() => {
              const next = fetchPage(page.items.length)
              setPage({ ...next, items: page.items.concat(next.items) })
            }}
          >
            <Text style={[s.body, { fontWeight: '600' }]}>查看更多</Text>
            <ChevronDown size={18} color={C.ink} />
          </Pressable>
        ) : preview ? (
          searchAll
        ) : null
      }
      renderItem={({ item }) => <Entry item={item} open={open} indexed={preview} />}
    />
  )
}

export function Library({
  catalog,
  exhibits,
  read,
  open,
  settings,
  compare,
  stars,
  query,
  setQuery,
  tab,
  setTab,
}: ReaderProps &
  ExhibitsProps & {
    settings: () => void
    compare: (source: Article) => void
    stars: string[]
    query: string
    setQuery: (s: string) => void
    tab: string
    setTab: (s: string) => void
  }) {
  const kind = (Object.keys(kinds) as Kind[]).find((k) => filters[k] === tab)
  const section = sectionOrder.find((sec) => filters[sec] === tab)
  const availableSections = useMemo(
    () => sectionOrder.filter((sec) => catalog.search('', 'source', 1, 0, sec).length > 0),
    [catalog],
  )
  const picks = useMemo(() => highlights(catalog), [catalog])
  const saved = tab === filters.star
  const q = useDeferredValue(query.trim())
  const favorites = useMemo(
    () => (saved ? stars.flatMap((id) => catalog.get(id) ?? []) : undefined),
    [saved, stars, catalog],
  )
  const [topic, selectTopic] = useState('')
  const select = (next: string) => {
    selectTopic('')
    setTab(next)
  }
  const all = () => select(filters.all)
  const searchTerm = kind === 'process' && topic ? [q, topic].filter(Boolean).join(' ') : q
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.row, { paddingHorizontal: 20, paddingVertical: 9, gap: 7 }]}>
        <Mark />
        <Text style={[s.title, { flex: 1, fontSize: 25, letterSpacing: -1 }]}>银盐手册</Text>
        <View testID="library-tab-star">
          <IconBtn action={() => (saved ? all() : select(filters.star))} label="收藏夹">
            <Bookmark size={22} fill={saved ? C.ink : 'none'} color={C.ink} />
          </IconBtn>
        </View>
        <IconBtn action={settings} label="设置">
          <Settings2 color={C.ink} size={23} />
        </IconBtn>
      </View>
      <View
        style={[
          s.row,
          {
            backgroundColor: '#ebece6',
            marginHorizontal: 20,
            borderRadius: 12,
            paddingHorizontal: 13,
            minHeight: 46,
          },
        ]}
      >
        <Search size={19} color={C.hint} />
        <TextInput
          testID="library-query"
          accessibilityLabel="搜索"
          style={{ flex: 1, fontSize: 16, color: C.ink, paddingVertical: 11 }}
          autoCapitalize="none"
          autoCorrect={false}
          value={query}
          onChangeText={setQuery}
          placeholder={saved ? '搜索我的收藏' : '搜胶片、片号或冲洗工艺'}
          placeholderTextColor="#72756f"
          returnKeyType="search"
        />
        {!!query && (
          <IconBtn label="清空" action={() => setQuery('')}>
            <X color={C.ink} size={18} />
          </IconBtn>
        )}
      </View>
      {saved && (
        <View
          testID="library-star-banner"
          style={[
            s.spread,
            {
              marginHorizontal: 20,
              marginTop: 10,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor: C.muted,
            },
          ]}
        >
          <Text style={[s.body, { fontWeight: '700' }]}>我的收藏 · {stars.length} 条</Text>
          <Pressable
            accessibilityRole="button"
            onPress={all}
            style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 4 }}
          >
            <Text style={{ color: C.accent, fontWeight: '600', fontSize: 14 }}>返回资料馆</Text>
          </Pressable>
        </View>
      )}
      {!saved && (
        <View style={{ marginTop: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 18, paddingHorizontal: 20 }}
          >
            {primaryTabKeys.map((id) => {
              const label = filters[id]
              if (sectionOrder.includes(id as Section) && !availableSections.includes(id as Section))
                return null
              const active = label === tab
              return (
                <Pressable
                  key={id}
                  testID={'library-tab-' + id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => select(label)}
                  style={{
                    paddingVertical: 10,
                    minHeight: 42,
                    borderBottomWidth: 2,
                    borderBottomColor: active ? C.accent : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontWeight: active ? '700' : '500',
                      color: active ? C.ink : C.hint,
                      fontSize: 15,
                    }}
                  >
                    {id === 'all' && query.trim() ? '全部' : label}
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      )}
      {!saved && !primaryTabKeys.some((k) => filters[k] === tab) && (
        <View
          style={[
            s.spread,
            {
              marginHorizontal: 20,
              marginTop: 10,
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: 9,
              backgroundColor: C.muted,
            },
          ]}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.ink }}>当前浏览：{tab}</Text>
          <Pressable accessibilityRole="button" onPress={all} hitSlop={8}>
            <Text style={{ color: C.accent, fontWeight: '600', fontSize: 13 }}>返回精选</Text>
          </Pressable>
        </View>
      )}
      {kind === 'process' && <ProcessFilter catalog={catalog} topic={topic} choose={selectTopic} />}
      {tab === filters.all && !q ? (
        <LibraryHome
          {...{ picks, open, compare, exhibits, read }}
          select={(k) => select(filters[k])}
          selectSection={(sec) => select(filters[sec])}
        />
      ) : kind === 'film' && !q ? (
        <FilmIndex catalog={catalog} open={open} />
      ) : (
        <Results
          key={JSON.stringify([tab, q, topic])}
          {...{ catalog, open, kind, section, availableSections }}
          q={searchTerm}
          stars={favorites}
          openDirectory={() => select(filters.raw)}
          openSection={(sec) => select(filters[sec])}
          clearFilter={() => {
            if (topic) setQuery(searchTerm)
            all()
          }}
        />
      )}
    </View>
  )
}

// Only the editorial process category supplies these subject headings.
// They are an additional search term, never a filter over a single loaded page.
function ProcessFilter({
  catalog,
  topic,
  choose,
}: {
  catalog: Catalog
  topic: string
  choose: (s: string) => void
}) {
  const topics = useMemo(() => {
    const tags = new Set<string>()
    for (let offset = 0; ; offset += pageSize) {
      const page = catalog.search('', 'process', pageSize + 1, offset)
      page.slice(0, pageSize).forEach((item) => item.tags.forEach((t) => tags.add(t)))
      if (page.length <= pageSize) break
    }
    return [...tags]
  }, [catalog])
  if (!topics.length) return null
  return (
    <View style={[s.row, { paddingLeft: 20, paddingTop: 12, gap: 8 }]}>
      <Pressable
        accessibilityRole="button"
        testID="library-topic-reset"
        accessibilityState={{ selected: !topic }}
        accessibilityLabel="全部主题"
        onPress={() => choose('')}
        style={{ justifyContent: 'center', minHeight: 44 }}
      >
        <Text style={[s.muted, { fontWeight: '700', color: topic ? C.accent : C.ink }]}>
          {topic ? '清除筛选' : '全部主题'}
        </Text>
      </Pressable>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingRight: 20, gap: 7 }}
      >
        {topics.map((t) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: topic === t }}
            testID={'library-topic-' + t}
            key={t}
            onPress={() => choose(t === topic ? '' : t)}
            style={{
              backgroundColor: t === topic ? C.ink : C.muted,
              paddingHorizontal: 13,
              borderRadius: 9,
              justifyContent: 'center',
              minHeight: 44,
            }}
          >
            <Text style={{ color: t === topic ? C.paper : C.ink, fontSize: 14, fontWeight: '600' }}>
              {t}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}
