import React, { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import {
  AlertTriangle,
  BookOpen,
  Check,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Thermometer,
  Volume2,
} from 'lucide-react-native'
import type { Catalog, Summary } from '../catalog'
import type { Roll } from '../domain'
import {
  AGITATION_PATTERNS,
  BW_DEVELOPERS,
  classifyFilm,
  compatibilityOf,
  effectivePushEi,
  formatDurationCompact,
  PROCESS_TEMPLATES,
  rankProcessesForFilm,
  resolveBaseDevInfo,
  resolveManuscriptSteps,
  warningsForSelection,
  type CompatibilityLevel,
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
  HandNoteText,
  HandNumText,
  HandUnderline,
  ManuscriptCard,
  PAPER,
  RubberStamp,
} from './handwriting'
import { C, style as s } from './kit'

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
}

const PUSH_OPTIONS = [-2, -1, 0, 1, 2, 3] as const

function FilmBadge({ item, format }: { item?: Summary | null; format: string }) {
  if (item && item.kind === 'film') {
    const art = objectOf(item.id)
    return (
      <View style={{ width: 80 }}>
        {art === 'box' ? (
          <Carton item={item} height={58} />
        ) : (
          <ObjectArt id={item.id} variant={art} width="100%" height={58} />
        )}
      </View>
    )
  }
  return <Memo id={item?.id ?? ''} format={format} />
}

const levelBadge: Record<CompatibilityLevel, { text: string; bg: string; fg: string }> = {
  recommended: { text: '推荐匹配', bg: PAPER.stampGreenBg, fg: PAPER.stampGreen },
  compatible: { text: '可用', bg: '#ece8dc', fg: PAPER.ink },
  experimental: { text: '个性实验', bg: PAPER.stampAmberBg, fg: PAPER.stampAmber },
  incompatible: { text: '注意禁忌', bg: PAPER.stampRedBg, fg: PAPER.stampRed },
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
}: Props) {
  const article = useMemo(
    () => (roll.articleId ? catalog.get(roll.articleId) : null),
    [catalog, roll.articleId],
  )
  const profile = useMemo(() => classifyFilm(roll, article), [roll, article])
  const ranked = useMemo(() => rankProcessesForFilm(profile), [profile])
  const resolved = useMemo(
    () => resolveManuscriptSteps(manuscript, profile),
    [manuscript, profile],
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
  const listForTab = categoryTab === 'official' ? ranked.official : ranked.community
  const totalCues = resolved.steps.reduce((acc, st) => acc + st.cues.length, 0)
  const hasAnyOverride = Object.keys(manuscript.stepOverrides).length > 0

  return (
    <View testID="manuscript-workbench" style={{ gap: 14 }}>
      {/* 1. Manuscript Header Sheet */}
      <ManuscriptCard testID="manuscript-header" holes={8}>
        <View style={[s.spread, { borderBottomWidth: 1, borderBottomColor: PAPER.rule, paddingBottom: 8 }]}>
          <View style={{ gap: 2 }}>
            <Text
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                fontWeight: '700',
                letterSpacing: 1.1,
                color: PAPER.hint,
              }}
            >
              DARKROOM MANUSCRIPT · 工艺手稿
            </Text>
            <Text style={{ fontSize: 12, color: PAPER.hint }}>{profile.label}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {manuscript.pushStops !== 0 ? (
              <RubberStamp
                label={
                  manuscript.pushStops > 0
                    ? `PUSH +${manuscript.pushStops}`
                    : `PULL ${manuscript.pushStops}`
                }
                tone="red"
                rotate={-4}
              />
            ) : (
              <RubberStamp
                label={resolved.template.category === 'official' ? '原厂参考' : '社区实验'}
                tone={resolved.template.category === 'official' ? 'green' : 'amber'}
                rotate={-2}
              />
            )}
          </View>
        </View>

        <View style={[s.row, { gap: 12, alignItems: 'center' }]}>
          <FilmBadge item={article} format={roll.format} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              style={{
                fontFamily: FONT.serif,
                fontSize: 20,
                fontWeight: '700',
                color: PAPER.ink,
              }}
              numberOfLines={2}
            >
              {shortFilmTitle(roll.name)}
            </Text>
            <HandUnderline width={96} color={PAPER.stampRed} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
              <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PAPER.hint }}>
                画幅 {roll.format || '未记'}
              </Text>
              <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PAPER.hint }}>
                标称 {profile.nominalIso ? `ISO ${profile.nominalIso}` : '未知'}
              </Text>
              <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PAPER.blueInk, fontWeight: '700' }}>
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
            paddingTop: 6,
            borderTopWidth: 1,
            borderTopColor: PAPER.rule,
          }}
        >
          <HandNoteText style={{ fontSize: 13, flex: 1 }}>
            {resolved.baseDevInfo.referenceNote}
          </HandNoteText>
          {!!roll.articleId && (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenArticle(roll.articleId)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderRadius: 7,
                backgroundColor: PAPER.well,
              }}
            >
              <BookOpen size={13} color={PAPER.stampRed} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: PAPER.stampRed }}>
                原厂资料 ↗
              </Text>
            </Pressable>
          )}
        </View>
      </ManuscriptCard>

      {/* 2. Process Selector: Official vs Community */}
      <View style={{ gap: 10 }}>
        <View style={s.spread}>
          <Text style={{ fontFamily: FONT.serif, fontSize: 17, fontWeight: '700', color: C.ink }}>
            一、选择冲洗工艺
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpenArticle(resolved.template.catalogProcessId)}
            hitSlop={6}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.accent }}>
              查资料库工艺说明 ↗
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: PAPER.well,
            padding: 4,
            borderRadius: 11,
            gap: 4,
          }}
        >
          {(
            [
              ['official', `官方标准工艺 (${ranked.official.length})`],
              ['community', `社区经验 / 个性玩法 (${ranked.community.length})`],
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
                  minHeight: 40,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? PAPER.card : 'transparent',
                  borderWidth: active ? 1 : 0,
                  borderColor: PAPER.rule,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: active ? '700' : '600',
                    color: active ? PAPER.ink : PAPER.hint,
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
            const cardBase = resolveBaseDevInfo(template, profile, manuscript.developerId)
            return (
              <Pressable
                key={template.id}
                testID={'process-card-' + template.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => selectTemplate(template.id)}
                style={({ pressed }) => ({
                  width: 222,
                  backgroundColor: selected ? PAPER.card : '#f8f5ec',
                  borderColor: selected ? PAPER.stampRed : PAPER.rule,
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
                  <HandNumText style={{ fontSize: 13, color: PAPER.hint }}>
                    {template.defaultTempC}°C · {formatDurationCompact(cardBase.baseSeconds)}
                  </HandNumText>
                </View>
                <Text
                  style={{
                    fontFamily: FONT.serif,
                    fontSize: 15,
                    fontWeight: '700',
                    color: PAPER.ink,
                  }}
                  numberOfLines={1}
                >
                  {template.title}
                </Text>
                <Text style={{ fontSize: 12, lineHeight: 17, color: PAPER.hint }} numberOfLines={2}>
                  {template.tagline}
                </Text>
                {selected && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    <Check size={13} color={PAPER.stampRed} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: PAPER.stampRed }}>
                      当前已写入手稿
                    </Text>
                  </View>
                )}
              </Pressable>
            )
          })}
        </ScrollView>

        {/* High-risk red-pen warnings */}
        {warnings.map((w) => (
          <View
            key={w.id}
            testID={'warning-' + w.id}
            style={{
              backgroundColor: w.severity === 'danger' ? PAPER.stampRedBg : PAPER.stampAmberBg,
              borderColor: w.severity === 'danger' ? '#d47c6a' : '#d2a86b',
              borderWidth: 1,
              borderLeftWidth: 4,
              borderLeftColor: w.severity === 'danger' ? PAPER.stampRed : PAPER.stampAmber,
              borderRadius: 9,
              padding: 11,
              gap: 6,
            }}
          >
            <View style={[s.row, { gap: 6 }]}>
              <AlertTriangle
                size={15}
                color={w.severity === 'danger' ? PAPER.stampRed : PAPER.stampAmber}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: w.severity === 'danger' ? PAPER.stampRed : PAPER.stampAmber,
                  flex: 1,
                }}
              >
                {w.title}
              </Text>
            </View>
            <Text style={{ fontSize: 12, lineHeight: 18, color: PAPER.ink }}>{w.detail}</Text>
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
                  backgroundColor: w.severity === 'danger' ? PAPER.stampRed : PAPER.stampAmber,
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

      {/* 3. Personalized Darkroom Controls */}
      <ManuscriptCard testID="manuscript-controls" holes={10}>
        <View style={s.spread}>
          <Text style={{ fontFamily: FONT.serif, fontSize: 16, fontWeight: '700', color: PAPER.ink }}>
            二、迫冲、药液与个性微调
          </Text>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PAPER.hint }}>
            仅联动主显影
          </Text>
        </View>

        {/* Push / Pull Dial */}
        {resolved.template.pushRule.kind !== 'none' && (
          <View style={{ gap: 6 }}>
            <View style={s.spread}>
              <View style={[s.row, { gap: 5 }]}>
                <Flame size={14} color={PAPER.stampRed} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: PAPER.ink }}>
                  迫冲 / 拉冲（EV）
                </Text>
              </View>
              <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PAPER.blueInk }}>
                {manuscript.pushStops === 0
                  ? '标准显影'
                  : `${manuscript.pushStops > 0 ? '迫冲 +' : '拉冲 '}${manuscript.pushStops} 档${
                      expectedEi ? ` · 参考 EI ${expectedEi}` : ''
                    }`}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {PUSH_OPTIONS.map((ev) => {
                const active = manuscript.pushStops === ev
                const label = ev === 0 ? '标准 0' : ev > 0 ? `+${ev}` : `${ev}`
                return (
                  <Pressable
                    key={ev}
                    testID={'push-ev-' + ev}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => patch({ pushStops: ev, stepOverrides: {} })}
                    style={{
                      flex: 1,
                      minHeight: 38,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active
                        ? ev === 0
                          ? PAPER.ink
                          : PAPER.stampRed
                        : PAPER.well,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: FONT.mono,
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#fff' : PAPER.ink,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        )}

        {/* B&W Developer & Dilution Picker */}
        {resolved.template.supportsDeveloperPicker && (
          <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: PAPER.rule }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: PAPER.ink }}>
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
                      backgroundColor: active ? PAPER.ink : PAPER.well,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? '#fff' : PAPER.ink,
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
        <View style={{ gap: 8, paddingTop: 4, borderTopWidth: 1, borderTopColor: PAPER.rule }}>
          <View style={s.spread}>
            <View style={[s.row, { gap: 5 }]}>
              <Thermometer size={14} color={PAPER.blueInk} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: PAPER.ink }}>实际药液温度</Text>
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
                  backgroundColor: PAPER.well,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Minus size={15} color={PAPER.ink} />
              </Pressable>
              <HandNumText style={{ fontSize: 18, minWidth: 62, textAlign: 'center' }}>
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
                  backgroundColor: PAPER.well,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Plus size={15} color={PAPER.ink} />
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
                  backgroundColor: manuscript.applyTempComp ? PAPER.stampGreenBg : PAPER.well,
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
                  color: manuscript.applyTempComp ? PAPER.stampGreen : PAPER.ink,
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
            <View style={s.spread}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: PAPER.ink }}>
                本套彩药已冲卷数
              </Text>
              <View style={[s.row, { gap: 8 }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => patch({ kitRollCount: Math.max(1, manuscript.kitRollCount - 1) })}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 7,
                    backgroundColor: PAPER.well,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Minus size={14} color={PAPER.ink} />
                </Pressable>
                <Text
                  style={{
                    fontFamily: FONT.mono,
                    fontSize: 13,
                    fontWeight: '700',
                    color: manuscript.kitRollCount >= 5 ? PAPER.stampAmber : PAPER.ink,
                    minWidth: 52,
                    textAlign: 'center',
                  }}
                >
                  第 {manuscript.kitRollCount} 卷
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => patch({ kitRollCount: Math.min(30, manuscript.kitRollCount + 1) })}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 7,
                    backgroundColor: PAPER.well,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Plus size={14} color={PAPER.ink} />
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* Stage 0 Pre-bath Toggles */}
        <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: PAPER.rule }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: PAPER.ink }}>第 0 浴前置工序</Text>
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
                backgroundColor: manuscript.preSoak ? PAPER.ink : PAPER.well,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: manuscript.preSoak ? '#fff' : PAPER.ink,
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
                backgroundColor: manuscript.remjetPrewash ? PAPER.stampRed : PAPER.well,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: manuscript.remjetPrewash ? '#fff' : PAPER.ink,
                }}
              >
                {manuscript.remjetPrewash ? '✓ ' : ''}Remjet 碳层脱碳预洗（3 min）
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Agitation Pattern */}
        <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: PAPER.rule }}>
          <View style={s.spread}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: PAPER.ink }}>搅拌节奏（驱动语音节拍）</Text>
            <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PAPER.blueInk }}>
              共 {totalCues} 个定时节点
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
                    backgroundColor: active ? PAPER.blueInk : PAPER.well,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: active ? '#fff' : PAPER.ink,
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
          <View>
            <Text style={{ fontFamily: FONT.serif, fontSize: 16, fontWeight: '700', color: PAPER.ink }}>
              三、逐浴手稿时间表
            </Text>
            <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PAPER.hint }}>
              共 {resolved.steps.length} 浴 · 预计全程 {formatDurationCompact(resolved.totalSeconds)}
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
                <RotateCcw size={12} color={PAPER.stampRed} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: PAPER.stampRed }}>重置时长</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAllStepsDetail((v) => !v)}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: PAPER.blueInk }}>
                {showAllStepsDetail ? '简洁视图' : '展开要点'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 0 }}>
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
                  borderColor: PAPER.rule,
                  gap: 6,
                }}
              >
                <View style={s.spread}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={[s.row, { gap: 6 }]}>
                      <Text
                        style={{
                          fontFamily: FONT.mono,
                          fontSize: 11,
                          fontWeight: '700',
                          color: st.isStageZero ? PAPER.stampRed : PAPER.hint,
                        }}
                      >
                        {st.isStageZero ? '00' : String(idx + (resolved.steps[0]?.isStageZero ? 0 : 1)).padStart(2, '0')}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONT.serif,
                          fontSize: 15,
                          fontWeight: '700',
                          color: st.isPrimaryDev ? PAPER.stampRed : PAPER.ink,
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
                            color: PAPER.stampRed,
                            backgroundColor: PAPER.stampRedBg,
                            paddingHorizontal: 5,
                            paddingVertical: 1,
                            borderRadius: 4,
                          }}
                        >
                          主显影
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 12, color: PAPER.hint }}>
                      {st.bath} · {st.temperature_c !== null ? `${st.temperature_c}°C` : '室温'}
                      {st.cues.length > 0 ? ` · ${st.cues.length} 次搅拌提示` : ''}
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
                        backgroundColor: PAPER.well,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Minus size={13} color={PAPER.ink} />
                    </Pressable>
                    <View style={{ minWidth: 54, alignItems: 'center' }}>
                      <HandNumText
                        style={{
                          fontSize: 17,
                          color: overridden ? PAPER.stampRed : PAPER.ink,
                        }}
                      >
                        {formatDurationCompact(st.duration_s)}
                      </HandNumText>
                      {overridden && (
                        <Pressable onPress={() => resetStepOverride(st.key)}>
                          <Text style={{ fontSize: 10, color: PAPER.blueInk }}>恢复</Text>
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
                        backgroundColor: PAPER.well,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={13} color={PAPER.ink} />
                    </Pressable>
                  </View>
                </View>

                {showAllStepsDetail && (
                  <View style={{ paddingLeft: 22, gap: 2 }}>
                    <Text style={{ fontSize: 12, color: PAPER.blueInk }}>搅拌：{st.agitation}</Text>
                    <Text style={{ fontSize: 12, color: PAPER.hint }}>核对：{st.check}</Text>
                  </View>
                )}
              </View>
            )
          })}
        </View>

        <View style={{ gap: 5 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: PAPER.hint }}>
            冲前手写批注（将自动印在冲后摄影师手记上）
          </Text>
          <TextInput
            testID="manuscript-note-input"
            value={manuscript.photographerNote}
            onChangeText={(photographerNote) => patch({ photographerNote })}
            placeholder="例如：阴雨天高感手持，试迫冲 +2 档保留街灯质感"
            placeholderTextColor="#948c7a"
            multiline
            style={{
              fontFamily: FONT.serif,
              fontSize: 14,
              color: PAPER.blueInk,
              backgroundColor: PAPER.bg,
              borderWidth: 1,
              borderColor: PAPER.rule,
              borderRadius: 8,
              paddingHorizontal: 10,
              paddingVertical: 8,
              minHeight: 54,
              textAlignVertical: 'top',
            }}
          />
        </View>
      </ManuscriptCard>

      {/* 5. Pre-Darkroom Voice Narration Panel */}
      <View
        testID="manuscript-narration"
        style={{
          backgroundColor: '#1d2426',
          borderRadius: 12,
          padding: 14,
          gap: 10,
          borderWidth: 1,
          borderColor: '#323d40',
        }}
      >
        <View style={s.spread}>
          <View style={[s.row, { gap: 7 }]}>
            <Volume2 size={16} color="#FFDB44" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#F3F6F3' }}>
              四、暗房陪冲语音旁白
            </Text>
          </View>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: '#9eb1b4' }}>
            {narration.source === 'ai' ? 'AI 已预生成 · 可离线' : '离线模板已就绪'}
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
                  minHeight: 38,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? '#FFDB44' : '#2a3437',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#151b1c' : '#d5e0e2',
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
            backgroundColor: '#14191b',
            borderRadius: 9,
            padding: 11,
            gap: 5,
            borderWidth: 1,
            borderColor: '#2a3437',
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFDB44', letterSpacing: 0.5 }}>
            开场旁白预览（进入暗房后全程离线播报）
          </Text>
          <Text style={{ fontSize: 13, lineHeight: 20, color: '#e4ecee' }}>
            「{narration.opening}」
          </Text>
        </View>

        {!!aiError && (
          <Text style={{ fontSize: 12, color: '#ff9b85' }}>{aiError}</Text>
        )}

        <View style={[s.row, { gap: 8 }]}>
          {aiAvailable ? (
            <Pressable
              testID="generate-ai-narration"
              accessibilityRole="button"
              onPress={aiBusy ? onCancelAiNarration : onGenerateAiNarration}
              style={{
                flex: 1,
                minHeight: 42,
                borderRadius: 9,
                backgroundColor: aiBusy ? '#4a3531' : '#2e3c40',
                borderWidth: 1,
                borderColor: '#4c6066',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingHorizontal: 12,
              }}
            >
              <Sparkles size={14} color="#FFDB44" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#F3F6F3' }}>
                {aiBusy ? '取消生成…' : '用 AI 生成本卷专属陪冲旁白'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onOpenSettings}
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: 9,
                backgroundColor: '#252e30',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 12,
              }}
            >
              <Text style={{ fontSize: 12, color: '#b8c8ca' }}>
                已就绪离线旁白 · 配置个人模型后可 AI 定制台词 ↗
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  )
}
