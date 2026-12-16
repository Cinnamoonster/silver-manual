import React, { useId, useRef } from 'react'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { Pressable, Text, View } from 'react-native'
import { BookOpen, Building2, ChevronRight, FlaskConical, Film, Files, Package } from 'lucide-react-native'
import type { Article, Assertion, Kind, Section, Summary } from '../catalog'
import { C, style as s } from './kit'
import { Carton } from './Carton'
import { ObjectArt, papers } from './Objects'
import { measureNode, useSharedTransition } from './SharedTransition'

export const kinds: Record<Kind, string> = {
  film: '胶片专题',
  process: '工艺研究',
  work: '参考作品',
  raw: '目录线索',
  source: '出处',
}

export const sectionTitles: Record<Section, string> = {
  story: '故事',
  brand: '品牌',
  packaging: '包装档案',
}

export const short = (title: string) => title.split('：')[0].trim()

// Editorial summaries can include cataloguing notes. Both film surfaces lead
// with the same attributed fact, keeping its wording and qualifiers together.
export function filmIntro(a: Article) {
  const facts = a.facts.filter((f) => f.source_ids.length && f.value.trim())
  return (
    facts.find((f) => /^(设计用途|原用途|原定用途|用途|用途与特点)$/.test(f.label)) ??
    facts.find((f) => f.label === '版本依据') ??
    facts[0]
  )
}

export function filmReference(a: Article, f: Article['facts'][number], e?: Assertion) {
  const ids = [...new Set([...f.source_ids, ...(e?.source_ids ?? [])])]
  const source = ids.length === 1 ? a.sources.find((s) => s.id === ids[0]) : undefined
  // A card's bibliography does not establish a page in an external document.
  if (e?.locator.startsWith('wiki_payload.json') || e?.status.startsWith('资料卡摘要')) {
    return {
      label: ['资料卡 ' + a.id, ids.length ? '参考 ' + ids.join('、') : ''].filter(Boolean).join(' · '),
      target: a.id,
    }
  }
  const page = e?.locator.split(' · ').find((part) => /(?:^|\s)pp?\.\s*\d/i.test(part))
  return {
    label: [source?.title || ids.join('、'), page].filter(Boolean).join(' · '),
    target: source?.id ?? a.id,
  }
}

export function objectOf(id: string) {
  if (!papers[id]) return null
  if (id === 'F004' || id === 'F011') return 'slide'
  if (['F001', 'F009', 'F010'].includes(id)) return 'can'
  return 'box'
}

// The pocket holds an index slip, not a reconstruction of historical packaging.
export function IndexTab({
  item,
  large = false,
  designation,
}: {
  item: Summary
  large?: boolean
  designation?: string
}) {
  const uid = 'sleeve' + useId().replace(/[^a-z0-9]/gi, '')
  const pair = !!designation
  const width = pair ? 7 : large ? 12 : 5
  return (
    <View
      style={{
        backgroundColor: '#d7dfd5',
        borderRadius: 6,
        paddingHorizontal: width,
        paddingTop: large ? 15 : 8,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          backgroundColor: '#b1bfaf',
          position: 'absolute',
          left: '15%',
          top: large ? 10 : 4,
          right: '13%',
          height: 45,
          borderRadius: 4,
          transform: [{ rotate: '3deg' }],
        }}
      />
      <View
        style={{
          backgroundColor: '#fffef6',
          borderColor: '#adb7a6',
          borderWidth: 1,
          borderRadius: 3,
          paddingHorizontal: pair ? 6 : large ? 8 : 5,
          paddingTop: large ? 7 : 4,
          paddingBottom: large ? 21 : 11,
          gap: large ? 5 : 2,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 2 }}>
          <View style={{ flex: 1, backgroundColor: C.green, height: large ? 5 : 3 }} />
          <View style={{ width: '15%', backgroundColor: '#b54463' }} />
        </View>
        <Text
          style={{
            fontSize: pair ? 14 : large ? 21 : 9,
            fontWeight: '800',
            letterSpacing: -0.4,
            color: C.ink,
            lineHeight: pair ? 20 : large ? 26 : 12,
          }}
        >
          {pair ? item.title.replace(/^([A-Z]{4,}) /, '$1\n') : item.title}
        </Text>
        {pair ? (
          <Text style={{ fontWeight: '600', fontSize: 13, color: '#953750' }}>{designation}</Text>
        ) : (
          large && item.tags.length > 0 && <Text style={s.meta}>{item.tags.join('  ·  ')}</Text>
        )}
      </View>
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
        <Svg width="100%" height={large ? 26 : 14} viewBox="0 0 160 26" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={uid} x1="0%" y1="0%" x2="9%" y2="100%">
              <Stop offset="0" stopColor="#77847c" stopOpacity={0.4} />
              <Stop offset="0.15" stopColor="#f4fff8" stopOpacity={0.66} />
              <Stop offset="0.87" stopColor="#bac8c0" stopOpacity={0.72} />
              <Stop offset="1" stopColor="#7f9186" stopOpacity={0.62} />
            </LinearGradient>
          </Defs>
          <Path d="M0 4H65Q80 20 95 4H160V26H0Z" fill={'url(#' + uid + ')'} stroke="#edf3ee" />
          <Path d="M0 23H160" stroke="#a1aea4" strokeDasharray="2 2" opacity={0.85} />
        </Svg>
      </View>
    </View>
  )
}

export function Entry({
  item,
  open,
  indexed = false,
}: {
  item: Summary
  open: (id: string) => void
  indexed?: boolean
}) {
  const { kind, section, title, subtitle, id } = item
  const art = kind === 'film' ? objectOf(id) : null
  const raw = kind === 'raw'
  const thumbRef = useRef<View>(null)
  const { launch } = useSharedTransition()
  const Icon =
    section === 'story'
      ? BookOpen
      : section === 'brand'
        ? Building2
        : section === 'packaging'
          ? Package
          : kind === 'process'
            ? FlaskConical
            : kind === 'work'
              ? Film
              : Files
  const name = kind === 'film' ? short(title) : title
  const note =
    kind === 'film' && name !== title
      ? title.slice(title.indexOf('：') + 1)
      : kind === 'film'
        ? item.tags.slice(1).join('   /   ')
        : section === 'packaging'
          ? item.tags.slice(1, 5).join(' · ')
          : section === 'story' || section === 'brand' || kind === 'work'
            ? item.summary
            : ''
  const badgeText =
    section === 'story'
      ? '故事'
      : section === 'brand'
        ? '品牌'
        : section === 'packaging'
          ? '包装'
          : kind === 'source'
            ? id
            : ''
  const eyebrow = section ? sectionTitles[section] : kinds[kind]
  const handlePress = () => {
    if (kind === 'film' && (!art || art === 'box')) {
      measureNode(thumbRef.current, (rect) => {
        if (rect) {
          launch({
            item,
            from: rect,
            fromAngle: art === 'box' ? 26 : 10,
            fromTilt: 0,
            card: !art,
          })
        }
        open(id)
      })
      return
    }
    open(id)
  }
  return (
    <Pressable
      testID={'library-entry-' + id}
      accessibilityRole="button"
      onPress={handlePress}
      style={({ pressed }) => [
        s.row,
        s.divider,
        {
          paddingVertical: indexed ? 11 : raw ? 12 : 15,
          opacity: pressed ? 0.55 : 1,
          gap: indexed ? 6 : 12,
        },
      ]}
    >
      {kind === 'film' ? (
        <View ref={thumbRef} collapsable={false} style={{ width: '31%', maxWidth: 116 }}>
          {art === 'box' ? (
            <Carton item={item} height={74} />
          ) : art ? (
            <ObjectArt id={id} width="100%" variant={art} height={70} />
          ) : (
            <Carton item={item} card angle={10} height={65} />
          )}
        </View>
      ) : (
        !raw && (
          <View style={{ width: 38, alignItems: 'center', gap: 5 }}>
            <Icon
              size={21}
              strokeWidth={1.6}
              color={
                section === 'story'
                  ? C.green
                  : section === 'packaging'
                    ? C.accent
                    : section === 'brand'
                      ? C.ink
                      : kind === 'source'
                        ? C.hint
                        : C.ink
              }
            />
            {!!badgeText && (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  s.meta,
                  {
                    letterSpacing: 0,
                    fontSize: 11,
                    color:
                      section === 'story'
                        ? C.green
                        : section === 'packaging'
                          ? C.accent
                          : C.hint,
                  },
                ]}
              >
                {badgeText}
              </Text>
            )}
          </View>
        )
      )}
      <View style={{ flex: 1, gap: 4 }}>
        {indexed ? (
          <>
            <Text
              style={{
                color: C.ink,
                fontWeight: '800',
                fontSize: 17,
                lineHeight: 21,
                letterSpacing: -0.45,
              }}
            >
              {name}
            </Text>
            <Text style={[s.meta, { letterSpacing: 0, fontWeight: '500' }]}>{subtitle}</Text>
            {!!note && (
              <View style={[s.row, { gap: 6 }]}>
                <View style={{ width: 9, height: 4, backgroundColor: papers[id]?.[2] ?? C.green }} />
                <Text style={{ color: C.hint, flex: 1, fontSize: 12 }}>{note}</Text>
              </View>
            )}
          </>
        ) : (
          <>
            <Text
              style={[
                s.meta,
                {
                  color:
                    section === 'story'
                      ? C.green
                      : section === 'packaging'
                        ? C.accent
                        : raw || kind === 'source'
                          ? C.hint
                          : kind === 'film'
                            ? C.green
                            : C.accent,
                  lineHeight: 17,
                },
              ]}
              numberOfLines={2}
            >
              {eyebrow}　{subtitle}
            </Text>
            <Text
              style={{ fontSize: 16, color: C.ink, fontWeight: raw ? '500' : '700', lineHeight: 22 }}
              numberOfLines={raw ? 3 : 2}
            >
              {name}
            </Text>
            {!!note && (
              <Text numberOfLines={kind === 'work' || section === 'story' ? 2 : 1} style={s.muted}>
                {note}
              </Text>
            )}
          </>
        )}
      </View>
      <ChevronRight size={16} color="#93968d" />
    </Pressable>
  )
}
