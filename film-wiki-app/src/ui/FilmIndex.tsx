import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from 'react-native'
import { LayoutGrid, List } from 'lucide-react-native'
import type { Catalog, Summary } from '../catalog'
import { useVisualPack } from '../catalog/visualPack'
import {
  DEFAULT_FILM_FILTER,
  filterFilms,
  isFilmFilterActive,
  type FilmCategoryFilter,
  type FilmFilterState,
  type FilmIsoFilter,
  type FilmStatusFilter,
} from '../filmFilter'
import { C, style as s } from './kit'
import { LetterRail } from './LetterRail'
import { Entry } from './LibraryEntries'
import { BoxTopTile } from './FilmRack'

// Only the small, curated film collection is indexed in memory. The much larger
// raw directory and all search results always use Catalog's original order.
function loadAllFilms(catalog: Catalog): Summary[] {
  const all: Summary[] = []
  for (let offset = 0; ; offset += 50) {
    const rows = catalog.search('', 'film', 51, offset)
    all.push(...rows.slice(0, 50))
    if (rows.length <= 50) break
  }
  return all
}

function groupFilms(items: Summary[]) {
  const groups = new Map<string, Summary[]>()
  for (const item of items) {
    const initial = Array.from(item.title.trim().normalize('NFKC'))[0]?.toUpperCase()
    const letter = /^[A-Z]$/.test(initial) ? initial : '#'
    if (!groups.has(letter)) groups.set(letter, [])
    groups.get(letter)!.push(item)
  }
  return [...groups.keys()].sort().map((letter) => ({
    letter,
    rows: groups.get(letter)!.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true })),
  }))
}

export function FilmIndex({ catalog, open }: { catalog: Catalog; open: (id: string) => void }) {
  const allFilms = useMemo(() => loadAllFilms(catalog), [catalog])
  const [filter, setFilter] = useState<FilmFilterState>(DEFAULT_FILM_FILTER)
  const filteredFilms = useMemo(() => filterFilms(allFilms, filter), [allFilms, filter])
  const groups = useMemo(() => groupFilms(filteredFilms), [filteredFilms])
  const hasStatusMetadata = useMemo(
    () => allFilms.some((f) => f.productionStatus && f.productionStatus.state !== 'unknown'),
    [allFilms],
  )
  const letters = groups.map((g) => g.letter)
  const list = useRef<ScrollView>(null)
  const offsets = useRef<Record<string, number>>({})
  const rowY = useRef<Record<string, number>>({})
  const [mode, setMode] = useState<'rack' | 'list'>('rack')
  const [current, setCurrent] = useState(letters[0])
  const [height, setHeight] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  const [reduced, setReduced] = useState(false)
  const vpack = useVisualPack()

  const activeFilter = isFilmFilterActive(filter)
  const total = filteredFilms.length
  const totalAll = allFilms.length

  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (live) setReduced(on)
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => {
      live = false
      sub.remove()
    }
  }, [])

  const rack = mode === 'rack'

  // In list mode keep memoized rows static when scrubbing; in rack mode compute smooth 3D scroll depth.
  const listContents = useMemo(
    () =>
      groups.map(({ letter, rows }, i) => (
        <View
          key={letter}
          onLayout={(e) => {
            offsets.current[letter] = e.nativeEvent.layout.y
          }}
          style={{ minHeight: i === groups.length - 1 ? height : undefined }}
        >
          <View style={[s.row, { paddingTop: 11, paddingBottom: 6, gap: 12 }]}>
            <Text
              accessibilityRole="header"
              style={{ color: C.accent, fontSize: 32, letterSpacing: -1, fontWeight: '900' }}
            >
              {letter}
            </Text>
            <View style={{ height: 1, flex: 1, backgroundColor: '#cfcec5' }} />
            <Text style={s.meta}>{String(rows.length).padStart(2, '0')}</Text>
          </View>
          {rows.map((item) => (
            <Entry key={item.id} item={item} open={open} indexed />
          ))}
        </View>
      )),
    [groups, height, open],
  )

  const viewportHalf = Math.max(180, height / 2)
  const rackContents = groups.map(({ letter, rows }, i) => {
    const pairs: Summary[][] = []
    for (let k = 0; k < rows.length; k += 2) pairs.push(rows.slice(k, k + 2))
    const sectionTop = offsets.current[letter] ?? 0
    return (
      <View
        key={letter}
        onLayout={(e) => {
          offsets.current[letter] = e.nativeEvent.layout.y
        }}
        style={{
          minHeight: i === groups.length - 1 ? height : undefined,
          paddingBottom: 14,
        }}
      >
        <View style={[s.row, { paddingTop: 12, paddingBottom: 8, gap: 10 }]}>
          <Text
            accessibilityRole="header"
            style={{ color: '#ff7045', fontSize: 28, letterSpacing: -1, fontWeight: '900' }}
          >
            {letter}
          </Text>
          <View style={{ height: 1, flex: 1, backgroundColor: '#34403d' }} />
          <Text style={[s.meta, { color: '#9eb0aa', fontVariant: ['tabular-nums'] }]}>
            {String(rows.length).padStart(2, '0')} 盒
          </Text>
        </View>
        <View style={{ gap: 9 }}>
          {pairs.map((pair, rowIndex) => {
            const key = letter + '-' + rowIndex
            const centerY = sectionTop + (rowY.current[key] ?? 48 + rowIndex * 108) + 48
            const depth = reduced ? 0 : (centerY - (scrollY + viewportHalf)) / viewportHalf
            return (
              <View
                key={key}
                onLayout={(e) => {
                  rowY.current[key] = e.nativeEvent.layout.y
                }}
                style={{ flexDirection: 'row', gap: 8 }}
              >
                {pair.map((item) => (
                  <BoxTopTile key={item.id} item={item} open={open} depth={depth} reduced={reduced} />
                ))}
                {pair.length === 1 && <View style={{ flex: 1 }} />}
              </View>
            )
          })}
        </View>
      </View>
    )
  })

  const jump = (letter: string) => {
    const y = offsets.current[letter]
    if (y === undefined) return
    list.current?.scrollTo({ y, animated: false })
    setScrollY(y)
    setCurrent(letter)
  }
  return (
    <View
      style={{ flex: 1, backgroundColor: rack ? '#1b211f' : C.paper }}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      <View
        style={[
          s.spread,
          {
            backgroundColor: rack ? '#141917' : '#ebece5',
            paddingVertical: 8,
            paddingHorizontal: 18,
            borderBottomWidth: 1,
            borderBottomColor: rack ? '#293330' : '#dcdcd4',
          },
        ]}
      >
        <View style={{ gap: 2 }}>
          <Text style={[s.meta, { color: rack ? '#e6ece8' : C.ink }]}>
            {rack ? '暗房胶卷架' : '胶片专题'}　{activeFilter ? `${total} / ${totalAll}` : total}
          </Text>
          <Text style={[s.meta, { color: rack ? '#8fa09a' : C.hint, fontSize: 11 }]}>
            {rack ? '顶面参数签 · 滑动景深检视' : '按名称排列 / 滑动字母快查'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {vpack.hasPack && (
            <Pressable
              testID="library-visual-quick-toggle"
              accessibilityRole="button"
              onPress={() => vpack.setMode(vpack.effectiveMode === 'photo' ? 'vector' : 'photo')}
              style={{
                paddingHorizontal: 9,
                minHeight: 34,
                borderRadius: 8,
                justifyContent: 'center',
                backgroundColor:
                  vpack.effectiveMode === 'photo'
                    ? rack
                      ? '#2f5b43'
                      : '#e3efe7'
                    : rack
                      ? '#232c29'
                      : '#dedfd8',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color:
                    vpack.effectiveMode === 'photo'
                      ? rack
                        ? '#e8f7ee'
                        : C.green
                      : rack
                        ? '#9eb0aa'
                        : C.hint,
                }}
              >
                {vpack.effectiveMode === 'photo' ? '实拍' : '矢量'}
              </Text>
            </Pressable>
          )}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: rack ? '#232c29' : '#dedfd8',
              borderRadius: 9,
              padding: 2,
              gap: 2,
            }}
          >
          {(
            [
              ['rack', '胶卷架', LayoutGrid],
              ['list', '清单', List],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = mode === key
            return (
              <Pressable
                key={key}
                testID={'library-view-' + key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setMode(key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 9,
                  minHeight: 34,
                  borderRadius: 7,
                  backgroundColor: active ? (rack ? '#e8ece6' : C.ink) : 'transparent',
                }}
              >
                <Icon
                  size={14}
                  color={active ? (rack ? '#141917' : C.paper) : rack ? '#9eb0aa' : C.hint}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? (rack ? '#141917' : C.paper) : rack ? '#9eb0aa' : C.hint,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
          </View>
        </View>
      </View>
      <View
        testID="film-filter-bar"
        style={{
          backgroundColor: rack ? '#161c1a' : '#f0efe9',
          borderBottomWidth: 1,
          borderBottomColor: rack ? '#293330' : '#dfddd5',
          paddingVertical: 7,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6, alignItems: 'center' }}
        >
          {hasStatusMetadata &&
            (
              [
                ['active', '在产'],
                ['discontinued', '已停产'],
              ] as [FilmStatusFilter, string][]
            ).map(([key, label]) => {
              const on = filter.status === key
              return (
                <Pressable
                  key={'st-' + key}
                  testID={'film-filter-status-' + key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() =>
                    setFilter((f) => ({ ...f, status: f.status === key ? 'all' : key }))
                  }
                  style={{
                    paddingHorizontal: 10,
                    minHeight: 30,
                    borderRadius: 7,
                    justifyContent: 'center',
                    backgroundColor: on
                      ? key === 'discontinued'
                        ? '#a85d1a'
                        : '#215c43'
                      : rack
                        ? '#232c29'
                        : '#e3e0d7',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: on ? '#fff' : rack ? '#c9d6d1' : C.ink,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              )
            })}
          {(
            [
              ['c41', '彩负'],
              ['bw', '黑白'],
              ['e6', '反转'],
              ['cine', '电影'],
            ] as [FilmCategoryFilter, string][]
          ).map(([key, label]) => {
            const on = filter.category === key
            return (
              <Pressable
                key={'cat-' + key}
                testID={'film-filter-cat-' + key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() =>
                  setFilter((f) => ({ ...f, category: f.category === key ? 'all' : key }))
                }
                style={{
                  paddingHorizontal: 10,
                  minHeight: 30,
                  borderRadius: 7,
                  justifyContent: 'center',
                  backgroundColor: on
                    ? rack
                      ? '#e8ece6'
                      : C.ink
                    : rack
                      ? '#232c29'
                      : '#e3e0d7',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: on ? (rack ? '#141917' : '#fff') : rack ? '#c9d6d1' : C.ink,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
          {(
            [
              ['low', 'ISO ≤100'],
              ['mid', '200–400'],
              ['high', '≥500'],
            ] as [FilmIsoFilter, string][]
          ).map(([key, label]) => {
            const on = filter.iso === key
            return (
              <Pressable
                key={'iso-' + key}
                testID={'film-filter-iso-' + key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setFilter((f) => ({ ...f, iso: f.iso === key ? 'all' : key }))}
                style={{
                  paddingHorizontal: 9,
                  minHeight: 30,
                  borderRadius: 7,
                  justifyContent: 'center',
                  backgroundColor: on
                    ? rack
                      ? '#e8ece6'
                      : C.ink
                    : rack
                      ? '#232c29'
                      : '#e3e0d7',
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: on ? (rack ? '#141917' : '#fff') : rack ? '#9eb0aa' : C.hint,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
          {activeFilter && (
            <Pressable
              testID="film-filter-reset"
              accessibilityRole="button"
              onPress={() => setFilter(DEFAULT_FILM_FILTER)}
              style={{ paddingHorizontal: 8, minHeight: 30, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#ff7045' }}>重置</Text>
            </Pressable>
          )}
        </ScrollView>
      </View>
      <ScrollView
        testID="library-list"
        ref={list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y
          if (rack && !reduced) setScrollY(y)
          const active = letters.reduce(
            (found, key) => (offsets.current[key] <= y + 2 ? key : found),
            letters[0],
          )
          setCurrent(active)
        }}
        contentContainerStyle={{
          paddingLeft: rack ? 14 : 18,
          paddingRight: 40,
          paddingBottom: 24,
        }}
      >
        {total === 0 ? (
          <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: rack ? '#e0eae2' : C.ink }}>
              当前筛选条件下暂无胶片
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setFilter(DEFAULT_FILM_FILTER)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: C.accent,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff' }}>清空筛选条件</Text>
            </Pressable>
          </View>
        ) : rack ? (
          rackContents
        ) : (
          listContents
        )}
      </ScrollView>
      {letters.length > 0 && <LetterRail letters={letters} current={current} onChoose={jump} dark={rack} />}
    </View>
  )
}
