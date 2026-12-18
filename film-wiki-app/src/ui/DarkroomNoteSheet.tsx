import React, { useMemo, useState } from 'react'
import { Image, Platform, Pressable, Text, View } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Camera, Download, Share2 } from 'lucide-react-native'
import type { Catalog, Summary } from '../catalog'
import type { Outcome } from '../storage'
import type { RunSession } from '../runtime/engine'
import { formatDurationCompact, type ManuscriptState } from '../processLibrary'
import {
  buildDarkroomNoteData,
  buildDarkroomNoteSvg,
  type DarkroomNoteData,
} from '../darkroomNote'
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
  PALETTE,
  RubberStamp,
  TYPE,
} from './handwriting'
import { C, style as s } from './kit'

export { buildDarkroomNoteData, buildDarkroomNoteSvg }

async function exportDarkroomNote(data: DarkroomNoteData): Promise<string> {
  const svg = buildDarkroomNoteSvg(data)
  const slug = data.serial.replace(/[^a-zA-Z0-9-]/g, '')
  if (Platform.OS === 'web') {
    try {
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(svgBlob)
      const img = new window.Image()
      const pngUrl = await new Promise<string | null>((resolve) => {
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = img.width * 2
            canvas.height = img.height * 2
            const ctx = canvas.getContext('2d')
            if (!ctx) return resolve(null)
            ctx.scale(2, 2)
            ctx.drawImage(img, 0, 0)
            resolve(canvas.toDataURL('image/png'))
          } catch {
            resolve(null)
          }
        }
        img.onerror = () => resolve(null)
        img.src = url
      })
      const a = document.createElement('a')
      if (pngUrl) {
        a.href = pngUrl
        a.download = `silver-note-${slug}.png`
      } else {
        a.href = url
        a.download = `silver-note-${slug}.svg`
      }
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      return pngUrl ? '已导出高清暗房手记 PNG 图片' : '已导出暗房手记 SVG 卡片'
    } catch {
      throw Error('导出手记失败')
    }
  }
  const file = new File(Paths.cache, `silver-note-${slug}.svg`)
  file.create({ overwrite: true })
  file.write(svg)
  await Sharing.shareAsync(file.uri, {
    mimeType: 'image/svg+xml',
    dialogTitle: `分享摄影师暗房手记 · ${data.serial}`,
  })
  return '已调用系统分享暗房手记卡片'
}

function SheetFilmBadge({ item, format }: { item?: Summary | null; format: string }) {
  if (item && item.kind === 'film') {
    const art = objectOf(item.id)
    return (
      <View style={{ width: 76 }}>
        {art === 'box' ? (
          <Carton item={item} height={54} />
        ) : (
          <ObjectArt id={item.id} variant={art} width="100%" height={54} />
        )}
      </View>
    )
  }
  return <Memo id={item?.id ?? ''} format={format} />
}

export function DarkroomNoteSheet({
  session,
  outcome,
  manuscript,
  catalog,
  readOnly = false,
}: {
  session: RunSession
  outcome: Outcome
  manuscript?: ManuscriptState | null
  catalog?: Catalog
  readOnly?: boolean
}) {
  const [exportMsg, setExportMsg] = useState('')
  const [exporting, setExporting] = useState(false)
  const roll = session.plan.rolls[0]
  const linked = useMemo(
    () => (roll?.articleId && catalog ? catalog.get(roll.articleId) : null),
    [catalog, roll?.articleId],
  )
  const data = useMemo(
    () => buildDarkroomNoteData(session, outcome, manuscript),
    [manuscript, outcome, session],
  )

  async function handleExport() {
    if (exporting) return
    setExporting(true)
    setExportMsg('')
    try {
      const msg = await exportDarkroomNote(data)
      setExportMsg(msg)
    } catch {
      setExportMsg('分享或导出未完成，请重试')
    } finally {
      setExporting(false)
    }
  }

  return (
    <ManuscriptCard testID="darkroom-note-sheet" holes={12}>
      <View
        style={[
          s.spread,
          { borderBottomWidth: 1, borderBottomColor: PALETTE.border, paddingBottom: 9 },
        ]}
      >
        <View style={{ gap: 2 }}>
          <Text style={TYPE.kicker}>DARKROOM NOTE · 摄影师手记</Text>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
            {data.serial} · {data.dateText}
          </Text>
        </View>
        <RubberStamp label={data.stampLabel} tone={data.stampTone} rotate={-2} />
      </View>

      <View style={[s.row, { gap: 12, alignItems: 'center' }]}>
        <SheetFilmBadge item={linked} format={data.format} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={TYPE.cardTitle} numberOfLines={2}>
            {shortFilmTitle(data.filmName)}
          </Text>
          <HandUnderline width={72} color={PALETTE.accent} />
          <Text style={{ fontFamily: FONT.sans, fontSize: 13.5, fontWeight: '600', color: PALETTE.inkSoft }} numberOfLines={2}>
            {data.processTitle}
          </Text>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
            {data.format} · {data.nominalIso || '标称未记'} · 实拍 EI {data.shotEi || '未记'}
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor: PALETTE.paperWarm,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: PALETTE.border,
          padding: 10,
          gap: 6,
        }}
      >
        <View style={s.spread}>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, fontWeight: '700', color: PALETTE.ink }}>
            逐浴计划 vs 实测偏差
          </Text>
          <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.hint }}>
            总计 {formatDurationCompact(data.totalPlanned_s)} →{' '}
            {data.totalActual_s > 0 ? formatDurationCompact(data.totalActual_s) : '—'}
          </Text>
        </View>
        {data.rows.map((row) => {
          const deltaLabel =
            row.actual_s === null
              ? '未记'
              : row.delta_s === null
                ? '手动'
                : (row.delta_s > 0 ? '+' : '') + row.delta_s + 's'
          const deltaColor =
            row.status === 'ok'
              ? PALETTE.green
              : row.status === 'incomplete'
                ? PALETTE.muted
                : PALETTE.accent
          return (
            <View
              key={row.step_id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 5,
                borderTopWidth: 1,
                borderTopColor: PALETTE.border,
              }}
            >
              <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: PALETTE.muted, width: 20 }}>
                {String(row.index).padStart(2, '0')}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: PALETTE.ink }} numberOfLines={1}>
                  {row.name}
                </Text>
                <Text style={{ fontSize: 11, color: PALETTE.hint }} numberOfLines={1}>
                  {row.bath}
                  {row.tempC !== null ? ` · ${row.tempC}°C` : ''}
                </Text>
              </View>
              <HandNumText style={{ fontSize: 12.5, color: PALETTE.hint }}>
                {formatDurationCompact(row.planned_s)}
              </HandNumText>
              <Text style={{ fontSize: 11, color: PALETTE.muted }}>→</Text>
              <HandNumText style={{ fontSize: 13, color: PALETTE.ink }}>
                {row.actual_s === null ? '—' : formatDurationCompact(row.actual_s)}
              </HandNumText>
              <View style={{ minWidth: 44, alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: FONT.mono, fontSize: 11, fontWeight: '700', color: deltaColor }}>
                  {deltaLabel}
                </Text>
              </View>
            </View>
          )
        })}
      </View>

      {data.scanPhoto ? (
        <View style={{ backgroundColor: '#1b1d1b', padding: 8, borderRadius: 8, gap: 6 }}>
          <Image
            source={{ uri: data.scanPhoto }}
            style={{ width: '100%', height: 170, borderRadius: 4, backgroundColor: '#0e100f' }}
            resizeMode="contain"
          />
          {!!data.scanMeta && (
            <Text style={{ fontFamily: FONT.mono, fontSize: 11, color: '#bfc6be', textAlign: 'center' }}>
              {data.scanMeta}
            </Text>
          )}
        </View>
      ) : (
        !readOnly && (
          <View
            style={{
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: PALETTE.borderStrong,
              borderRadius: 8,
              paddingVertical: 13,
              paddingHorizontal: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: PALETTE.paperWarm,
            }}
          >
            <Camera size={14} color={PALETTE.hint} />
            <Text style={TYPE.caption}>扫描成片后在下方添加样片，即可自动嵌入本页暗房手记</Text>
          </View>
        )
      )}

      {(!readOnly ||
        data.preNote ||
        data.observation ||
        data.rating ||
        data.postNotes ||
        data.tempLogs.length > 0 ||
        data.runNotes.length > 0) && (
        <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: PALETTE.border, paddingTop: 9 }}>
          <Text style={TYPE.kicker}>观片与暗房批注</Text>
          {data.preNote ? <HandNoteText>冲前批注：{data.preNote}</HandNoteText> : null}
          {data.observation ? <HandNoteText>底片观察：{data.observation}</HandNoteText> : null}
          {data.rating ? <HandNoteText>主观评语：{data.rating}</HandNoteText> : null}
          {data.postNotes ? <HandNoteText>偏差记录：{data.postNotes}</HandNoteText> : null}
          {data.tempLogs.length > 0 ? (
            <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PALETTE.accent }}>
              实测液温：{data.tempLogs.join(' · ')}
            </Text>
          ) : null}
          {data.runNotes.length > 0 ? (
            <Text style={{ fontFamily: FONT.mono, fontSize: 12, color: PALETTE.hint }}>
              暗房事件：{data.runNotes.join(' · ')}
            </Text>
          ) : null}
          {!readOnly && !data.preNote && !data.observation && !data.rating && !data.postNotes && (
            <HandNoteText style={{ color: PALETTE.hint }}>
              在下方填写底片观察、个人评价与偏差备注，手记页会实时同步更新。
            </HandNoteText>
          )}
        </View>
      )}

      <View style={{ gap: 6, paddingTop: 4 }}>
        <Pressable
          testID="darkroom-note-export-btn"
          accessibilityRole="button"
          disabled={exporting}
          onPress={() => {
            void handleExport()
          }}
          style={({ pressed }) => ({
            backgroundColor: PALETTE.ink,
            minHeight: 42,
            borderRadius: 9,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            opacity: exporting || pressed ? 0.65 : 1,
          })}
        >
          {Platform.OS === 'web' ? <Download size={15} color="#fff" /> : <Share2 size={15} color="#fff" />}
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff' }}>
            {exporting
              ? '正在生成暗房手记…'
              : Platform.OS === 'web'
                ? '导出本页摄影师暗房手记（高清图）'
                : '分享 / 保存本页摄影师暗房手记'}
          </Text>
        </Pressable>
        {!!exportMsg && (
          <Text style={{ fontSize: 12, color: C.green, textAlign: 'center' }}>{exportMsg}</Text>
        )}
      </View>
    </ManuscriptCard>
  )
}
