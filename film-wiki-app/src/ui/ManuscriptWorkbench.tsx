import React, { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Flame,
  Info,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Thermometer,
  Volume2,
} from 'lucide-react-native'
import type { Catalog, Summary } from '../catalog'
import type { Roll } from '../domain'
import { kitStatusSummary, type KitLedgerEntry } from '../kitLedger'
import {
  AGITATION_PATTERNS,
  BW_DEVELOPERS,
  classifyFilm,
  describePushPullGuidance,
  effectivePushEi,
  formatDurationCompact,
  overexposedEi,
  PROCESS_TEMPLATES,
  rankProcessesForFilm,
  resolveBaseDevInfo,
  resolveManuscriptSteps,
  warningsForSelection,
  type CompatibilityLevel,
  type ExpiredStrategy,
  type ManuscriptState,
} from '../processLibrary'
import {
  NARRATION_TONES,
  type NarrationScript,
  type NarrationTone,
} from '../planner/narration'
import { Carton } from './Carton'
import { objectOf } from './LibraryEntries'
import { Memo, ObjectArt } from './Objects'
import { shortFilmTitle } from './rollCatalog'
import {
  FONT,
  HandNumText,
  HandUnderline,
  ManuscriptCard,
  PALETTE,
  RubberStamp,
  TYPE,
} from './handwriting'
import { style as s } from './kit'

type Props = {
  roll: Roll
  catalog: Catalog
  manuscript: ManuscriptState
  onChange: (next: ManuscriptState) => void
  onOpenArticle: (id: string) => void
  narrationTone: NarrationTone
  onChangeTone: (tone: NarrationTone) => void
  narration: NarrationScript
  aiAvailable: boolean
  aiBusy: boolean
  aiError: string
  onGenerateAiNarration: () => void
  onCancelAiNarration: () => void
  onOpenSettings: () => void
  kits?: KitLedgerEntry[]
  onOpenPresets?: () => void
}

const PUSH_OPTIONS = [-2, -1, 0, 1, 2, 3] as const
const OVEREXPOSE_OPTIONS = [1, 2, 3] as const

function FilmBadge({ item, format }: { item?: Summary | null; format: string }) {
  if (item && item.kind === 'film') {
    const art = objectOf(item.id)
    return (
      <View style={{ width: 78 }}>
        {art === 'box' ? (
          <Carton item={item} height={56} />
        ) : (
          <ObjectArt id={item.id} variant={art} width="100%" height={56} />
        )}
      </View>
    )
  }
  return <Memo id={item?.id ?? ''} format={format} />
}

const levelBadge: Record<CompatibilityLevel, { text: string; bg: string; fg: string }> = {
  recommended: { text: '推荐匹配', bg: PALETTE.greenBg, fg: PALETTE.green },
  compatible: { text: '可用', bg: PALETTE.well, fg: PALETTE.inkSoft },
  experimental: { text: '个性实验', bg: PALETTE.amberBg, fg: PALETTE.amber },
  incompatible: { text: '注意禁忌', bg: PALETTE.accentBg, fg: PALETTE.accent },
}

export function ManuscriptWorkbench({
  roll,
  catalog,
  manuscript,
  onChange,
  onOpenArticle,
  narrationTone,
  onChangeTone,
  narration,
  aiAvailable,
  aiBusy,
  aiError,
  onGenerateAiNarration,
  onCancelAiNarration,
  onOpenSettings,
  kits = [],
  onOpenPresets,
}: Props) {
  const article = useMemo(
    () => (roll.articleId ? catalog.get(roll.articleId) : null),
    [catalog, roll.articleId],
  )
  const profile = useMemo(() => classifyFilm(roll, article), [roll, article])
  const ranked = useMemo(() => rankProcessesForFilm(profile), [profile])
  const resolved = useMemo(
    () => resolveManuscriptSteps(manuscript, profile, article?.devTimes),
    [article?.devTimes, manuscript, profile],
  )
  const warnings = useMemo(
    () => warningsForSelection(profile, resolved.template, manuscript),
    [profile, resolved.template, manuscript],
  )

  const [categoryTab, setCategoryTab] = useState<'official' | 'community'>(
    () => resolved.template.category,
  )
  const [showAllStepsDetail, setShowAllStepsDetail] = useState(false)

  const patch = (partial: Partial<ManuscriptState>) => onChange({ ...manuscript, ...partial })

  const selectTemplate = (templateId: string) => {
    const tpl = PROCESS_TEMPLATES.find((t) => t.id === templateId)
    if (!tpl) return
    setCategoryTab(tpl.category)
    onChange({
      ...manuscript,
      templateId: tpl.id,
      waterTempC: tpl.defaultTempC,
      applyTempComp: false,
      remjetPrewash: tpl.defaultRemjetPrewash || (profile.hasRemjet && tpl.color === '彩色'),
      agitation: tpl.defaultAgitation,
      pushStops: tpl.pushRule.kind === 'none' ? 0 : manuscript.pushStops,
      stepOverrides: {},
    })
  }

  const toggleExpiredMode = (enable: boolean) => {
    if (!enable) {
      patch({ expiredMode: false, pushStops: 0, stepOverrides: {} })
      return
    }
    const defaultOver = manuscript.expiredOverexposeStops ?? 2
    const strategy: ExpiredStrategy =
      manuscript.expiredStrategy ??
      (profile.filmClass === 'e6' || resolved.template.id === 'std-e6'
        ? 'overexpose-and-pull'
        : 'overexpose-only')
    patch({
      expiredMode: true,
      expiredOverexposeStops: defaultOver,
      expiredStrategy: strategy,
      pushStops: strategy === 'overexpose-and-pull' ? -Math.min(2, defaultOver) : 0,
      stepOverrides: {},
    })
  }

  const selectExpiredOverexpose = (stops: number) => {
    const strategy = manuscript.expiredStrategy ?? 'overexpose-only'
    patch({
      expiredMode: true,
      expiredOverexposeStops: stops,
      pushStops: strategy === 'overexpose-and-pull' ? -Math.min(2, stops) : 0,
      stepOverrides: {},
    })
  }

  const selectExpiredStrategy = (strategy: ExpiredStrategy) => {
    const over = manuscript.expiredOverexposeStops ?? 2
    patch({
      expiredMode: true,
      expiredStrategy: strategy,
      pushStops: strategy === 'overexpose-and-pull' ? -Math.min(2, over) : 0,
      stepOverrides: {},
    })
  }

  const tweakStepDuration = (key: string, currentSec: number | null, deltaSec: number) => {
    if (currentSec === null) return
    const nextSec = Math.max(15, Math.min(7200, currentSec + deltaSec))
    patch({
      stepOverrides: {
        ...manuscript.stepOverrides,
        [key]: { ...manuscript.stepOverrides[key], duration_s: nextSec },
      },
    })
  }

  const resetStepOverride = (key: string) => {
    const next = { ...manuscript.stepOverrides }
    delete next[key]
    patch({ stepOverrides: next })
  }

  const expectedEi = effectivePushEi(profile.nominalIso, manuscript.pushStops)
  const primaryStep = resolved.steps.find((st) => st.isPrimaryDev)
  const guidance = useMemo(
    () =>
      describePushPullGuidance(
        resolved.template,
        profile,
        manuscript,
        resolved.baseDevInfo.baseSeconds,
        primaryStep?.duration_s ?? resolved.baseDevInfo.baseSeconds,
      ),
    [manuscript, primaryStep?.duration_s, profile, resolved.baseDevInfo.baseSeconds, resolved.template],
  )
  const listForTab = categoryTab === 'official' ? ranked.official : ranked.community
  const totalCues = resolved.steps.reduce((acc, st) => acc + st.cues.length, 0)
  const hasAnyOverride = Object.keys(manuscript.stepOverrides).length > 0

  const headerStamp = manuscript.expiredMode
    ? manuscript.pushStops < 0
      ? `EXPIRED · PULL ${manuscript.pushStops}`
      : `EXPIRED +${manuscript.expiredOverexposeStops ?? 2}EV`
    : manuscript.pushStops !== 0
      ? manuscript.pushStops > 0
        ? `PUSH +${manuscript.pushStops}`
        : `PULL ${manuscript.pushStops}`
      : resolved.template.category === 'official'
        ? '原厂参考'
        : '社区实验'

  const headerStampTone =
    manuscript.expiredMode || manuscript.pushStops !== 0
      ? 'red'
      : resolved.template.category === 'official'
        ? 'green'
        : 'amber'

  return (
    <View testID="manuscript-workbench" style={{ gap: 16 }}>
      {/* 1. Archival Sheet Header */}
      <ManuscriptCard testID="manuscript-header" holes={8}>
        <View
          style={[
            s.spread,
            { borderBottomWidth: 1, borderBottomColor: PALETTE.border, paddingBottom: 9 },
          ]}
        >
          <View style={{ gap: 2 }}>
            <Text style={TYPE.kicker}>DARKROOM SHEET · 工艺手稿</Text>
            <Text style={TYPE.caption}>{profile.label}</Text>
          </View>
          <RubberStamp label={headerStamp} tone={headerStampTone} rotate={-2} />
        </View>

        <View style={[s.row, { gap: 12, alignItems: 'center' }]}>
          <FilmBadge item={article} format={roll.format} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={TYPE.cardTitle} numberOfLines={2}>
              {shortFilmTitle(roll.name)}
            </Text>
            <HandUnderline width={72} color={PALETTE.accent} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
              <Text style={{ fontFamily: FONT.mono, fontSize: 11.5, color: PALETTE.hint }}>
                {roll.format || '幅面未记'}
              </Text>
              <Text style={{ fontFamily: FONT.mono, fontSize: 11.5, color: PALETTE.hint }}>
                标称 {profile.nominalIso ? `ISO ${profile.nominalIso}` : '未知'}
              </Text>
              <Text
                style={{
                  fontFamily: FONT.mono,
                  fontSize: 11.5,
                  color: PALETTE.ink,
                  fontWeight: '700',
                }}
              >
                实拍 EI {roll.fields.ei || '未记'}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: PALETTE.border,
          }}
        >
          <Text style={[TYPE.caption, { color: PALETTE.inkSoft, flex: 1 }]}>
            {resolved.baseDevInfo.referenceNote}
          </Text>
          {!!roll.articleId && (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenArticle(roll.articleId)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 7,
                backgroundColor: PALETTE.well,
              }}
            >
              <BookOpen size={12} color={PALETTE.ink} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: PALETTE.ink }}>原厂资料 ↗</Text>
            </Pressable>
          )}
        </View>
      </ManuscriptCard>

      {/* 2. Process Selector: Official vs Community */}
      <View style={{ gap: 10 }}>
        <View style={s.spread}>
          <Text style={TYPE.sectionTitle}>一、选择冲洗工艺</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpenArticle(resolved.template.catalogProcessId)}
            hitSlop={6}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: PALETTE.accent }}>
              查资料库工艺说明 ↗
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: PALETTE.well,
            padding: 3,
            borderRadius: 10,
            gap: 3,
          }}
        >
          {(
            [
              ['official', `官方标准工艺 (${ranked.official.length})`],
              ['community', `社区经验 / 玩法 (${ranked.community.length})`],
            ] as const
          ).map(([key, label]) => {
            const active = categoryTab === key
            return (
              <Pressable
                key={key}
                testID={'process-tab-' + key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setCategoryTab(key)}
                style={{
                  flex: 1,
                  minHeight: 38,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? PALETTE.card : 'transparent',
                  borderWidth: active ? 1 : 0,
                  borderColor: PALETTE.border,
                }}
              >
                <Text
                  style={{
                    fontFamily: FONT.sans,
                    fontSize: 13,
                    fontWeight: active ? '700' : '600',
                    color: active ? PALETTE.ink : PALETTE.hint,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
        >
          {listForTab.map(({ template, level }) => {
            const selected = template.id === resolved.template.id
            const badge = levelBadge[level]
            const cardBase = resolveBaseDevInfo(template, profile, manuscript.developerId, article?.devTimes)
            return (
              <Pressable
                key={template.id}
                testID={'process-card-' + template.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => selectTemplate(template.id)}
                style={({ pressed }) => ({
                  width: 222,
                  backgroundColor: PALETTE.card,
                  borderColor: selected ? PALETTE.ink : PALETTE.border,
                  borderWidth: selected ? 1.8 : 1,
                  borderRadius: 11,
                  padding: 12,
                  gap: 6,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <View style={s.spread}>
                  <View
                    style={{
                      backgroundColor: badge.bg,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 5,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: badge.fg }}>
                      {badge.text}
                    </Text>
                  </View>
                  <HandNumText style={{ fontSize: 12, color: PALETTE.hint }}>
                    {template.defaultTempC}°C · {formatDurationCompact(cardBase.baseSeconds)}
                  </HandNumText>
                </View>
                <Text
                  style={{
                    fontFamily: FONT.sans,
                    fontSize: 15,
                    fontWeight: '700',
                    color: PALETTE.ink,
                  }}
                  numberOfLines={1}
                >
                  {template.title}
                </Text>
                <Text style={TYPE.caption} numberOfLines={2}>
                  {template.tagline}
                </Text>
                {selected && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    <Check size={13} color={PALETTE.accent} />
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: PALETTE.accent }}>
                      当前已写入手稿
                    </Text>
                  </View>
                )}
              </Pressable>
            )
          })}
        </ScrollView>

        {/* High-risk warnings */}
        {warnings.map((w) => (
          <View
            key={w.id}
            testID={'warning-' + w.id}
            style={{
              backgroundColor: w.severity === 'danger' ? PALETTE.accentBg : PALETTE.amberBg,
              borderColor: w.severity === 'danger' ? PALETTE.accentBorder : PALETTE.amberBorder,
              borderWidth: 1,
              borderLeftWidth: 3.5,
              borderLeftColor: w.severity === 'danger' ? PALETTE.accent : PALETTE.amber,
              borderRadius: 9,
              padding: 11,
              gap: 6,
            }}
          >
            <View style={[s.row, { gap: 6 }]}>
              <AlertTriangle
                size={15}
                color={w.severity === 'danger' ? PALETTE.accent : PALETTE.amber}
              />
              <Text
                style={{
                  fontFamily: FONT.sans,
                  fontSize: 13,
                  fontWeight: '700',
                  color: w.severity === 'danger' ? PALETTE.accent : PALETTE.amber,
                  flex: 1,
                }}
              >
                {w.title}
              </Text>
            </View>
            <Text style={[TYPE.caption, { color: PALETTE.inkSoft }]}>{w.detail}</Text>
            {w.fixLabel && w.fixPatch && (
              <Pressable
                testID={'warning-fix-' + w.id}
                accessibilityRole="button"
                onPress={() => {
                  const next = { ...manuscript, ...w.fixPatch }
                  if (w.fixPatch?.templateId) {
                    const tpl = PROCESS_TEMPLATES.find((t) => t.id === w.fixPatch?.templateId)
                    if (tpl) setCategoryTab(tpl.category)
                  }
                  onChange(next)
                }}
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: w.severity === 'danger' ? PALETTE.accent : PALETTE.amber,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 7,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>{w.fixLabel}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>

      {/* 3. Exposure, Push/Pull & Expired Film Correction */}
      <ManuscriptCard testID="manuscript-controls" holes={12}>
        <View style={s.spread}>
          <Text style={TYPE.sectionTitle}>二、迫拉冲与过期卷修正</Text>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
            仅联动主显影
          </Text>
        </View>

        {/* Mode toggle: Standard Push/Pull vs Expired Film Correction */}
        {resolved.template.pushRule.kind !== 'none' && (
          <View style={{ gap: 10 }}>
            {article?.productionStatus?.state === 'discontinued' && !manuscript.expiredMode && (
              <View
                testID="discontinued-expired-prompt"
                style={{
                  backgroundColor: PALETTE.amberBg,
                  borderColor: PALETTE.amberBorder,
                  borderWidth: 1,
                  borderRadius: 9,
                  padding: 10,
                  gap: 6,
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: PALETTE.amber }}>
                  该胶片已停产
                  {article.productionStatus.discontinued_year
                    ? `（${article.productionStatus.discontinued_year} 年）`
                    : ''}
                  {article.productionStatus.latest_known_expiry
                    ? ` · 常见最晚保质期 ${article.productionStatus.latest_known_expiry}`
                    : ''}
                </Text>
                <Text style={{ fontSize: 12, lineHeight: 17, color: PALETTE.inkSoft }}>
                  如果你手上拍的是过期卷，建议一键开启「过期卷修正」按降感过曝与拉冲策略调整显影时间。
                </Text>
                <Pressable
                  testID="discontinued-enable-expired"
                  accessibilityRole="button"
                  onPress={() => toggleExpiredMode(true)}
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: PALETTE.amber,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 7,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>
                    一键开启过期卷修正
                  </Text>
                </Pressable>
              </View>
            )}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: PALETTE.well,
                padding: 3,
                borderRadius: 9,
                gap: 3,
              }}
            >
              <Pressable
                testID="exposure-mode-normal"
                accessibilityRole="tab"
                accessibilityState={{ selected: !manuscript.expiredMode }}
                onPress={() => toggleExpiredMode(false)}
                style={{
                  flex: 1,
                  minHeight: 35,
                  borderRadius: 7,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: !manuscript.expiredMode ? PALETTE.card : 'transparent',
                  borderWidth: !manuscript.expiredMode ? 1 : 0,
                  borderColor: PALETTE.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: !manuscript.expiredMode ? '700' : '600',
                    color: !manuscript.expiredMode ? PALETTE.ink : PALETTE.hint,
                  }}
                >
                  常规 / 迫拉冲
                </Text>
              </Pressable>
              <Pressable
                testID="exposure-mode-expired"
                accessibilityRole="tab"
                accessibilityState={{ selected: Boolean(manuscript.expiredMode) }}
                onPress={() => toggleExpiredMode(true)}
                style={{
                  flex: 1,
                  minHeight: 35,
                  borderRadius: 7,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 5,
                  backgroundColor: manuscript.expiredMode ? PALETTE.card : 'transparent',
                  borderWidth: manuscript.expiredMode ? 1 : 0,
                  borderColor: PALETTE.border,
                }}
              >
                <Clock size={12.5} color={manuscript.expiredMode ? PALETTE.accent : PALETTE.hint} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: manuscript.expiredMode ? '700' : '600',
                    color: manuscript.expiredMode ? PALETTE.accent : PALETTE.hint,
                  }}
                >
                  过期卷修正
                </Text>
              </Pressable>
            </View>

            {/* Expired Film Guided Panel */}
            {manuscript.expiredMode && (
              <View
                testID="expired-correction-panel"
                style={{
                  backgroundColor: PALETTE.paperWarm,
                  borderWidth: 1,
                  borderColor: PALETTE.borderStrong,
                  borderRadius: 10,
                  padding: 11,
                  gap: 10,
                }}
              >
                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: PALETTE.ink }}>
                    ① 拍摄端：你相对标称过曝了几档？（降感拍摄）
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {OVEREXPOSE_OPTIONS.map((stops) => {
                      const active = (manuscript.expiredOverexposeStops ?? 2) === stops
                      const shotEi = overexposedEi(profile.nominalIso, stops)
                      return (
                        <Pressable
                          key={stops}
                          testID={'expired-over-' + stops}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: active }}
                          onPress={() => selectExpiredOverexpose(stops)}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            paddingHorizontal: 6,
                            borderRadius: 8,
                            alignItems: 'center',
                            backgroundColor: active ? PALETTE.ink : PALETTE.well,
                            gap: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: FONT.mono,
                              fontSize: 12,
                              fontWeight: '700',
                              color: active ? '#fff' : PALETTE.ink,
                            }}
                          >
                            +{stops} 档过曝
                          </Text>
                          <Text
                            style={{
                              fontFamily: FONT.mono,
                              fontSize: 10.5,
                              color: active ? '#d6d4ce' : PALETTE.hint,
                            }}
                          >
                            {shotEi ? `按 EI ${shotEi} 拍` : `进光 ×${Math.pow(2, stops)}`}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: PALETTE.ink }}>
                    ② 冲洗端：选择过期修正策略
                  </Text>
                  <View style={{ gap: 6 }}>
                    {(
                      [
                        {
                          key: 'overexpose-only' as const,
                          title: '仅降感过曝 · 冲洗保持标准 0 档',
                          tag: '彩负 / 黑白常用',
                          desc: '靠多进光盖过陈旧底灰，靠负片宽容度吃住过曝，不减显影时间。',
                        },
                        {
                          key: 'overexpose-and-pull' as const,
                          title: `降感过曝 + 冲洗拉冲 -${Math.min(2, manuscript.expiredOverexposeStops ?? 2)} 档`,
                          tag: '反转片如 E100VS / 卖家嘱咐减冲',
                          desc: '压回高光防止反转片过曝死白，同时缩短显影抑制灰雾与品红偏色。',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = manuscript.expiredStrategy === opt.key
                      return (
                        <Pressable
                          key={opt.key}
                          testID={'expired-strategy-' + opt.key}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: active }}
                          onPress={() => selectExpiredStrategy(opt.key)}
                          style={{
                            padding: 10,
                            borderRadius: 8,
                            backgroundColor: active ? PALETTE.card : PALETTE.well,
                            borderWidth: active ? 1.5 : 1,
                            borderColor: active ? PALETTE.accent : PALETTE.border,
                            gap: 3,
                          }}
                        >
                          <View style={s.spread}>
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: '700',
                                color: active ? PALETTE.accent : PALETTE.ink,
                                flex: 1,
                              }}
                            >
                              {active ? '● ' : '○ '}
                              {opt.title}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 11, fontWeight: '600', color: PALETTE.hint }}>
                            {opt.tag}
                          </Text>
                          <Text style={TYPE.caption}>{opt.desc}</Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              </View>
            )}

            {/* Push / Pull Dial */}
            <View style={{ gap: 6 }}>
              <View style={s.spread}>
                <View style={[s.row, { gap: 5 }]}>
                  <Flame size={14} color={PALETTE.accent} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>
                    {manuscript.expiredMode ? '冲洗端实际增减档位（可微调）' : '迫冲 / 拉冲档位（EV）'}
                  </Text>
                </View>
                <Text style={{ fontFamily: FONT.mono, fontSize: 11.5, color: PALETTE.hint }}>
                  {manuscript.pushStops === 0
                    ? '标准 0 档'
                    : `${manuscript.pushStops > 0 ? '迫冲 +' : '拉冲 '}${manuscript.pushStops} 档${
                        !manuscript.expiredMode && expectedEi ? ` · EI ${expectedEi}` : ''
                      }`}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {PUSH_OPTIONS.map((ev) => {
                  const active = manuscript.pushStops === ev
                  const label = ev === 0 ? '标准' : ev > 0 ? `+${ev}` : `${ev}`
                  const sub = ev < 0 ? '拉冲' : ev > 0 ? '迫冲' : '0 EV'
                  return (
                    <Pressable
                      key={ev}
                      testID={'push-ev-' + ev}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      onPress={() => patch({ pushStops: ev, stepOverrides: {} })}
                      style={{
                        flex: 1,
                        paddingVertical: 7,
                        borderRadius: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active
                          ? ev === 0
                            ? PALETTE.ink
                            : PALETTE.accent
                          : PALETTE.well,
                        gap: 1,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 12.5,
                          fontWeight: '700',
                          color: active ? '#fff' : PALETTE.ink,
                        }}
                      >
                        {label}
                      </Text>
                      <Text
                        style={{
                          fontSize: 9.5,
                          fontWeight: '600',
                          color: active ? 'rgba(255,255,255,0.82)' : PALETTE.muted,
                        }}
                      >
                        {sub}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {/* Live Action Effect & Explanation Card */}
            <View
              testID="push-pull-guidance-card"
              style={{
                backgroundColor: PALETTE.paperWarm,
                borderRadius: 9,
                borderWidth: 1,
                borderColor: PALETTE.border,
                borderLeftWidth: 3,
                borderLeftColor:
                  manuscript.expiredMode || manuscript.pushStops !== 0
                    ? PALETTE.accent
                    : PALETTE.green,
                padding: 11,
                gap: 6,
              }}
            >
              <View style={s.spread}>
                <View style={[s.row, { gap: 5, flex: 1 }]}>
                  <Info
                    size={13.5}
                    color={
                      manuscript.expiredMode || manuscript.pushStops !== 0
                        ? PALETTE.accent
                        : PALETTE.green
                    }
                  />
                  <Text
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      fontWeight: '700',
                      color:
                        manuscript.expiredMode || manuscript.pushStops !== 0
                          ? PALETTE.accent
                          : PALETTE.green,
                    }}
                  >
                    {guidance.badge}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: PALETTE.ink }}>
                {guidance.headline}
              </Text>
              <Text style={[TYPE.caption, { color: PALETTE.inkSoft }]}>
                <Text style={{ fontWeight: '700', color: PALETTE.ink }}>操作对应：</Text>
                {guidance.shootingRule}
              </Text>
              <Text style={[TYPE.caption, { color: PALETTE.inkSoft }]}>
                <Text style={{ fontWeight: '700', color: PALETTE.ink }}>时长变化：</Text>
                {guidance.devEffect}
              </Text>
              <View style={{ gap: 3, paddingTop: 2 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: PALETTE.ink }}>
                  这样操作会带来什么效果：
                </Text>
                {guidance.visualEffects.map((line, i) => (
                  <Text key={i} style={[TYPE.caption, { color: PALETTE.inkSoft }]}>
                    • {line}
                  </Text>
                ))}
              </View>
              <Text
                style={{
                  fontSize: 11.5,
                  lineHeight: 17,
                  color: PALETTE.hint,
                  paddingTop: 4,
                  borderTopWidth: 1,
                  borderTopColor: PALETTE.border,
                }}
              >
                提示：{guidance.caution}
              </Text>
            </View>
          </View>
        )}

        {/* B&W Developer & Dilution Picker */}
        {resolved.template.supportsDeveloperPicker && (
          <View style={{ gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: PALETTE.border }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>
              显影液与稀释比（20°C 参考）
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {BW_DEVELOPERS.map((dev) => {
                const active = manuscript.developerId === dev.id
                return (
                  <Pressable
                    key={dev.id}
                    testID={'dev-opt-' + dev.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => patch({ developerId: dev.id, stepOverrides: {} })}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 8,
                      backgroundColor: active ? PALETTE.ink : PALETTE.well,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: FONT.mono,
                        fontSize: 11.5,
                        fontWeight: '600',
                        color: active ? '#fff' : PALETTE.ink,
                      }}
                    >
                      {dev.name} {dev.dilution}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        )}

        {/* Water Temp & Compensation */}
        <View style={{ gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: PALETTE.border }}>
          <View style={s.spread}>
            <View style={[s.row, { gap: 5 }]}>
              <Thermometer size={14} color={PALETTE.ink} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>实际药液温度</Text>
            </View>
            <View style={[s.row, { gap: 8 }]}>
              <Pressable
                testID="temp-minus"
                accessibilityRole="button"
                accessibilityLabel="降低水温"
                onPress={() =>
                  patch({
                    waterTempC: Math.max(16, Math.round((manuscript.waterTempC - 0.5) * 10) / 10),
                  })
                }
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: PALETTE.well,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Minus size={15} color={PALETTE.ink} />
              </Pressable>
              <HandNumText style={{ fontSize: 16, minWidth: 64, textAlign: 'center' }}>
                {manuscript.waterTempC.toFixed(1)}°C
              </HandNumText>
              <Pressable
                testID="temp-plus"
                accessibilityRole="button"
                accessibilityLabel="升高水温"
                onPress={() =>
                  patch({
                    waterTempC: Math.min(43, Math.round((manuscript.waterTempC + 0.5) * 10) / 10),
                  })
                }
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: PALETTE.well,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Plus size={15} color={PALETTE.ink} />
              </Pressable>
            </View>
          </View>

          {resolved.template.supportsTempComp && Math.abs(manuscript.waterTempC - 20) >= 0.4 && (
            <Pressable
              testID="toggle-temp-comp"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: manuscript.applyTempComp }}
              onPress={() => patch({ applyTempComp: !manuscript.applyTempComp, stepOverrides: {} })}
              style={[
                s.spread,
                {
                  backgroundColor: manuscript.applyTempComp ? PALETTE.greenBg : PALETTE.well,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 8,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: manuscript.applyTempComp ? PALETTE.green : PALETTE.ink,
                  flex: 1,
                }}
              >
                {manuscript.applyTempComp
                  ? `✓ 已按 ${manuscript.waterTempC.toFixed(1)}°C 温度曲线自动换算主显影时长`
                  : `按 ${manuscript.waterTempC.toFixed(1)}°C 曲线自动补偿主显影时长（相对 20°C）`}
              </Text>
            </Pressable>
          )}

          {resolved.template.supportsRollExhaustion && (
            <View style={{ gap: 8 }}>
              <View style={s.spread}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: PALETTE.ink }}>
                  本套彩药已冲卷数
                </Text>
                <View style={[s.row, { gap: 8 }]}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      patch({
                        kitRollCount: Math.max(1, manuscript.kitRollCount - 1),
                        boundKitId: undefined,
                      })
                    }
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 7,
                      backgroundColor: PALETTE.well,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Minus size={14} color={PALETTE.ink} />
                  </Pressable>
                  <Text
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 12.5,
                      fontWeight: '700',
                      color: manuscript.kitRollCount >= 5 ? PALETTE.amber : PALETTE.ink,
                      minWidth: 54,
                      textAlign: 'center',
                    }}
                  >
                    第 {manuscript.kitRollCount} 卷
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      patch({
                        kitRollCount: Math.min(30, manuscript.kitRollCount + 1),
                        boundKitId: undefined,
                      })
                    }
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 7,
                      backgroundColor: PALETTE.well,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Plus size={14} color={PALETTE.ink} />
                  </Pressable>
                </View>
              </View>
              {kits.length > 0 ? (
                <View style={{ gap: 5 }}>
                  <Text style={TYPE.caption}>绑定本机套药瓶（冲完自动 +1 卷）：</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {kits.map((kit) => {
                      const active = manuscript.boundKitId === kit.id
                      const summary = kitStatusSummary(kit)
                      return (
                        <Pressable
                          key={kit.id}
                          testID={'bind-kit-' + kit.id}
                          accessibilityRole="button"
                          onPress={() =>
                            patch(
                              active
                                ? { boundKitId: undefined }
                                : { boundKitId: kit.id, kitRollCount: kit.rollsUsed + 1 },
                            )
                          }
                          style={{
                            paddingHorizontal: 9,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: active ? PALETTE.ink : PALETTE.well,
                            borderWidth: 1,
                            borderColor: active
                              ? PALETTE.ink
                              : summary.tone === 'danger'
                                ? PALETTE.accentBorder
                                : PALETTE.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11.5,
                              fontWeight: '700',
                              color: active ? '#fff' : PALETTE.ink,
                            }}
                          >
                            {active ? '✓ ' : ''}
                            {kit.name} ({kit.rollsUsed}/{kit.capacityRolls})
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              ) : onOpenPresets ? (
                <Pressable accessibilityRole="button" onPress={onOpenPresets}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: PALETTE.accent }}>
                    ＋ 去预设库建一个套药瓶，以后冲完自动记卷数 ↗
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>

        {/* Stage 0 Pre-bath Toggles */}
        <View style={{ gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: PALETTE.border }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>第 0 浴前置工序</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pressable
              testID="toggle-presoak"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: manuscript.preSoak }}
              onPress={() =>
                patch({
                  preSoak: !manuscript.preSoak,
                  ...(manuscript.remjetPrewash && !manuscript.preSoak ? { remjetPrewash: false } : {}),
                })
              }
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: manuscript.preSoak ? PALETTE.ink : PALETTE.well,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: manuscript.preSoak ? '#fff' : PALETTE.ink,
                }}
              >
                {manuscript.preSoak ? '✓ ' : ''}入罐温水预湿（1 min）
              </Text>
            </Pressable>
            <Pressable
              testID="toggle-remjet"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: manuscript.remjetPrewash }}
              onPress={() =>
                patch({
                  remjetPrewash: !manuscript.remjetPrewash,
                  ...(!manuscript.remjetPrewash ? { preSoak: false } : {}),
                })
              }
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: manuscript.remjetPrewash ? PALETTE.accent : PALETTE.well,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: manuscript.remjetPrewash ? '#fff' : PALETTE.ink,
                }}
              >
                {manuscript.remjetPrewash ? '✓ ' : ''}Remjet 碳层脱碳预洗（3 min）
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Agitation Pattern */}
        <View style={{ gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: PALETTE.border }}>
          <View style={s.spread}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>搅拌节奏（定时播报）</Text>
            <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
              共 {totalCues} 个节点
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {AGITATION_PATTERNS.map((pat) => {
              const active = manuscript.agitation === pat.id
              return (
                <Pressable
                  key={pat.id}
                  testID={'agitation-' + pat.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => patch({ agitation: pat.id })}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 8,
                    backgroundColor: active ? PALETTE.ink : PALETTE.well,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: active ? '#fff' : PALETTE.ink,
                    }}
                  >
                    {pat.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      </ManuscriptCard>

      {/* 4. Editable Bath Timeline */}
      <ManuscriptCard testID="manuscript-timeline" holes={10}>
        <View style={s.spread}>
          <View style={{ gap: 2 }}>
            <Text style={TYPE.sectionTitle}>三、逐浴手稿时间表</Text>
            <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
              {resolved.steps.length} 浴 · 全程 {formatDurationCompact(resolved.totalSeconds)}
              {primaryStep ? ` · 主显影 ${formatDurationCompact(primaryStep.duration_s)}` : ''}
            </Text>
          </View>
          <View style={[s.row, { gap: 8 }]}>
            {hasAnyOverride && (
              <Pressable
                accessibilityRole="button"
                onPress={() => patch({ stepOverrides: {} })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
              >
                <RotateCcw size={12} color={PALETTE.accent} />
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: PALETTE.accent }}>重置</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAllStepsDetail((v) => !v)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: PALETTE.inkSoft }}>
                {showAllStepsDetail ? '简洁视图' : '展开要点'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View>
          {resolved.steps.map((st, idx) => {
            const overridden = manuscript.stepOverrides[st.key]?.duration_s !== undefined
            const deltaStep = (st.duration_s ?? 0) >= 600 ? 30 : 15
            return (
              <View
                key={st.key}
                testID={'manuscript-step-' + st.key}
                style={{
                  paddingVertical: 10,
                  borderTopWidth: idx === 0 ? 1 : 0,
                  borderBottomWidth: 1,
                  borderColor: PALETTE.border,
                  gap: 6,
                }}
              >
                <View style={s.spread}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={[s.row, { gap: 7 }]}>
                      <Text
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 11,
                          fontWeight: '700',
                          color: st.isStageZero ? PALETTE.accent : PALETTE.muted,
                        }}
                      >
                        {st.isStageZero
                          ? '00'
                          : String(idx + (resolved.steps[0]?.isStageZero ? 0 : 1)).padStart(2, '0')}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONT.sans,
                          fontSize: 14.5,
                          fontWeight: '700',
                          color: st.isPrimaryDev ? PALETTE.accent : PALETTE.ink,
                        }}
                        numberOfLines={1}
                      >
                        {st.name}
                      </Text>
                      {st.isPrimaryDev && (
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '700',
                            color: PALETTE.accent,
                            backgroundColor: PALETTE.accentBg,
                            paddingHorizontal: 5,
                            paddingVertical: 1,
                            borderRadius: 4,
                          }}
                        >
                          主显影
                        </Text>
                      )}
                    </View>
                    <Text style={TYPE.caption}>
                      {st.bath} · {st.temperature_c !== null ? `${st.temperature_c}°C` : '室温'}
                      {st.cues.length > 0 ? ` · ${st.cues.length} 次提示` : ''}
                    </Text>
                  </View>

                  <View style={[s.row, { gap: 6 }]}>
                    <Pressable
                      testID={'step-minus-' + st.key}
                      accessibilityRole="button"
                      accessibilityLabel={`减少 ${st.name} 时长`}
                      onPress={() => tweakStepDuration(st.key, st.duration_s, -deltaStep)}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 7,
                        backgroundColor: PALETTE.well,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Minus size={13} color={PALETTE.ink} />
                    </Pressable>
                    <View style={{ minWidth: 54, alignItems: 'center' }}>
                      <HandNumText
                        style={{
                          fontSize: 15,
                          color: overridden ? PALETTE.accent : PALETTE.ink,
                        }}
                      >
                        {formatDurationCompact(st.duration_s)}
                      </HandNumText>
                      {overridden && (
                        <Pressable onPress={() => resetStepOverride(st.key)}>
                          <Text style={{ fontSize: 10, color: PALETTE.hint }}>恢复</Text>
                        </Pressable>
                      )}
                    </View>
                    <Pressable
                      testID={'step-plus-' + st.key}
                      accessibilityRole="button"
                      accessibilityLabel={`增加 ${st.name} 时长`}
                      onPress={() => tweakStepDuration(st.key, st.duration_s, deltaStep)}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 7,
                        backgroundColor: PALETTE.well,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={13} color={PALETTE.ink} />
                    </Pressable>
                  </View>
                </View>

                {showAllStepsDetail && (
                  <View style={{ paddingLeft: 22, gap: 2 }}>
                    <Text style={[TYPE.caption, { color: PALETTE.inkSoft }]}>搅拌：{st.agitation}</Text>
                    <Text style={TYPE.caption}>核对：{st.check}</Text>
                  </View>
                )}
              </View>
            )
          })}
        </View>

        <View style={{ gap: 5 }}>
          <Text style={TYPE.caption}>冲前备注（同步印在冲后摄影师手记上）</Text>
          <TextInput
            testID="manuscript-note-input"
            value={manuscript.photographerNote}
            onChangeText={(photographerNote) => patch({ photographerNote })}
            placeholder="例如：过期 E100VS，按卖家建议 EI 25 拍摄，冲洗拉冲 -2 档压底灰"
            placeholderTextColor={PALETTE.muted}
            multiline
            style={{
              ...TYPE.note,
              backgroundColor: PALETTE.paperWarm,
              borderWidth: 1,
              borderColor: PALETTE.border,
              borderRadius: 8,
              paddingHorizontal: 11,
              paddingVertical: 9,
              minHeight: 54,
              textAlignVertical: 'top',
            }}
          />
        </View>
      </ManuscriptCard>

      {/* 5. Harmonized Archival Voice Narration Card */}
      <View
        testID="manuscript-narration"
        style={{
          backgroundColor: PALETTE.well,
          borderRadius: 12,
          padding: 14,
          gap: 10,
          borderWidth: 1,
          borderColor: PALETTE.borderStrong,
        }}
      >
        <View style={s.spread}>
          <View style={[s.row, { gap: 7 }]}>
            <Volume2 size={16} color={PALETTE.accent} />
            <Text style={TYPE.sectionTitle}>四、暗房陪冲语音旁白</Text>
          </View>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
            {narration.source === 'ai' ? 'AI 已预生成' : '离线模板已就绪'}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(Object.keys(NARRATION_TONES) as NarrationTone[]).map((tone) => {
            const active = narrationTone === tone
            return (
              <Pressable
                key={tone}
                testID={'narration-tone-' + tone}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => onChangeTone(tone)}
                style={{
                  flex: 1,
                  minHeight: 36,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? PALETTE.ink : PALETTE.card,
                  borderWidth: 1,
                  borderColor: active ? PALETTE.ink : PALETTE.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: active ? '#fff' : PALETTE.inkSoft,
                  }}
                >
                  {NARRATION_TONES[tone].label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <View
          style={{
            backgroundColor: PALETTE.card,
            borderRadius: 9,
            padding: 11,
            gap: 5,
            borderWidth: 1,
            borderColor: PALETTE.border,
          }}
        >
          <Text style={TYPE.kicker}>开场旁白预览 · 进入暗房后全程离线播报</Text>
          <Text style={[TYPE.body, { color: PALETTE.ink }]}>「{narration.opening}」</Text>
        </View>

        {!!aiError && (
          <Text style={{ fontSize: 12, color: PALETTE.accent }}>{aiError}</Text>
        )}

        <View style={[s.row, { gap: 8 }]}>
          {aiAvailable ? (
            <Pressable
              testID="generate-ai-narration"
              accessibilityRole="button"
              onPress={aiBusy ? onCancelAiNarration : onGenerateAiNarration}
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: 9,
                backgroundColor: aiBusy ? PALETTE.accentBg : PALETTE.card,
                borderWidth: 1,
                borderColor: aiBusy ? PALETTE.accentBorder : PALETTE.borderStrong,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingHorizontal: 12,
              }}
            >
              <Sparkles size={14} color={PALETTE.accent} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }}>
                {aiBusy ? '取消生成…' : '用 AI 生成本卷专属陪冲旁白'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onOpenSettings}
              style={{
                flex: 1,
                minHeight: 38,
                borderRadius: 9,
                backgroundColor: PALETTE.card,
                borderWidth: 1,
                borderColor: PALETTE.border,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 12,
              }}
            >
              <Text style={{ fontSize: 12, color: PALETTE.hint }}>
                离线旁白已就绪 · 如需 AI 定制台词可在设置中配置模型 ↗
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  )
}
