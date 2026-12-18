import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  AccessibilityInfo,
  Animated,
  View,
  Text,
  Pressable,
  Keyboard,
  KeyboardAvoidingView,
  BackHandler,
  ActivityIndicator,
  StatusBar,
  Platform,
  StyleSheet,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { BookOpen, Archive, Film } from 'lucide-react-native'
import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite'
import { Catalog, type Article } from './src/catalog'
import { edition } from './src/edition'
import { ACTIVE_CATALOG } from './src/catalog/active'
import {
  loadActiveCatalogSpec,
  resetToBundledCatalog,
  type ActiveCatalogSpec,
} from './src/catalog/ota'
import { Journal, type Review } from './src/storage'
import { incrementKitRollCount } from './src/kitLedger'
import { type Snapshot, type PlanDraft, type Recipe, type Roll, type RunPlan } from './src/domain'
import { Library, short } from './src/ui/Library'
import type { TrailStop } from './src/ui/ReadingTrail'
import { exhibitsFor, ExhibitReader, type Exhibit } from './src/ui/Exhibits'
import { Handbook } from './src/ui/Handbook'
import { Detail } from './src/ui/ArticlePage'
import { Rolls, EditRoll, Record, Archives } from './src/ui/Records'
import { RecipeEditor } from './src/ui/Recipe'
import { Presets } from './src/ui/Presets'
import { Prepare, ReviewPage, withRecipe } from './src/ui/Planning'
import { Settings } from './src/ui/Settings'
import { RuntimeScreen, type RunSession } from './src/runtime'
import { C, Body, Btn, Page } from './src/ui/kit'
import { SharedTransitionProvider, useSharedTransition } from './src/ui/SharedTransition'
import { VisualPackProvider } from './src/catalog/visualPack'

function SceneReveal({
  active,
  animate,
  slide = true,
  children,
}: {
  active: boolean
  animate: boolean
  slide?: boolean
  children: React.ReactNode
}) {
  const anim = useRef(new Animated.Value(animate ? 0 : 1)).current
  useEffect(() => {
    if (!animate) {
      anim.setValue(1)
      return
    }
    let live = true
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!live) return
      if (reduced) {
        anim.setValue(1)
        return
      }
      Animated.spring(anim, {
        toValue: 1,
        stiffness: 260,
        damping: 26,
        mass: 0.85,
        useNativeDriver: Platform.OS !== 'web',
      }).start()
    })
    return () => {
      live = false
    }
  }, [anim, animate])
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: animate ? anim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) : 1,
        transform:
          animate && slide
            ? [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }]
            : active
              ? undefined
              : [{ scale: 0.985 }],
      }}
    >
      {children}
    </Animated.View>
  )
}

type Route =
  | { page: 'library' | 'rolls' | 'archives' | 'settings' | 'presets' }
  | { page: 'detail'; id: string; title: string }
  | { page: 'handbook'; id: string }
  | { page: 'exhibit'; exhibit: Exhibit; visit: number }
  | { page: 'edit'; roll?: Roll; article?: Article; openPicker?: boolean }
  | { page: 'prepare'; id: string }
  | { page: 'recipe'; input: Snapshot; base?: Recipe; from?: PlanDraft }
  | { page: 'review'; record: Review }
  | { page: 'run'; plan: RunPlan; saved?: RunSession }
  | { page: 'record'; session: RunSession }
const nav = [
  ['library', '资料馆', BookOpen],
  ['rolls', '这一卷', Film],
  ['archives', '冲后档案', Archive],
] as const
// A zero-size parent invalidates FlatList's measured window. Keep the list laid
// out under the next page, but remove it from pointer and keyboard navigation.
const covered = {
  ...StyleSheet.absoluteFill,
  opacity: 0,
  pointerEvents: 'none' as const,
  ...(Platform.OS === 'web' ? { visibility: 'hidden' } : {}),
}

// The current lookup seeds the new screen. Older entries keep only their
// route metadata after leaving the small mounted window.
function Reader({
  id,
  catalog,
  seed,
  active,
  back,
  children,
}: {
  id: string
  catalog: Catalog
  seed?: Article
  active: boolean
  back: () => void
  children: (item: Article) => React.ReactNode
}) {
  // A long jump can bring several old routes back inside the mounted window.
  // Only hydrate the destination. Neighbours wait until actually revisited.
  const [article, load] = useState<Article | null | undefined>(() =>
    seed?.id === id ? seed : undefined,
  )
  useEffect(() => {
    if (active && article === undefined) load(catalog.get(id))
  }, [active, article, catalog, id])
  if (article === undefined) return null
  return article ? (
    children(article)
  ) : (
    <Page title="资料馆" back={back}>
      <View testID="library-missing-entry" style={{ gap: 10 }}>
        <Body>
          当前资料库版本（v{ACTIVE_CATALOG.manifest.version}）未收录条目「{id}」。
        </Body>
        <Body muted>
          原有收藏与引用已保留；若曾回退资料库版本，请切换至包含该条目的资料版本后再读。
        </Body>
      </View>
    </Page>
  )
}

function readingPath(stack: Route[]): TrailStop[] {
  const path: TrailStop[] = []
  const seen = new Set<string>()
  for (let i = stack.length - 2; i >= 0; i--) {
    const item = stack[i]
    if (item.page === 'detail') {
      // The same article can be visited once before and once after an exhibit.
      const id = seen.has(item.id) ? item.id + '-visit-' + i : item.id
      seen.add(item.id)
      path.push({ index: i, id, title: item.title })
    } else if (item.page === 'handbook') path.push({ index: i, id: 'handbook', title: '手册对读' })
    else if (item.page === 'exhibit') {
      const { key } = item.exhibit
      const name = { mail: '信封', cinema: '银幕', roll: '画幅' }[key]
      path.push({ index: i, id: 'exhibit-' + key, title: '打开胶卷盒 · ' + name })
    } else {
      // A citation opened from roll preparation must stay in that task.
      if (item.page === 'library') path.push({ index: i, id: 'home', title: '资料馆' })
      break
    }
  }
  return path
}

function Mobile({
  db,
  catalogSpec,
  onCatalogChange,
}: {
  db: SQLiteDatabase
  catalogSpec: ActiveCatalogSpec
  onCatalogChange: (next: ActiveCatalogSpec) => void
}) {
  const personal = useSQLiteContext()
  const { cancel: cancelTransition } = useSharedTransition()
  const j = useMemo(() => new Journal(personal), [personal])
  const catalog = useMemo(() => new Catalog(db), [db])
  const exhibits = useMemo(() => exhibitsFor(catalog), [catalog])
  const visit = useRef(0)
  const [query, search] = useState(''),
    [tab, filter] = useState('精选')
  const [prefs, P] = useState(
    () => j.read('prefs') ?? { mode: 'companion' as const, stars: [] as string[] },
  )
  const [error, E] = useState('')
  const [seed, preload] = useState<Article>()
  const [stack, set] = useState<Route[]>(() => {
    const saved = j.all('run').find((x) => x.status === 'active')
    return saved ? [{ page: 'rolls' }, { page: 'run', plan: saved.plan, saved }] : [{ page: 'library' }]
  })
  const route = stack[stack.length - 1]
  const trail = useMemo(() => (route.page === 'detail' ? readingPath(stack) : []), [stack, route])
  const go = (to: Route, article?: Article) => {
    if (route.page === 'library' || route.page === 'detail') Keyboard.dismiss()
    E('')
    preload(article)
    set((old) => [...old, to])
  }
  const back = () => {
    cancelTransition()
    if (route.page === 'detail') Keyboard.dismiss()
    P(j.read('prefs') ?? prefs)
    preload(undefined)
    set((old) => (old.length > 1 ? old.slice(0, -1) : old))
  }
  const returnTo = (index: number) => {
    cancelTransition()
    Keyboard.dismiss()
    E('')
    preload(undefined)
    set(stack.slice(0, index + 1))
  }
  const open = (id: string) => {
    // Material, process and source frequently link back to one another.
    for (let i = stack.length - 1; i >= 0; i--) {
      const screen = stack[i]
      if (screen.page !== 'detail') break
      if (screen.id === id) return returnTo(i)
    }
    const article = catalog.get(id)
    if (!article) return E('此条目尚未收录，点按关闭')
    const title = article.kind === 'film' ? short(article.title) : article.title
    go({ page: 'detail', id, title }, article)
  }
  const settings = () => go({ page: 'settings' })
  const presets = () => go({ page: 'presets' })
  const read = (exhibit: Exhibit) => {
    const existing = stack.findIndex((r) => r.page === 'exhibit' && r.exhibit.key === exhibit.key)
    const reader = { page: 'exhibit' as const, exhibit, visit: ++visit.current }
    if (existing < 0) go(reader)
    // An explicit work link starts at that interview, even if the reader
    // below the current article is still displaying the other film.
    else if (exhibit.key === 'cinema' && exhibit.initial) set([...stack.slice(0, existing), reader])
    else set(stack.slice(0, existing + 1))
  }
  const prepare = (roll: Roll) => go({ page: 'prepare', id: roll.id })
  const resume = (saved: RunSession) => go({ page: 'run', plan: saved.plan, saved })
  const recipe = (input: Snapshot, base?: Recipe, from?: PlanDraft) =>
    go({ page: 'recipe', input, base, from })
  const start = (plan: RunPlan) => {
    const active = j.all('run').find((x) => x.status === 'active')
    if (active) {
      resume(active)
      return
    }
    try {
      j.put('plan', plan, plan.run_plan_id)
      go({ page: 'run', plan })
    } catch {
      E('无法保存所选计划，未开始运行')
    }
  }
  useEffect(() => {
    if (route.page === 'run') return // The runner owns back presses while recording.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length < 2) return false
      back()
      return true
    })
    return () => sub.remove()
  }, [stack])
  function page(route: Route, active = true) {
    switch (route.page) {
      case 'library':
        return (
          <Library
            {...{
              catalog,
              exhibits,
              read,
              settings,
              open,
              query,
              tab,
              stars: prefs.stars,
              setQuery: search,
              setTab: filter,
              compare: (source: Article) => go({ page: 'handbook', id: source.id }, source),
            }}
          />
        )
      case 'handbook':
        return (
          <Reader key={route.id} id={route.id} {...{ catalog, seed, back, active }}>
            {(source) => <Handbook source={source} {...{ catalog, open, back }} />}
          </Reader>
        )
      case 'exhibit':
        return <ExhibitReader key={route.visit} exhibit={route.exhibit} {...{ open, back }} />
      case 'detail': {
        const marked = prefs.stars.includes(route.id)
        return (
          <Reader key={route.id} id={route.id} {...{ catalog, seed, back, active }}>
            {(a) => (
              <Detail
                {...{ a, back, open, catalog, marked, read, returnTo }}
                trail={active ? trail : []}
                exhibit={exhibits.find(
                  (item) =>
                    item.anchor.id === a.id ||
                    item.story?.id === a.id ||
                    (item.key === 'cinema' && item.works.some(({ work }) => work.id === a.id)),
                )}
                start={() => go({ page: 'edit', article: a })}
                star={() => {
                  const next = {
                    ...prefs,
                    stars: marked ? prefs.stars.filter((x) => x !== a.id) : [a.id, ...prefs.stars],
                  }
                  j.put('prefs', next)
                  P(next)
                }}
              />
            )}
          </Reader>
        )
      }
      case 'edit': {
        const activeRun = j.all('run').find((x) => x.status === 'active')
        const canDelete = !route.roll || !activeRun?.plan.rolls.some((x) => x.id === route.roll!.id)
        return (
          <EditRoll
            article={route.article}
            roll={route.roll}
            catalog={catalog}
            initialPickerOpen={route.openPicker}
            canDelete={canDelete}
            back={back}
            save={(r) => {
              try {
                j.put('roll', r, r.id)
                set([{ page: 'rolls' }, { page: 'prepare', id: r.id }])
              } catch {
                E('胶卷未保存，请检查可用空间')
              }
            }}
            saveOnly={(r) => {
              try {
                j.put('roll', r, r.id)
                set([{ page: 'rolls' }])
              } catch {
                E('胶卷未保存，请检查可用空间')
              }
            }}
            remove={(id) => {
              try {
                j.atomic(() => {
                  j.remove('setup', id)
                  j.remove('task', id)
                  j.remove('roll', id)
                })
                set([{ page: 'rolls' }])
              } catch {
                E('无法删除这一卷')
              }
            }}
          />
        )
      }
      case 'rolls':
        return (
          <Rolls
            journal={j}
            catalog={catalog}
            {...{ prepare, resume, presets, settings }}
            edit={(openPicker = true) => go({ page: 'edit', openPicker })}
            pickFilm={(filmId) => {
              const art = catalog.get(filmId)
              go(art ? { page: 'edit', article: art } : { page: 'edit', openPicker: true })
            }}
            openArchive={(session) => go({ page: 'record', session })}
          />
        )
      case 'presets':
        return <Presets journal={j} back={back} />
      case 'prepare': {
        const roll = j.read('roll', route.id)
        if (!roll) {
          return (
            <Rolls
              journal={j}
              catalog={catalog}
              {...{ prepare, resume, presets, settings }}
              edit={(openPicker = true) => go({ page: 'edit', openPicker })}
              pickFilm={(filmId) => {
                const art = catalog.get(filmId)
                go(art ? { page: 'edit', article: art } : { page: 'edit', openPicker: true })
              }}
              openArchive={(session) => go({ page: 'record', session })}
            />
          )
        }
        return (
          <Prepare
            journal={j}
            {...{ roll, catalog, back, settings, presets, recipe, open, start }}
            edit={() => go({ page: 'edit', roll })}
            review={(record) => go({ page: 'review', record })}
          />
        )
      }
      case 'recipe':
        return (
          <RecipeEditor
            {...route}
            back={back}
            save={(r) => {
              const input = withRecipe(route.input, r),
                id = input.rolls[0].id
              try {
                j.atomic(() => {
                  j.put('recipe', r, r.id)
                  j.put('setup', input, id)
                })
                set([{ page: 'rolls' }, { page: 'prepare', id }])
              } catch {
                E('配方未保存，请检查本机存储')
              }
            }}
          />
        )
      case 'review':
        return (
          <ReviewPage
            record={route.record}
            journal={j}
            {...{ back, start }}
            revise={(r) => recipe(route.record.input, r, route.record.draft)}
          />
        )
      case 'settings':
        return (
          <Settings
            j={j}
            catalog={catalog}
            catalogSpec={catalogSpec}
            onCatalogChange={onCatalogChange}
            back={back}
          />
        )
      case 'archives':
        return <Archives journal={j} settings={settings} open={(session) => go({ page: 'record', session })} />
      case 'record':
        return (
          <Record
            journal={j}
            catalog={catalog}
            r={route.session}
            back={back}
            done={() => set([{ page: 'archives' }])}
          />
        )
      case 'run':
        return (
          <RuntimeScreen
            {...route}
            mode={prefs.mode}
            narration={j.read('narration', route.plan.run_plan_id)}
            onBack={back}
            onSave={(r) => j.put('run', r, r.id)}
            onFinish={(session) => {
              if (session.status === 'completed' && session.plan.kind !== 'drill') {
                const firstRoll = session.plan.rolls[0]
                const ms = firstRoll ? j.read('manuscript', firstRoll.id) : undefined
                if (ms?.boundKitId) {
                  const kit = j.read('kit_ledger', ms.boundKitId)
                  if (kit) {
                    try {
                      j.put(
                        'kit_ledger',
                        incrementKitRollCount(kit, session.plan.rolls.length, session.id),
                        kit.id,
                      )
                    } catch {}
                  }
                }
              }
              set([{ page: 'archives' }, { page: 'record', session }])
            }}
          />
        )
    }
  }
  if (route.page === 'run') return page(route)
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: '#dfdfda' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 600, backgroundColor: C.paper }}>
        <SafeAreaView style={{ flex: 1 }}>
          <StatusBar barStyle="dark-content" />
          {!!error && (
            <Pressable onPress={() => E('')} style={{ backgroundColor: '#ffe4d4', padding: 12 }}>
              <Body>{error}</Body>
            </Pressable>
          )}
          <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
            {/* Leave the reader mounted behind linked articles. This preserves the exact
                FlatList window, open citations and scroll position without replaying queries. */}
            {stack
              .map((screen, i) => {
                const active = i === stack.length - 1
                if (
                  !active &&
                  screen.page !== 'library' &&
                  screen.page !== 'handbook' &&
                  screen.page !== 'exhibit' &&
                  (screen.page !== 'detail' || i < stack.length - 4)
                )
                  return null
                return (
                  <View
                    key={screen.page + i}
                    style={active ? { flex: 1 } : covered}
                    accessibilityElementsHidden={!active}
                    importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
                  >
                    <SceneReveal active={active} animate={active && i > 0} slide={screen.page !== 'detail'}>
                      {page(screen, active)}
                    </SceneReveal>
                  </View>
                )
              })
              .reverse()}
          </KeyboardAvoidingView>
          {stack.length === 1 && (
            <View
              style={{
                flexDirection: 'row',
                borderTopColor: C.line,
                borderTopWidth: 1,
                paddingBottom: 5,
              }}
            >
              {nav.map(([key, name, Icon]) => {
                const selected = route.page === key,
                  color = selected ? C.accent : C.hint
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => set([{ page: key }])}
                    style={{ flex: 1, alignItems: 'center', gap: 4, paddingTop: 11, paddingBottom: 7 }}
                  >
                    <Icon size={23} color={color} strokeWidth={selected ? 2.25 : 1.7} />
                    <Text style={{ fontSize: 12, fontWeight: selected ? '700' : '500', color }}>
                      {name}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          )}
        </SafeAreaView>
      </View>
    </View>
  )
}
class Failure extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: 25, gap: 16 }}>
        <Body>
          无法继续显示当前记录。请检查可用空间，重试后核对最后一次已保存的动作。实际经过时间不会暂停。
        </Body>
        <Btn label="重新打开" action={() => this.setState({ failed: false })} />
      </SafeAreaView>
    ) : (
      this.props.children
    )
  }
}
function Data({
  ready,
  catalogSpec,
  onCatalogChange,
}: {
  ready: () => Promise<void>
  catalogSpec: ActiveCatalogSpec
  onCatalogChange: (next: ActiveCatalogSpec) => void
}) {
  const db = useSQLiteContext()
  return (
    <SQLiteProvider databaseName="silver-journal.db" onInit={ready}>
      <VisualPackProvider>
        <SharedTransitionProvider>
          <Mobile db={db} catalogSpec={catalogSpec} onCatalogChange={onCatalogChange} />
        </SharedTransitionProvider>
      </VisualPackProvider>
    </SQLiteProvider>
  )
}
export default function App() {
  useEffect(() => edition.mount?.(), [])
  const [loading, set] = useState(true)
  const [catalogSpec, setCatalogSpec] = useState<ActiveCatalogSpec>(() => loadActiveCatalogSpec())
  const ready = React.useCallback(async () => set(false), [])
  const switchCatalog = React.useCallback((next: ActiveCatalogSpec) => {
    set(true)
    setCatalogSpec(next)
  }, [])
  const handleCatalogError = React.useCallback(() => {
    // If a downloaded OTA catalog ever fails to open, fall back safely to the bundled DB.
    if (catalogSpec.source === 'ota') {
      setCatalogSpec(resetToBundledCatalog())
    }
  }, [catalogSpec.source])
  return (
    <SafeAreaProvider>
      <Failure>
        <View style={{ flex: 1, backgroundColor: C.paper }}>
          {loading && (
            <View style={{ position: 'absolute', alignSelf: 'center', top: '45%', gap: 10 }}>
              <ActivityIndicator color={C.accent} />
              <Body muted>打开银盐手册</Body>
            </View>
          )}
          <SQLiteProvider
            key={catalogSpec.databaseName}
            databaseName={catalogSpec.databaseName}
            assetSource={catalogSpec.assetSource}
            onError={handleCatalogError}
          >
            <Data
              ready={ready}
              catalogSpec={catalogSpec}
              onCatalogChange={switchCatalog}
            />
          </SQLiteProvider>
        </View>
      </Failure>
    </SafeAreaProvider>
  )
}
