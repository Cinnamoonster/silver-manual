import React, { useEffect, useId, useRef, useState } from 'react'
import { AccessibilityInfo, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native'
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { Carton } from './Carton'
import { BrandMark } from './BrandMark'
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FileText } from 'lucide-react-native'
import type { Article, Catalog, Kind, Section, Summary } from '../catalog'
import { C, style as s } from './kit'
import { Entry, filmIntro, filmReference, IndexTab, objectOf, short } from './LibraryEntries'
import { ObjectArt } from './Objects'
import { ExhibitShelf, type ExhibitsProps } from './Exhibits'
import { stepSpring, type SpringState } from './motion'
import { measureNode, useSharedTransition } from './SharedTransition'

type Open = (id: string) => void
type Art = NonNullable<ReturnType<typeof objectOf>>
const tints: Record<Art, string> = { box: '#57715e', can: '#967246', slide: '#465f84' }
const number = (n: number) => String(n).padStart(2, '0')

// Spring-damped tilt & specular glare on pointer hover or scroll sweep.
function CoverBox({
  item,
  height,
  active,
  scrollOffset = 0,
}: {
  item: Summary
  height: number
  active: boolean
  scrollOffset?: number
}) {
  const box = useRef({ w: 320, h: height })
  const [pose, setPose] = useState({ lift: 0, tilt: 0, yaw: 0, glare: 0 })
  const state = useRef<{
    reduced: boolean
    frame: number
    lastTs: number
    lift: SpringState
    tilt: SpringState
    yaw: SpringState
    glare: SpringState
    target: { lift: number; tilt: number; yaw: number; glare: number }
  }>({
    reduced: false,
    frame: 0,
    lastTs: 0,
    lift: { value: 0, velocity: 0 },
    tilt: { value: 0, velocity: 0 },
    yaw: { value: 0, velocity: 0 },
    glare: { value: 0, velocity: 0 },
    target: { lift: 0, tilt: 0, yaw: 0, glare: 0 },
  }).current

  const run = () => {
    if (state.frame || state.reduced) return
    state.lastTs = performance.now()
    const cfg = { stiffness: 165, damping: 16, precision: 0.05 }
    const tick = (now: number) => {
      state.frame = 0
      const dt = (now - state.lastTs) / 1000
      state.lastTs = now
      const rL = stepSpring(state.lift, state.target.lift, dt, cfg)
      const rT = stepSpring(state.tilt, state.target.tilt, dt, cfg)
      const rY = stepSpring(state.yaw, state.target.yaw, dt, cfg)
      const rG = stepSpring(state.glare, state.target.glare, dt, cfg)
      state.lift = rL.state
      state.tilt = rT.state
      state.yaw = rY.state
      state.glare = rG.state
      setPose({
        lift: state.lift.value,
        tilt: state.tilt.value,
        yaw: state.yaw.value,
        glare: state.glare.value,
      })
      if (!(rL.settled && rT.settled && rY.settled && rG.settled)) {
        state.frame = requestAnimationFrame(tick)
      }
    }
    state.frame = requestAnimationFrame(tick)
  }

  useEffect(() => {
    let live = true
    const applyReduced = (on: boolean) => {
      if (!live) return
      state.reduced = on
      if (on) {
        cancelAnimationFrame(state.frame)
        state.frame = 0
        setPose({ lift: 0, tilt: 0, yaw: 0, glare: 0 })
      } else if (active) {
        state.lift = { value: 5.5, velocity: 0 }
        state.glare = { value: -0.6, velocity: 0 }
        state.target = { lift: 0, tilt: 0, yaw: 0, glare: 0 }
        run()
      }
    }
    AccessibilityInfo.isReduceMotionEnabled().then(applyReduced)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', applyReduced)
    return () => {
      live = false
      sub.remove()
      cancelAnimationFrame(state.frame)
      state.frame = 0
    }
  }, [active])

  const clamped = Math.max(-1.2, Math.min(1.2, scrollOffset))
  return (
    <View
      onLayout={(e) => {
        box.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }
      }}
      onPointerMove={(e) => {
        const ne = e.nativeEvent as {
          pointerType?: string
          offsetX?: number
          offsetY?: number
          locationX?: number
          locationY?: number
        }
        if (state.reduced || ne.pointerType !== 'mouse') return
        const { w, h } = box.current
        if (!w || !h) return
        const px = ne.offsetX ?? ne.locationX ?? w / 2
        const py = ne.offsetY ?? ne.locationY ?? h / 2
        const nx = Math.max(-1, Math.min(1, (px / w) * 2 - 1))
        const ny = Math.max(-1, Math.min(1, (py / h) * 2 - 1))
        state.target = { lift: 6, tilt: -ny * 12, yaw: nx * 13, glare: nx }
        run()
      }}
      onPointerLeave={() => {
        state.target = { lift: 0, tilt: 0, yaw: 0, glare: 0 }
        run()
      }}
    >
      <Carton
        item={item}
        dark
        height={height}
        lift={pose.lift + Math.max(0, 1 - Math.abs(clamped)) * 1.5}
        angle={26 + pose.yaw + clamped * 32}
        tilt={pose.tilt - Math.abs(clamped) * 9}
        glare={pose.glare - clamped * 0.9}
      />
    </View>
  )
}

// One specimen per illustration type, drawn from real search hits. A missing
// article or unillustrated material never borrows another film's packaging.
function Cover({ items, open }: { items: ReturnType<typeof highlights>['cover']; open: Open }) {
  const light = 'light' + useId().replace(/[^a-z0-9]/gi, '')
  const [selected, select] = useState(0)
  const [scrollX, setScrollX] = useState(0)
  const [width, measure] = useState(0)
  const scroll = useRef<ScrollView>(null)
  const stageRef = useRef<View>(null)
  const { launch } = useSharedTransition()
  if (!items.length) return null
  const openCover = (slide: Summary) => {
    if (objectOf(slide.id) === 'box') {
      measureNode(stageRef.current, (rect) => {
        if (rect) {
          launch({
            item: slide,
            from: rect,
            fromAngle: 26,
            fromTilt: 0,
            card: false,
          })
        }
        open(slide.id)
      })
      return
    }
    open(slide.id)
  }
  const turn = (by: number) => {
    const next = (selected + by + items.length) % items.length
    scroll.current?.scrollTo({ x: next * width, animated: false })
    setScrollX(next * width)
    select(next)
  }

  const h = Math.min(width * 0.59, 255)
  const count = items.length
  const { item, fact, reference } = items[selected]
  const name = short(item.title)
  const tone = tints[objectOf(item.id)!]
  return (
    <View
      testID="library-exhibit"
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{ marginHorizontal: -20, backgroundColor: '#111a19', overflow: 'hidden' }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height={h + 40} viewBox="0 0 390 272" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={light} cx=".45" cy=".3" rx=".72" ry=".66">
              <Stop offset="0" stopColor={tone} />
              <Stop offset=".56" stopColor={tone} stopOpacity=".48" />
              <Stop offset="1" stopColor={tone} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width={390} height={272} fill={'url(#' + light + ')'} />
          <Path
            d="M19 52V39H32 M358 39H371V52 M19 239V252H32 M358 252H371V239"
            stroke="#effbee"
            opacity=".45"
            fill="none"
            strokeWidth="1"
          />
        </Svg>
      </View>
      <View style={[s.spread, { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2 }]}>
        <View style={s.row}>
          <View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: '#ff683e' }} />
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 2, color: '#e0eae2' }}>
            胶片特写
          </Text>
        </View>
        <View style={[s.row, { gap: 6 }]}>
          <Text
            style={{ fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'], color: '#f2f3e9' }}
          >
            {number(selected + 1)}
          </Text>
          {items.map(({ item }, i) => (
            <View
              key={item.id}
              style={{ height: 2, width: 14, backgroundColor: selected === i ? '#ff7045' : '#83948a' }}
            />
          ))}
          <Text style={{ fontSize: 12, color: '#c6cfc9' }}>{number(count)}</Text>
        </View>
      </View>
      {width > 0 && (
        <View ref={stageRef} collapsable={false}>
          <ScrollView
            horizontal
            ref={scroll}
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ maxWidth: '100%' }}
            onContentSizeChange={() => scroll.current?.scrollTo({ x: selected * width, animated: false })}
            onScroll={(e) => {
              const x = e.nativeEvent.contentOffset.x
              setScrollX(x)
              select(Math.max(0, Math.min(count - 1, Math.round(x / width))))
            }}
            scrollEventThrottle={16}
          >
            {items.map(({ item: slide }, i) => {
              const art = objectOf(slide.id)!
              const offset = width > 0 ? (scrollX - i * width) / width : 0
              const scale = 1 - Math.min(0.1, Math.abs(offset) * 0.08)
              return (
                <Pressable
                  key={slide.id}
                  accessible={false}
                  tabIndex={-1}
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                  onPress={() => openCover(slide)}
                  style={({ pressed }) => ({
                    width,
                    opacity: pressed ? 0.84 : 1,
                    transform: [{ scale }],
                  })}
                >
                  {art === 'box' ? (
                    <CoverBox item={slide} height={h} active={i === selected} scrollOffset={offset} />
                  ) : (
                    <ObjectArt id={slide.id} width="100%" height={h} variant={art} />
                  )}
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      )}
      <View style={{ paddingBottom: 7, paddingTop: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.title + '。' + fact.value}
          testID={'library-feature-' + item.id}
          onPress={() => openCover(item)}
          style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
        >
          <View style={{ paddingHorizontal: 21, gap: 5 }}>
            <Text style={{ fontSize: 13, fontWeight: '500', color: '#c1d1c7' }}>{item.subtitle}</Text>
            <View style={[s.row, { alignItems: 'flex-end' }]}>
              <Text style={[s.title, { color: '#fffff5', flex: 1, fontSize: 27, letterSpacing: -0.9 }]}>
                {name.replaceAll(' / ', '\u00a0/\u00a0')}
              </Text>
              <ArrowUpRight color="#fffff5" size={26} />
            </View>
            <Text style={{ color: '#e0e8e2', fontSize: 14, lineHeight: 21 }}>{fact.value}</Text>
          </View>
        </Pressable>
        <Pressable
          testID={'library-reference-' + item.id}
          accessibilityRole="button"
          onPress={() => open(reference.target)}
          style={({ pressed }) => [
            s.row,
            { marginHorizontal: 21, minHeight: 44, gap: 6, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <FileText size={14} color="#afcaba" />
          <Text style={{ color: '#bcd6c6', flexShrink: 1, fontSize: 13, lineHeight: 18 }}>
            {reference.label}
          </Text>
          <ChevronRight color="#afcaba" size={15} />
        </Pressable>
      </View>
      {count > 1 &&
        [-1, 1].map((dir) => (
          <Pressable
            key={dir}
            accessibilityRole="button"
            accessibilityLabel={dir === 1 ? '下一个专题' : '上一个专题'}
            testID={dir === 1 ? 'library-feature-next' : undefined}
            style={({ pressed }) => ({
              position: 'absolute',
              [dir === 1 ? 'right' : 'left']: 6,
              top: h / 2 + 4,
              width: 46,
              height: 46,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
            onPress={() => turn(dir)}
          >
            {dir === 1 ? (
              <ChevronRight color="#eee" size={25} strokeWidth={1.6} />
            ) : (
              <ChevronLeft color="#eee" size={25} strokeWidth={1.6} />
            )}
          </Pressable>
        ))}
    </View>
  )
}
function Shelf({ title, link, action }: { title: string; link: string; action: () => void }) {
  return (
    <View style={[s.spread, { marginTop: 16 }]}>
      <Text accessibilityRole="header" style={[s.head, { fontSize: 21, flexShrink: 1 }]}>
        {title}
      </Text>
      <Pressable accessibilityRole="button" onPress={action} style={{ paddingVertical: 12 }}>
        <Text style={s.muted}>{link} ↗</Text>
      </Pressable>
    </View>
  )
}

const featuredStoryIds = [
  'story-curated-01',
  'story-curated-04',
  'story-curated-05',
  'story-curated-06',
  'story-curated-07',
  'story-curated-12',
]
const featuredBrandIds = ['era', 'lucky', 'kodak', 'fujifilm', 'ilford', 'orwo', 'polaroid', 'agfa']
const featuredPackagingIds = [
  'c6cdb442b65a4e83ac71331c8fffe6f8',
  '96dd905b730e446fbe34b5daef15ac3c',
  '5f2a25eea5ed4846862cce7ae96c2585',
  '483191da2aa742bba3343cbe9f296477',
]

function prioritize(items: Summary[], preferredIds: string[], limit: number) {
  const byId = new Map(items.map((x) => [x.id, x]))
  const picked: Summary[] = []
  const used = new Set<string>()
  for (const id of preferredIds) {
    const match = byId.get(id)
    if (match && !used.has(id)) {
      picked.push(match)
      used.add(id)
    }
  }
  for (const item of items) {
    if (picked.length >= limit) break
    if (!used.has(item.id)) {
      picked.push(item)
      used.add(item.id)
    }
  }
  return picked.slice(0, limit)
}

function countSection(catalog: Catalog, section: Section) {
  let total = 0
  for (let offset = 0; ; offset += 100) {
    const page = catalog.search('', 'source', 100, offset, section)
    total += page.length
    if (page.length < 100) break
  }
  return total
}

export function highlights(catalog: Catalog) {
  const seen = new Set<Art>()
  const candidates = catalog.search('', 'film', 26, 0)
  // Start with the illustrated carton that can also be explored in multiple formats.
  const illustrated = candidates
    .sort((a, b) => Number(b.id === 'pdf-hp5') - Number(a.id === 'pdf-hp5'))
    .filter((item) => {
      const art = objectOf(item.id)
      if (!art || seen.has(art)) return false
      seen.add(art)
      return true
    })
    .flatMap((row) => {
      const item = catalog.get(row.id)
      const fact = item && filmIntro(item)
      return item && fact ? [{ item, fact }] : []
    })
  const evidence = new Map(
    catalog.assertions(illustrated.map(({ fact }) => fact.assertion_id)).map((e) => [e.id, e]),
  )
  const cover = illustrated.map(({ item, fact }) => ({
    item,
    fact,
    reference: filmReference(item, fact, evidence.get(fact.assertion_id)),
  }))
  const article = (row: Summary) => catalog.get(row.id)

  let handbook: Article | undefined
  for (const row of catalog.search('手册', 'source', 6, 0)) {
    const entry = article(row)
    if (entry?.documents.length && entry.related.filter((r) => r.kind === 'film').length >= 2) {
      handbook = entry
      break
    }
  }
  const examples =
    handbook?.related
      .filter((r) => r.kind === 'film')
      .slice(0, 2)
      .map(article)
      .filter((a): a is Article => !!a) ?? []
  const studies = catalog
    .search('反转', 'process', 26, 0)
    .map(article)
    .filter((a): a is Article => !!a && a.observations.length > 0)
  const coverIds = new Set(cover.map(({ item }) => item.id))
  const moreFilms = candidates.filter((item) => !coverIds.has(item.id)).slice(0, 4)
  const works = catalog.search('', 'work', 3, 0)
  const histories = catalog.search('年表', 'source', 3, 0)
  const storyPool = catalog.search('', 'source', 60, 0, 'story')
  const brandPool = catalog.search('', 'source', 40, 0, 'brand')
  const packagingPool = catalog.search('', 'source', 80, 0, 'packaging')
  const stories = prioritize(storyPool, featuredStoryIds, 6)
  const brands = prioritize(brandPool, featuredBrandIds, 10)
  const packaging = prioritize(packagingPool, featuredPackagingIds, 3)
  const counts = {
    story: storyPool.length < 60 ? storyPool.length : countSection(catalog, 'story'),
    brand: brandPool.length < 40 ? brandPool.length : countSection(catalog, 'brand'),
    packaging: packagingPool.length < 80 ? packagingPool.length : countSection(catalog, 'packaging'),
  }
  return {
    cover,
    moreFilms,
    handbook,
    examples,
    studies,
    works,
    histories,
    stories,
    brands,
    packaging,
    counts,
  }
}

export function LibraryHome({
  picks,
  open,
  compare,
  select,
  selectSection,
  exhibits,
  read,
}: ExhibitsProps & {
  picks: ReturnType<typeof highlights>
  open: Open
  compare: (source: Article) => void
  select: (kind: Kind) => void
  selectSection: (section: Section) => void
}) {
  const {
    cover,
    moreFilms,
    handbook,
    examples,
    studies,
    works,
    histories,
    stories,
    brands,
    packaging,
    counts,
  } = picks
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
    >
      <Cover items={cover} open={open} />
      <ExhibitShelf {...{ exhibits, read }} />
      {stories.length > 0 && (
        <View testID="library-home-stories" style={{ marginBottom: 4 }}>
          <Shelf
            title="胶片故事"
            link={'全部 ' + counts.story + ' 篇'}
            action={() => selectSection('story')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 11, paddingVertical: 4 }}
          >
            {stories.map((item) => (
              <Pressable
                key={item.id}
                testID={'library-home-story-' + item.id}
                accessibilityRole="button"
                onPress={() => open(item.id)}
                style={({ pressed }) => ({
                  width: 244,
                  backgroundColor: '#f2f1e9',
                  borderColor: '#d9d7cc',
                  borderWidth: 1,
                  borderRadius: 10,
                  padding: 13,
                  gap: 6,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <View style={[s.spread, { gap: 6 }]}>
                  <View style={[s.row, { gap: 5, flex: 1 }]}>
                    <BookOpen size={13} color={C.green} />
                    <Text
                      numberOfLines={1}
                      style={[s.meta, { color: C.green, letterSpacing: 0, flexShrink: 1 }]}
                    >
                      {item.subtitle}
                    </Text>
                  </View>
                  <ArrowUpRight size={15} color={C.hint} />
                </View>
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 16, fontWeight: '700', color: C.ink, lineHeight: 22 }}
                >
                  {item.title}
                </Text>
                <Text numberOfLines={2} style={[s.muted, { fontSize: 13, lineHeight: 19 }]}>
                  {item.summary}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {brands.length > 0 && (
        <View testID="library-home-brands" style={{ marginBottom: 4 }}>
          <Shelf
            title="品牌档案"
            link={'全部 ' + counts.brand + ' 家'}
            action={() => selectSection('brand')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {brands.map((item) => (
              <Pressable
                key={item.id}
                testID={'library-home-brand-' + item.id}
                accessibilityRole="button"
                onPress={() => open(item.id)}
                style={({ pressed }) => [
                  s.row,
                  {
                    minHeight: 46,
                    paddingLeft: 8,
                    paddingRight: 13,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: '#f1f0e8',
                    borderColor: '#d6d5ca',
                    borderWidth: 1,
                    gap: 9,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <BrandMark brandId={item.id} title={item.title} size="sm" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{item.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {packaging.length > 0 && (
        <View testID="library-home-packaging" style={{ marginBottom: 4 }}>
          <Shelf
            title="胶片包装档案"
            link={'全部 ' + counts.packaging + ' 件'}
            action={() => selectSection('packaging')}
          />
          <View style={{ gap: 8 }}>
            {packaging.map((item) => (
              <Pressable
                key={item.id}
                testID={'library-home-packaging-' + item.id}
                accessibilityRole="button"
                onPress={() => open(item.id)}
                style={({ pressed }) => [
                  s.row,
                  {
                    backgroundColor: '#f7f5ec',
                    borderColor: '#d6d1c2',
                    borderWidth: 1,
                    borderLeftColor: C.accent,
                    borderLeftWidth: 3,
                    borderRadius: 9,
                    paddingHorizontal: 11,
                    paddingVertical: 9,
                    gap: 10,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <View style={{ width: 76 }}>
                  <Carton item={item} height={56} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={[s.spread, { gap: 8 }]}>
                    <Text numberOfLines={1} style={[s.meta, { color: C.accent, flexShrink: 1 }]}>
                      {item.subtitle}
                    </Text>
                    <ChevronRight size={15} color={C.hint} />
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>
                    {item.title}
                  </Text>
                  <Text numberOfLines={1} style={[s.muted, { fontSize: 12 }]}>
                    {item.tags.slice(1, 5).join(' · ')}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {handbook && examples.length === 2 && (
        <View>
          <Shelf title="手册对读" link="查看原件信息" action={() => open(handbook.id)} />
          <Pressable
            testID="library-compare-open"
            accessibilityRole="button"
            accessibilityLabel="选择两款胶片对读"
            onPress={() => compare(handbook)}
            style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={[s.muted, { color: C.ink }]}>{handbook.title}</Text>
            <View style={{ flexDirection: 'row', gap: 9 }}>
              {examples.map((item) => (
                <View key={item.id} style={{ flex: 1 }}>
                  <IndexTab
                    item={item}
                    large
                    designation={
                      item.facts.find(
                        (f) => f.label === '手册标记' && f.source_ids.includes(handbook.id),
                      )?.value || '标记未收录'
                    }
                  />
                </View>
              ))}
            </View>
            <View style={[s.spread, { paddingVertical: 4 }]}>
              <Text style={[s.meta, { flex: 1 }]}>
                {[
                  handbook.documents[0]?.version,
                  handbook.related.filter((x) => x.kind === 'film').length + ' 条关联专题',
                ]
                  .filter(Boolean)
                  .join('　·　')}
              </Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.green }}>选择两款对读 ↗</Text>
            </View>
          </Pressable>
        </View>
      )}
      {studies.length > 0 && (
        <>
          <Shelf title="反转研究记录" link="所有工艺" action={() => select('process')} />
          {studies.map((item) => (
            <Pressable
              testID={'library-entry-' + item.id}
              key={item.id}
              accessibilityRole="button"
              style={[s.divider, { gap: 7, paddingVertical: 13 }]}
              onPress={() => open(item.id)}
            >
              <View style={s.spread}>
                <Text style={[s.meta, { color: C.accent }]}>
                  研究记录　{number(item.observations.length)} 条
                </Text>
                <ChevronRight color={C.hint} size={16} />
              </View>
              <Text style={[s.body, { fontWeight: '700' }]}>{item.title}</Text>
              <Text style={s.muted} numberOfLines={2}>
                {item.summary}
              </Text>
            </Pressable>
          ))}
        </>
      )}
      {works.length > 0 && (
        <>
          <Shelf title="作品与用材" link="所有作品" action={() => select('work')} />
          {works.map((item) => (
            <Entry key={item.id} {...{ item, open }} />
          ))}
        </>
      )}
      {histories.length > 0 && (
        <>
          <Shelf title="循着年表查片号" link="所有出处" action={() => select('source')} />
          {histories.map((item) => (
            <Entry key={item.id} {...{ item, open }} />
          ))}
        </>
      )}
      <Shelf title="更多胶片专题" link="所有专题" action={() => select('film')} />
      {(moreFilms.length ? moreFilms : cover.map(({ item }) => item)).map((item) => (
        <Entry key={item.id} {...{ item, open }} />
      ))}
    </ScrollView>
  )
}
