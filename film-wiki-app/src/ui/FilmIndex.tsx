import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from 'react-native'
import { LayoutGrid, List } from 'lucide-react-native'
import type { Catalog, Summary } from '../catalog'
import { useVisualPack } from '../catalog/visualPack'
import { C, style as s } from './kit'
import { LetterRail } from './LetterRail'
import { Entry } from './LibraryEntries'
import { BoxTopTile } from './FilmRack'

// Only the small, curated film collection is indexed in memory. The much larger
// raw directory and all search results always use Catalog's original order.
function sections(catalog: Catalog) {
  const groups = new Map<string, Summary[]>()
  for (let offset = 0; ; offset += 25) {
    const rows = catalog.search('', 'film', 26, offset)
    for (const item of rows.slice(0, 25)) {
      const initial = Array.from(item.title.trim().normalize('NFKC'))[0]?.toUpperCase()
      const letter = /^[A-Z]$/.test(initial) ? initial : '#'
      if (!groups.has(letter)) groups.set(letter, [])
      groups.get(letter)!.push(item)
    }
    if (rows.length <= 25) break
  }
  return [...groups.keys()].sort().map((letter) => ({
    letter,
    rows: groups.get(letter)!.sort((a, b) => a.title.localeCompare(b.title, 'en', { numeric: true })),
  }))
}

export function FilmIndex({ catalog, open }: { catalog: Catalog; open: (id: string) => void }) {
  const groups = useMemo(() => sections(catalog), [catalog])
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
  const total = useMemo(() => groups.reduce((sum, g) => sum + g.rows.length, 0), [groups])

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
            {rack ? '暗房胶卷架' : '胶片专题'}　{total}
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
        {rack ? rackContents : listContents}
      </ScrollView>
      <LetterRail letters={letters} current={current} onChoose={jump} dark={rack} />
    </View>
  )
}
