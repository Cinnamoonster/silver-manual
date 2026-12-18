import React, { useMemo, useState } from 'react'
import { View, Text, Pressable, Image, ScrollView, TextInput } from 'react-native'
import { BookOpen, ChevronRight, Search, Settings2, SlidersHorizontal, X } from 'lucide-react-native'
import { type Roll, uid, type Step } from '../domain'
import { type Journal, type Outcome } from '../storage'
import { edition } from '../edition'
import { summarize, type RunSession } from '../runtime'
import { C, Body, H, Page, Fold, Btn, IconBtn, Field, Choice, Photo, style as s } from './kit'
import { Carton } from './Carton'
import { DarkroomNoteSheet } from './DarkroomNoteSheet'
import { objectOf } from './LibraryEntries'
import { Memo, ObjectArt } from './Objects'
import { extractCatalogDefaults, popularRollFilms, searchRollFilms, shortFilmTitle } from './rollCatalog'
import type { Article, Catalog, Summary } from '../catalog'
import { short } from './Library'
const groups = [
  [
    '身份与来源',
    {
      sale: '销售名',
      respoolName: '分装名',
      revision: '已确认母卷型号及材料版本',
      candidates: '母卷候选（可填多个）',
      basis: '身份依据或冲突',
      batch: '母卷批号',
      source: '购买或分装来源',
      treatment: '既往处理',
    },
  ],
  [
    '日期与保存',
    {
      manufactured: '生产日期',
      expiry: '原厂有效期',
      repacked: '分装日期',
      bought: '购买日期',
      shot: '拍摄日期',
      storage: '分阶段保存史与信息来源',
    },
  ],
  [
    '感光度与曝光',
    {
      rated: '原厂标称值、口径与光源',
      dx: '暗盒 DX',
      sellerEi: '卖家建议 EI',
      compensation: '机内曝光补偿（EV）',
      meter: '相机与测光方式',
      frames: '不同 EI 的帧段或范围',
    },
  ],
] as const
export const fields: Record<string, string> = {
  pack: '包装',
  ei: '实际拍摄 EI',
  ...Object.assign({}, ...groups.map((g) => g[1])),
}
export function RollInfo({ r }: { r: Roll }) {
  return (
    <View style={s.stack}>
      <View style={s.row}>
        <Memo id={r.articleId} format={r.format} />
        <View style={{ gap: 4, flex: 1 }}>
          <Text style={s.head}>{r.name}</Text>
          <Body muted>
            {r.format || '幅面未知'}　EI {r.fields.ei || '未知'}
          </Body>
        </View>
      </View>
      <Body muted>
        母卷 {r.fields.revision || '未知'}　·　有效期 {r.fields.expiry || '未知'}
        {'\n'}保存史 {r.fields.storage || '未知'}
      </Body>
      <Fold title="本卷信息">
        {Object.entries(fields).map(([k, v]) => (
          <Body key={k}>
            {v}　{r.fields[k] || '未知'}
          </Body>
        ))}
        {!!r.photo && <Image source={{ uri: r.photo }} style={{ height: 160 }} resizeMode="contain" />}
        {!!r.fields.notes && <Body>{r.fields.notes}</Body>}
      </Fold>
    </View>
  )
}
function RollThumb({ item, format, height = 58 }: { item?: Summary | null; format: string; height?: number }) {
  if (item && item.kind === 'film') {
    const art = objectOf(item.id)
    return (
      <View style={{ width: 82 }}>
        {art === 'box' ? (
          <Carton item={item} height={height} />
        ) : (
          <ObjectArt id={item.id} variant={art} width="100%" height={height} />
        )}
      </View>
    )
  }
  return <Memo id={item?.id ?? ''} format={format} />
}

export function EditRoll({
  article,
  roll,
  catalog,
  initialPickerOpen = false,
  canDelete = false,
  back,
  save,
  saveOnly,
  remove,
}: {
  article?: Article
  roll?: Roll
  catalog?: Catalog
  initialPickerOpen?: boolean
  canDelete?: boolean
  back: () => void
  save: (r: Roll) => void
  saveOnly?: (r: Roll) => void
  remove?: (id: string) => void
}) {
  const process = article?.kind === 'process'
  const initialSelected = useMemo<Summary | null>(() => {
    if (article && !process) return article
    if (roll?.articleId && catalog) {
      const hit = catalog.get(roll.articleId)
      if (hit && (hit.kind === 'film' || hit.kind === 'raw')) return hit
    }
    return null
  }, [article, catalog, process, roll?.articleId])

  const initialDefaults = useMemo(
    () => (!roll && initialSelected ? extractCatalogDefaults(initialSelected) : null),
    [initialSelected, roll],
  )

  const [selectedFilm, setSelectedFilm] = useState<Summary | null>(initialSelected)
  const [pickerOpen, setPickerOpen] = useState(() => Boolean(catalog && !process && (initialPickerOpen || (!roll && !initialSelected))))
  const [filmQuery, setFilmQuery] = useState('')
  const [autoNamedFrom, setAutoNamedFrom] = useState<string>(initialDefaults?.name ?? '')

  const [name, N] = useState(roll?.name ?? initialDefaults?.name ?? '')
  const [format, F] = useState(roll?.format ?? initialDefaults?.suggestedFormat ?? '')
  const [photo, P] = useState(roll?.photo ?? '')
  const [values, V] = useState<Record<string, string>>(
    () =>
      roll?.fields ??
      (process
        ? { process: article!.title }
        : initialDefaults
          ? {
              candidates: initialDefaults.candidates,
              ...(initialDefaults.rated ? { rated: initialDefaults.rated } : {}),
            }
          : {}),
  )
  const [error, E] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)

  const pickerResults = useMemo(
    () => (catalog && pickerOpen ? searchRollFilms(catalog, filmQuery) : { formal: [], raw: [] }),
    [catalog, filmQuery, pickerOpen],
  )

  function pickCatalogFilm(item: Summary) {
    const def = extractCatalogDefaults(item)
    setSelectedFilm(item)
    setPickerOpen(false)
    setFilmQuery('')
    if (!name.trim() || (autoNamedFrom && name.trim() === autoNamedFrom)) {
      N(def.name)
      setAutoNamedFrom(def.name)
    }
    if (!format && def.suggestedFormat) {
      F(def.suggestedFormat)
    }
    V((prev) => ({
      ...prev,
      candidates: def.candidates,
      ...(def.rated && !prev.rated ? { rated: def.rated } : {}),
    }))
    E('')
  }

  function clearSelectedFilm() {
    if (autoNamedFrom && name.trim() === autoNamedFrom) {
      N('')
      setAutoNamedFrom('')
    }
    setSelectedFilm(null)
  }

  const field = (k: string, label: string, hint?: string) => (
    <Field
      key={k}
      label={label}
      value={values[k] ?? ''}
      change={(x) => V({ ...values, [k]: x })}
      hint={hint}
      multi={k === 'notes'}
    />
  )
  function buildRoll(): Roll | null {
    if (!name.trim()) {
      E('给这卷取一个便于辨认的名字，或先从资料库选一款胶片')
      return null
    }
    if (
      values.ei?.trim() &&
      (!/^\d+(\.\d+)?$/.test(values.ei.trim()) || !(Number(values.ei) > 0 && Number.isFinite(+values.ei)))
    ) {
      E('实拍 EI 请填正数。分段曝光请记在帧段里')
      return null
    }
    const clean = Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => v.trim())
        .map(([k, v]) => [k, v.trim()]),
    )
    return {
      name: name.trim(),
      format,
      fields: clean,
      photo,
      id: roll?.id ?? uid(),
      articleId: selectedFilm?.id ?? (process ? article?.id ?? '' : ''),
      version: (roll?.version ?? 0) + 1,
      updated: new Date().toISOString(),
    }
  }
  function submit(next: (r: Roll) => void) {
    const built = buildRoll()
    if (built) next(built)
  }
  return (
    <Page
      title={roll ? '修改这一卷' : '建立这一卷'}
      back={back}
      footer={
        <>
          {!!error && <Body css={{ color: C.accent }}>{error}</Body>}
          <Btn label="保存，准备冲洗" action={() => submit(save)} />
          {saveOnly && <Btn muted label="仅保存这一卷" action={() => submit(saveOnly)} />}
        </>
      }
    >
      {process && article && (
        <View style={s.row}>
          <Memo id={article.id} format={format} />
          <View style={{ flex: 1 }}>
            <Text style={s.head}>工艺目标</Text>
            <Body muted>{article.title}</Body>
          </View>
        </View>
      )}
      {!process && catalog && (
        <View
          testID="roll-catalog-section"
          style={{
            backgroundColor: '#f1f0e8',
            borderColor: '#d9d8ce',
            borderWidth: 1,
            borderRadius: 12,
            padding: 12,
            gap: 10,
          }}
        >
          <View style={s.spread}>
            <View style={[s.row, { gap: 6 }]}>
              <BookOpen size={15} color={C.green} />
              <Text style={[s.meta, { color: C.green, letterSpacing: 0.4 }]}>资料库胶片</Text>
            </View>
            <View style={[s.row, { gap: 10 }]}>
              {selectedFilm && (
                <Pressable
                  testID="roll-catalog-clear"
                  accessibilityRole="button"
                  onPress={clearSelectedFilm}
                  hitSlop={8}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: C.hint }}>取消关联</Text>
                </Pressable>
              )}
              <Pressable
                testID="roll-catalog-toggle"
                accessibilityRole="button"
                onPress={() => setPickerOpen((v) => !v)}
                hitSlop={8}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.accent }}>
                  {pickerOpen ? '收起选择' : selectedFilm ? '更换胶片' : '从资料库选择'}
                </Text>
              </Pressable>
            </View>
          </View>

          {selectedFilm && (
            <View testID={'roll-selected-' + selectedFilm.id} style={[s.row, { gap: 10 }]}>
              <RollThumb item={selectedFilm} format={format} height={58} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[s.head, { fontSize: 16 }]} numberOfLines={2}>
                  {shortFilmTitle(selectedFilm.title)}
                </Text>
                <Text style={s.muted} numberOfLines={1}>
                  {selectedFilm.subtitle}
                </Text>
                {selectedFilm.tags.length > 0 && (
                  <Text style={[s.meta, { letterSpacing: 0 }]} numberOfLines={1}>
                    {selectedFilm.tags.slice(0, 4).join(' · ')}
                  </Text>
                )}
              </View>
            </View>
          )}

          {pickerOpen && (
            <View testID="roll-catalog-picker" style={{ gap: 10 }}>
              <View
                style={[
                  s.row,
                  {
                    backgroundColor: '#ffffff',
                    borderColor: '#d4d4ca',
                    borderWidth: 1,
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    minHeight: 42,
                    gap: 6,
                  },
                ]}
              >
                <Search size={16} color={C.hint} />
                <TextInput
                  testID="roll-catalog-query"
                  accessibilityLabel="搜索资料库胶片"
                  style={{ flex: 1, fontSize: 15, color: C.ink, paddingVertical: 8 }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={filmQuery}
                  onChangeText={setFilmQuery}
                  placeholder="搜胶片名或型号，如 Portra、金200、HP5、Velvia"
                  placeholderTextColor="#7a7d76"
                  returnKeyType="search"
                />
                {!!filmQuery && (
                  <Pressable onPress={() => setFilmQuery('')} hitSlop={8} accessibilityLabel="清空">
                    <X size={16} color={C.hint} />
                  </Pressable>
                )}
              </View>

              {pickerResults.formal.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text style={[s.meta, { letterSpacing: 0 }]}>
                    {filmQuery.trim()
                      ? `胶片专题（${pickerResults.formal.length}）`
                      : '常用与收录胶片（点选即可填入）'}
                  </Text>
                  <ScrollView
                    nestedScrollEnabled
                    style={{ maxHeight: 240 }}
                    contentContainerStyle={{ gap: 6 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    {pickerResults.formal.map((item) => {
                      const active = selectedFilm?.id === item.id
                      return (
                        <Pressable
                          key={item.id}
                          testID={'roll-pick-' + item.id}
                          accessibilityRole="button"
                          onPress={() => pickCatalogFilm(item)}
                          style={({ pressed }) => [
                            s.row,
                            {
                              backgroundColor: active ? '#e6f1ea' : '#faf9f5',
                              borderColor: active ? C.green : '#dedcd3',
                              borderWidth: 1,
                              borderRadius: 9,
                              paddingHorizontal: 8,
                              paddingVertical: 7,
                              gap: 10,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <RollThumb item={item} format={format} height={46} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }} numberOfLines={1}>
                              {shortFilmTitle(item.title)}
                            </Text>
                            <Text style={{ fontSize: 12, color: C.hint }} numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: active ? C.green : C.accent }}>
                            {active ? '已选' : '选用'}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                </View>
              )}

              {pickerResults.raw.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text style={[s.meta, { letterSpacing: 0 }]}>
                    历史目录胶片（{pickerResults.raw.length}）
                  </Text>
                  <View style={{ gap: 5 }}>
                    {pickerResults.raw.slice(0, 6).map((item) => (
                      <Pressable
                        key={item.id}
                        testID={'roll-pick-' + item.id}
                        accessibilityRole="button"
                        onPress={() => pickCatalogFilm(item)}
                        style={({ pressed }) => [
                          s.spread,
                          {
                            backgroundColor: '#faf9f5',
                            borderColor: '#e1dfd7',
                            borderWidth: 1,
                            borderRadius: 8,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            gap: 8,
                            opacity: pressed ? 0.7 : 1,
                          },
                        ]}
                      >
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: C.ink }} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={{ fontSize: 12, color: C.hint }} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: C.accent }}>选用</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {!!filmQuery.trim() &&
                pickerResults.formal.length === 0 &&
                pickerResults.raw.length === 0 && (
                  <Body muted>资料库里暂未搜到「{filmQuery.trim()}」，可直接在下方自定义卷名。</Body>
                )}
            </View>
          )}
        </View>
      )}
      <Field label="卷名" value={name} change={N} hint="例如：京都秋日 · Portra 400" />
      <Body>幅面</Body>
      <Choice
        value={format || '未知'}
        options={['未知', '135', '120', '页片', '电影片', '其他']}
        change={(v) => F(v === '未知' ? '' : v)}
      />
      {field('ei', '实际拍摄 EI', '留空表示未知（不会按原厂 ISO 自动推断）')}
      <Body muted>关联资料库仅提供胶片线索；未确认的实拍 EI、有效期与保存史会保留未知。</Body>
      {groups.map(([label, items], i) => (
        <Fold title={label} key={label}>
          {i === 0 && (
            <Choice
              value={values.pack ?? '未知'}
              options={['未知', '原盒', '分装', '复用暗盒']}
              change={(pack) => V({ ...values, pack })}
            />
          )}
          {i === 1 && <Body muted>可记录具体日期、约数或区间，例如「约 2022 年」「2023-01 至 03」。</Body>}
          {Object.entries(items).map(([k, v]) => field(k, v))}
        </Fold>
      ))}
      {field('notes', '私人备注', '仅保存在本机')}
      <Photo uri={photo} change={P} label="选择包装照片" />
      {roll && remove && (
        <Fold title="删除这一卷">
          {canDelete ? (
            <>
              <Body muted>仅删除该卷草稿与未开始的准备配置，已归档的冲后历史不受影响。</Body>
              {confirmRemove ? (
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Btn label="确认删除这一卷" action={() => remove(roll.id)} />
                  </View>
                  <Btn muted label="取消" action={() => setConfirmRemove(false)} />
                </View>
              ) : (
                <Btn muted label="删除这一卷记录" action={() => setConfirmRemove(true)} />
              )}
            </>
          ) : (
            <Body muted>该卷正在进行冲洗记录，请先完成或结束当前计时后再操作。</Body>
          )}
        </Fold>
      )}
    </Page>
  )
}
export function Rolls({
  journal,
  catalog,
  edit,
  pickFilm,
  prepare,
  resume,
  presets,
  settings,
  openArchive,
}: {
  journal: Journal
  catalog?: Catalog
  edit: (openPicker?: boolean) => void
  pickFilm?: (filmId: string) => void
  prepare: (r: Roll) => void
  resume: (r: RunSession) => void
  presets: () => void
  settings: () => void
  openArchive: (r: RunSession) => void
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'archived'>('all')
  const rolls = journal.all('roll')
  const runs = journal.all('run')
  const active = runs.find((x) => x.status === 'active')
  const quickFilms = useMemo(() => (catalog ? popularRollFilms(catalog, 6) : []), [catalog])
  const rollArticleMap = useMemo(() => {
    const map = new Map<string, Summary | null>()
    if (!catalog) return map
    for (const r of rolls) {
      if (r.articleId && !map.has(r.articleId)) {
        map.set(r.articleId, catalog.get(r.articleId))
      }
    }
    return map
  }, [catalog, rolls])
  const runsByRoll = useMemo(() => {
    const map = new Map<string, RunSession[]>()
    for (const run of runs) {
      if (run.status === 'active' || run.plan.kind === 'drill') continue
      for (const roll of run.plan.rolls) {
        const list = map.get(roll.id) ?? []
        list.push(run)
        map.set(roll.id, list)
      }
    }
    return map
  }, [runs])
  const visible = rolls.filter((r) => {
    const archived = (runsByRoll.get(r.id)?.length ?? 0) > 0
    if (filter === 'pending') return !archived
    if (filter === 'archived') return archived
    return true
  })
  return (
    <Page
      title="这一卷"
      right={
        <View style={[s.row, { gap: 4 }]}>
          <IconBtn action={presets} label="配方与预设库">
            <SlidersHorizontal color={C.ink} size={21} />
          </IconBtn>
          <Btn label="＋ 记一卷" muted small action={() => edit(true)} />
          <IconBtn action={settings} label="设置">
            <Settings2 color={C.ink} size={22} />
          </IconBtn>
        </View>
      }
    >
      {active && <Btn label={'继续 · ' + active.plan.title} action={() => resume(active)} />}
      {rolls.length > 0 && (
        <View style={[s.row, { gap: 6 }]}>
          {(
            [
              ['all', '全部 ' + rolls.length],
              ['pending', '待冲洗'],
              ['archived', '已归档'],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === key }}
              onPress={() => setFilter(key)}
              style={{
                paddingHorizontal: 13,
                minHeight: 40,
                borderRadius: 10,
                justifyContent: 'center',
                backgroundColor: filter === key ? C.ink : C.muted,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: filter === key ? C.paper : C.ink }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {!rolls.length && (
        <View style={{ gap: 14, paddingTop: 12 }}>
          <View style={{ gap: 6 }}>
            <H>记下手边这一卷</H>
            <Body muted>可直接从资料库挑一款胶片建立本卷记录，也可以新建自定义空白卷。</Body>
          </View>
          <Btn label="从资料库选一卷开始" action={() => edit(true)} />
          {quickFilms.length > 0 && pickFilm && (
            <View testID="rolls-quick-picks" style={{ gap: 8 }}>
              <Text style={[s.meta, { letterSpacing: 0.4 }]}>常用胶片快选</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
              >
                {quickFilms.map((item) => (
                  <Pressable
                    key={item.id}
                    testID={'rolls-quick-' + item.id}
                    accessibilityRole="button"
                    onPress={() => pickFilm(item.id)}
                    style={({ pressed }) => ({
                      width: 126,
                      backgroundColor: '#f3f2eb',
                      borderColor: '#dcdbd1',
                      borderWidth: 1,
                      borderRadius: 10,
                      padding: 9,
                      gap: 6,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <Carton item={item} height={64} />
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 13, fontWeight: '700', color: C.ink }}
                    >
                      {shortFilmTitle(item.title)}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 11, color: C.hint }}>
                      {item.tags.slice(0, 2).join(' · ') || item.subtitle}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          <Btn muted label="自定义空白胶卷" action={() => edit(false)} />
          <Btn muted label="管理配方与常用预设" action={presets} />
        </View>
      )}
      {!!rolls.length && !visible.length && <Body muted>该分组下暂无胶卷。</Body>}
      {visible.map((r) => {
        const history = runsByRoll.get(r.id) ?? []
        const isRunning = active?.plan.rolls.some((x) => x.id === r.id)
        const linked = r.articleId ? rollArticleMap.get(r.articleId) : null
        const statusText = isRunning
          ? '冲洗中'
          : history.length
            ? '已归档 ' + history.length + ' 次'
            : '待冲洗'
        const statusColor = isRunning ? C.accent : history.length ? C.green : C.hint
        return (
          <View key={r.id} style={[s.divider, { paddingBottom: 14, gap: 8 }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => prepare(r)}
              style={[s.row, { gap: 13 }]}
            >
              <RollThumb item={linked} format={r.format} height={58} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={[s.row, { justifyContent: 'space-between' }]}>
                  <Text style={[s.head, { flex: 1 }]} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={[s.meta, { color: statusColor }]}>{statusText}</Text>
                </View>
                <Body muted>
                  {r.format || '幅面未知'}　·　EI {r.fields.ei || '未知'}
                </Body>
                <Text style={s.meta}>{r.updated.slice(0, 10)}</Text>
              </View>
              <ChevronRight size={18} color={C.hint} />
            </Pressable>
            {history.length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => openArchive(history[0])}
                style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: C.green }}>
                  查看最近冲后档案（{history[0].plan.title}）↗
                </Text>
              </Pressable>
            )}
          </View>
        )
      })}
    </Page>
  )
}
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <View style={s.stack}>
      {steps.map((step, i) => (
        <View style={[s.box, { gap: 6 }]} key={step.step_id}>
          <Text style={s.head}>
            {i + 1}　{step.name}
          </Text>
          <Body>
            {step.bath}　·　{step.duration_s === null ? '观察终止' : step.duration_s + ' 秒'}
            {step.temperature_c !== null
              ? '　·　' + step.temperature_c + ' °C / ' + step.temperature_point
              : ''}
          </Body>
          <Body muted>
            {step.start === 'fill_start' ? '开始注入' : '注入完成'}起计，到
            {step.end === 'drain_start' ? '开始排出' : '排出完成'}止{'\n'}终止条件　{step.completion}
            {'\n'}搅拌　{step.agitation}
            {'\n'}光照　{step.light}
            {'\n'}检查　{step.check}
          </Body>
          {step.cues.map((c) => (
            <Body key={c.at_s} muted>
              第 {c.at_s} 秒　{c.text}
            </Body>
          ))}
        </View>
      ))}
    </View>
  )
}
export function Archives({
  journal,
  open,
  settings,
}: {
  journal: Journal
  open: (r: RunSession) => void
  settings: () => void
}) {
  const [filter, setFilter] = useState<'all' | 'real' | 'drill'>('all')
  const logbook = edition.useAccess('archive')
  const runs = useMemo(() => journal.all('run').filter((x) => x.status !== 'active'), [journal])
  const results = useMemo(() => new Map(journal.all('outcome').map((x) => [x.id, x])), [journal])
  const realCount = runs.filter((x) => x.plan.kind !== 'drill').length
  const drillCount = runs.length - realCount
  const visible = runs.filter((x) => {
    if (filter === 'real' && x.plan.kind === 'drill') return false
    if (filter === 'drill' && x.plan.kind !== 'drill') return false
    return logbook.matches?.(x, results.get(x.id)) ?? true
  })
  return (
    <Page
      title="冲后档案"
      right={
        <IconBtn action={settings} label="设置">
          <Settings2 color={C.ink} size={22} />
        </IconBtn>
      }
    >
      {logbook.panel}
      {runs.length > 0 && (
        <View style={[s.row, { gap: 6 }]}>
          {(
            [
              ['all', '全部 ' + runs.length],
              ['real', '正式冲洗 ' + realCount],
              ['drill', '空罐演练 ' + drillCount],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              testID={'archives-filter-' + key}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === key }}
              onPress={() => setFilter(key)}
              style={{
                paddingHorizontal: 12,
                minHeight: 40,
                borderRadius: 10,
                justifyContent: 'center',
                backgroundColor: filter === key ? C.ink : C.muted,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: filter === key ? C.paper : C.ink }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {!runs.length && <Body muted>完成计时后，来这里查看每一卷的实际操作、时间偏差和样片。</Body>}
      {!!runs.length && !visible.length && <Body muted>当前分组暂无记录。</Body>}
      {visible.map((r) => {
        const out = results.get(r.id)
        const isDrill = r.plan.kind === 'drill'
        return (
          <Pressable
            key={r.id}
            onPress={() => open(r)}
            style={{
              backgroundColor: isDrill ? '#ebeae4' : '#e1e4dd',
              borderColor: '#d0d4cf',
              borderWidth: 1,
              borderRadius: 6,
              padding: 10,
              gap: 9,
            }}
          >
            <View style={s.spread}>
              <Text style={s.meta}>
                {r.plan.selected_at.slice(0, 10)}　/　
                {isDrill
                  ? '空罐演练'
                  : r.status === 'aborted'
                    ? '中止'
                    : out
                      ? '已归档'
                      : logbook.editable
                        ? '待补结果'
                        : '操作记录'}
              </Text>
              <ChevronRight size={18} color={C.ink} />
            </View>
            <View
              style={[
                s.row,
                {
                  backgroundColor: '#f8f8f4',
                  padding: 13,
                  borderBottomWidth: 4,
                  borderBottomColor: '#c6cbc3',
                },
              ]}
            >
              {out?.scans[0]?.photo ? (
                <Image source={{ uri: out.scans[0].photo }} style={{ width: 75, height: 73 }} />
              ) : (
                <Memo id={r.plan.rolls[0].articleId} format={r.plan.rolls[0].format} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={s.head}>{r.plan.rolls.map((x) => x.name).join(' / ')}</Text>
                <Body muted>{r.plan.title}</Body>
              </View>
            </View>
          </Pressable>
        )
      })}
    </Page>
  )
}
export function Record({
  journal,
  catalog,
  r,
  back,
  done,
}: {
  journal: Journal
  catalog?: Catalog
  r: RunSession
  back: () => void
  done: () => void
}) {
  const logbook = edition.useAccess(r.plan.kind === 'drill' ? 'drill' : 'entry')
  const editable = logbook.editable || r.plan.kind === 'drill'
  const [out, O] = useState<Outcome>(
    () => journal.read('outcome', r.id) ?? { id: r.id, notes: '', rating: '', observation: '', scans: [] },
  )
  const manuscript = useMemo(
    () => (r.plan.rolls[0] ? journal.read('manuscript', r.plan.rolls[0].id) : undefined),
    [journal, r.plan.rolls],
  )
  const [error, E] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const save = () => {
    if (!editable) return
    try {
      journal.put('outcome', out, r.id)
      done()
    } catch {
      E('写入失败，尚未保存')
    }
  }
  const removeDrill = () => {
    try {
      journal.atomic(() => {
        journal.remove('outcome', r.id)
        journal.remove('run', r.id)
      })
      done()
    } catch {
      E('演练记录移除失败')
    }
  }
  return (
    <Page
      title={edition.channel === 'play' ? '冲洗日志' : '摄影师暗房手记'}
      back={back}
      footer={
        <>
          {!!error && <Body css={{ color: C.accent }}>{error}</Body>}
          {editable ? (
            <Btn label="保存暗房手记与档案" action={save} />
          ) : (
            <Btn label="返回冲后档案" action={done} />
          )}
        </>
      }
    >
      <DarkroomNoteSheet
        session={r}
        outcome={out}
        manuscript={manuscript}
        catalog={catalog}
        readOnly={!editable}
      />
      {r.plan.kind !== 'drill' && logbook.panel}
      {editable && <H>补充手记与观片记录</H>}
      <Fold title="本卷完整信息与原始时间轴">
        <Text style={s.head}>{r.plan.title}</Text>
        <Body muted>
          {r.status === 'aborted'
            ? '中止记录'
            : r.plan.kind === 'drill'
              ? '不含胶片与药液 · 空罐演练'
              : '暗房冲洗记录'}
          　·　{new Date(r.plan.selected_at).toLocaleString()}
        </Body>
        {r.plan.rolls.map((x) => (
          <RollInfo key={x.id} r={x} />
        ))}
        {summarize(r).map((t, i) => (
          <Body key={i}>{t}</Body>
        ))}
      </Fold>
      <Fold title="选定的步骤与版本">
        <Body muted>{r.plan.hash}</Body>
        {r.plan.review && (
          <Body>
            草稿修订 {r.plan.review.revision} ·{' '}
            {r.plan.input.recipes.find((x) => x.id === r.plan.review?.proposal.recipe_version_id)?.author}
          </Body>
        )}
        {!!r.plan.input.equipment && (
          <Body>
            {r.plan.input.equipment.name}　{r.plan.input.equipment.method}　{r.plan.input.equipment.control}
          </Body>
        )}
        {r.plan.input.chemicals
          .filter((c) => r.plan.review?.proposal.chemical_batch_ids.includes(c.id))
          .map((c) => (
            <Body key={c.id}>
              {c.name} · {c.lot} · {c.volume_ml} ml · {c.dilution} · {c.history || '使用史未知'}
            </Body>
          ))}
        <Steps steps={r.plan.resolved_steps} />
      </Fold>
      <Fold title={'事件与更正 · ' + r.events.length}>
        {r.events.map((e) => (
          <View key={e.id}>
            <Body>{e.text || e.kind}</Body>
            <Body muted>
              发生 {new Date(e.occurred_at.utc).toLocaleTimeString()}　收到{' '}
              {new Date(e.received_at.utc).toLocaleTimeString()}　{e.uncertainty || ''}
              {e.correction_reason || ''}
            </Body>
          </View>
        ))}
      </Fold>
      {editable ? (
        <>
          <Field
            label="实际偏差与备注"
            hint="记录温差、漏搅或其他现场情况"
            value={out.notes}
            change={(notes) => O({ ...out, notes })}
            multi
          />
          <Field
            label="底片观察"
            hint="记录反差、颗粒、密度、片基或划痕"
            value={out.observation}
            change={(observation) => O({ ...out, observation })}
          />
          <Field
            label="个人评价"
            hint="记录主观观感与下次调整想法"
            value={out.rating}
            change={(rating) => O({ ...out, rating })}
          />
          {out.scans.map((scan, i) => {
            const change = (data: Partial<typeof scan>) =>
              O({ ...out, scans: out.scans.map((x, j) => (i === j ? { ...x, ...data } : x)) })
            return (
              <View style={s.box} key={i}>
                <View style={s.spread}>
                  <H>样片版本 {i + 1}</H>
                  <Btn
                    muted
                    small
                    label="移除此版本"
                    action={() => O({ ...out, scans: out.scans.filter((_, j) => j !== i) })}
                  />
                </View>
                <Photo uri={scan.photo} label="选择样片" change={(photo) => change({ photo })} />
                <Field
                  label="扫描或翻拍条件"
                  hint="扫描仪 / 翻拍光源与镜头"
                  value={scan.settings}
                  change={(settings) => change({ settings })}
                />
                <Field
                  label="反相及后期设置"
                  hint="软件版本与去色罩设置"
                  value={scan.inversion}
                  change={(inversion) => change({ inversion })}
                />
              </View>
            )
          })}
          <Btn
            muted
            label="＋ 添加样片版本"
            action={() => O({ ...out, scans: [...out.scans, { photo: '', settings: '', inversion: '' }] })}
          />
        </>
      ) : (
        out.scans.map((scan, index) => (
          <View key={index} style={s.box}>
            <H>样片版本 {index + 1}</H>
            {!!scan.photo && (
              <Image source={{ uri: scan.photo }} resizeMode="contain" style={{ height: 180 }} />
            )}
            {!!scan.settings && <Body>{scan.settings}</Body>}
            {!!scan.inversion && <Body>{scan.inversion}</Body>}
          </View>
        ))
      )}
      {r.plan.kind === 'drill' && (
        <Fold title="清理空罐演练记录">
          <Body muted>演练不含胶片与药液，可随时从冲后档案移除，不影响正式冲洗记录。</Body>
          {confirmDelete ? (
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Btn label="确认删除演练记录" action={removeDrill} />
              </View>
              <Btn muted label="取消" action={() => setConfirmDelete(false)} />
            </View>
          ) : (
            <Btn muted label="删除本次演练记录" action={() => setConfirmDelete(true)} />
          )}
        </Fold>
      )}
    </Page>
  )
}
