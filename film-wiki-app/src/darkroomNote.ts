import type { Step } from './domain'
import type { Outcome } from './storage'
import { comparable, type Action, type RunEvent, type RunSession } from './runtime/engine'
import { formatDurationCompact, type ManuscriptState } from './processLibrary'

export type StepTimingRow = {
  step_id: string
  index: number
  name: string
  bath: string
  tempC: number | null
  planned_s: number | null
  actual_s: number | null
  delta_s: number | null
  status: 'ok' | 'late' | 'early' | 'incomplete'
}

export type DarkroomNoteData = {
  serial: string
  dateText: string
  filmName: string
  format: string
  nominalIso: string
  shotEi: string
  processTitle: string
  stampLabel: string
  stampTone: 'red' | 'green' | 'blue' | 'amber'
  statusLabel: string
  rows: StepTimingRow[]
  totalPlanned_s: number
  totalActual_s: number
  tempLogs: string[]
  runNotes: string[]
  preNote: string
  observation: string
  rating: string
  postNotes: string
  scanPhoto: string
  scanMeta: string
}

function shortTitle(title: string) {
  return title.split(/[：:]/)[0]!.trim()
}

function lastByAction(events: RunEvent[], step: Step, action: Action) {
  let record: RunEvent | undefined
  for (const e of events) {
    if (e.step_id === step.step_id && (e.kind === action || e.supersedes_event_id === record?.id)) {
      record = e
    }
  }
  return record
}

export function buildDarkroomNoteData(
  session: RunSession,
  outcome?: Outcome | null,
  manuscript?: ManuscriptState | null,
): DarkroomNoteData {
  const roll = session.plan.rolls[0]
  const dateObj = new Date(session.plan.selected_at)
  const y = String(dateObj.getFullYear()).slice(-2)
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  const suffix = session.id.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase() || '001'
  const serial = `NO.${y}${m}${d}-${suffix}`
  const dateText = `${dateObj.getFullYear()}.${m}.${d} ${String(dateObj.getHours()).padStart(2, '0')}:${String(
    dateObj.getMinutes(),
  ).padStart(2, '0')}`

  const rows: StepTimingRow[] = session.plan.resolved_steps.map((step, idx) => {
    const a = lastByAction(session.events, step, step.start)
    const b = lastByAction(session.events, step, step.end)
    let actual_s: number | null = null
    if (a && b && comparable(a.occurred_at, b.occurred_at)) {
      actual_s = Math.max(0, Math.round((b.occurred_at.mono - a.occurred_at.mono) / 1000))
    }
    const delta_s = actual_s !== null && step.duration_s !== null ? actual_s - step.duration_s : null
    const status: StepTimingRow['status'] =
      actual_s === null
        ? 'incomplete'
        : delta_s === null || Math.abs(delta_s) <= 5
          ? 'ok'
          : delta_s > 5
            ? 'late'
            : 'early'
    return {
      step_id: step.step_id,
      index: idx + 1,
      name: step.name,
      bath: step.bath,
      tempC: step.temperature_c,
      planned_s: step.duration_s,
      actual_s,
      delta_s,
      status,
    }
  })

  const totalPlanned_s = rows.reduce((acc, r) => acc + (r.planned_s ?? 0), 0)
  const totalActual_s = rows.reduce((acc, r) => acc + (r.actual_s ?? 0), 0)

  const tempLogs = session.events
    .filter((e) => e.kind === 'temperature' && e.text.trim())
    .map((e) => e.text.trim())
  const runNotes = session.events
    .filter((e) => e.kind === 'note' && e.text.trim())
    .map((e) => e.text.trim())

  const isDrill = session.plan.kind === 'drill'
  const pushMatch = /迫冲\s*\+(\d)|拉冲\s*(-\d)/.exec(session.plan.title)
  let stampLabel = '暗房手记'
  let stampTone: DarkroomNoteData['stampTone'] = 'green'
  if (isDrill) {
    stampLabel = 'DRILL 演练'
    stampTone = 'blue'
  } else if (session.status === 'aborted') {
    stampLabel = 'ABORTED'
    stampTone = 'amber'
  } else if (pushMatch?.[1]) {
    stampLabel = `PUSH +${pushMatch[1]}`
    stampTone = 'red'
  } else if (pushMatch?.[2]) {
    stampLabel = `PULL ${pushMatch[2]}`
    stampTone = 'red'
  } else if (manuscript?.pushStops && manuscript.pushStops !== 0) {
    stampLabel = manuscript.pushStops > 0 ? `PUSH +${manuscript.pushStops}` : `PULL ${manuscript.pushStops}`
    stampTone = 'red'
  } else if (/X-Pro|正冲|负冲|咖啡|静置/.test(session.plan.title)) {
    stampLabel = 'X-PROCESS'
    stampTone = 'amber'
  } else {
    stampLabel = 'DEVELOPED'
    stampTone = 'green'
  }

  const preNoteParts: string[] = []
  if (manuscript?.expiredMode) {
    const over = manuscript.expiredOverexposeStops ?? 2
    preNoteParts.push(
      `过期卷修正：拍摄过曝 +${over} 档，${
        manuscript.expiredStrategy === 'overexpose-and-pull'
          ? `冲洗拉冲 ${manuscript.pushStops} 档`
          : '标准 0 档冲洗'
      }`,
    )
  }
  if (manuscript?.photographerNote?.trim()) {
    preNoteParts.push(manuscript.photographerNote.trim())
  }
  const firstScan = outcome?.scans.find((sc) => sc.photo || sc.settings || sc.inversion)
  return {
    serial,
    dateText,
    filmName: roll?.name || '未命名胶卷',
    format: roll?.format || '幅面未记',
    nominalIso: roll?.fields.rated || '',
    shotEi: roll?.fields.ei || '',
    processTitle: session.plan.title,
    stampLabel,
    stampTone,
    statusLabel: isDrill ? '空罐演练' : session.status === 'aborted' ? '提前中止' : '冲洗完成',
    rows,
    totalPlanned_s,
    totalActual_s,
    tempLogs,
    runNotes,
    preNote: preNoteParts.join(' · '),
    observation: outcome?.observation?.trim() || '',
    rating: outcome?.rating?.trim() || '',
    postNotes: outcome?.notes?.trim() || '',
    scanPhoto: firstScan?.photo || '',
    scanMeta: [firstScan?.settings, firstScan?.inversion].filter(Boolean).join(' · '),
  }
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const out: string[] = []
  let idx = 0
  while (idx < clean.length && out.length < maxLines) {
    out.push(clean.slice(idx, idx + maxChars))
    idx += maxChars
  }
  if (idx < clean.length && out.length) {
    out[out.length - 1] = out[out.length - 1]!.slice(0, -1) + '…'
  }
  return out
}

export function buildDarkroomNoteSvg(data: DarkroomNoteData): string {
  const W = 760
  const rowH = 44
  const rowsHeight = Math.max(1, data.rows.length) * rowH
  const noteLines = [
    ...(data.preNote ? wrapLines('冲前批注：' + data.preNote, 32, 2) : []),
    ...(data.observation ? wrapLines('底片观察：' + data.observation, 32, 2) : []),
    ...(data.rating ? wrapLines('个人评价：' + data.rating, 32, 2) : []),
    ...(data.postNotes ? wrapLines('偏差手记：' + data.postNotes, 32, 3) : []),
    ...(data.tempLogs.length ? wrapLines('实测液温：' + data.tempLogs.join('；'), 32, 2) : []),
    ...(data.runNotes.length ? wrapLines('现场记录：' + data.runNotes.join('；'), 32, 2) : []),
  ]
  const notesBlockH = Math.max(120, noteLines.length * 30 + 60)
  const H = 370 + rowsHeight + notesBlockH + 70
  const stampColors = {
    red: { fg: '#b8351f', bg: '#fae8e3', border: '#cf6b58' },
    green: { fg: '#1f6343', bg: '#e2efe7', border: '#5c9a7c' },
    blue: { fg: '#204570', bg: '#e6edf6', border: '#6b8ab3' },
    amber: { fg: '#8f5210', bg: '#f9edd8', border: '#c48d48' },
  }[data.stampTone]

  const sprocketCount = Math.floor((H - 40) / 36)
  const sprockets = Array.from({ length: sprocketCount })
    .map(
      (_, i) =>
        `<rect x="16" y="${24 + i * 36}" width="16" height="20" rx="4" fill="#e5dcc9" stroke="#cfc4ac" stroke-width="1.2"/>`,
    )
    .join('\n')

  const tableTop = 278
  const rowsSvg = data.rows
    .map((r, i) => {
      const y = tableTop + 34 + i * rowH
      const deltaStr =
        r.actual_s === null
          ? '未记录'
          : r.delta_s === null
            ? '手动终止'
            : (r.delta_s > 0 ? '+' : '') + r.delta_s + 's'
      const deltaColor =
        r.status === 'ok' ? '#215c43' : r.status === 'incomplete' ? '#8d8980' : '#c43b23'
      return `
        <line x1="72" y1="${y + 12}" x2="${W - 44}" y2="${y + 12}" stroke="#e4e0d6" stroke-width="1"/>
        <text x="76" y="${y}" font-family="monospace" font-size="14" fill="#64625b">${String(r.index).padStart(2, '0')}</text>
        <text x="116" y="${y}" font-family="sans-serif" font-size="16" font-weight="700" fill="#181a18">${xmlEscape(r.name)}</text>
        <text x="315" y="${y}" font-family="sans-serif" font-size="14" fill="#64625b">${xmlEscape(
          r.tempC !== null ? `${r.tempC}°C` : '室温',
        )}</text>
        <text x="415" y="${y}" font-family="monospace" font-size="15" fill="#64625b">${xmlEscape(
          formatDurationCompact(r.planned_s),
        )}</text>
        <text x="520" y="${y}" font-family="monospace" font-size="15" font-weight="700" fill="#181a18">${xmlEscape(
          r.actual_s === null ? '—' : formatDurationCompact(r.actual_s),
        )}</text>
        <text x="${W - 48}" y="${y}" text-anchor="end" font-family="monospace" font-size="14" font-weight="700" fill="${deltaColor}">${xmlEscape(deltaStr)}</text>
      `
    })
    .join('\n')

  const notesTop = tableTop + 56 + rowsHeight
  const notesLinesSvg = (noteLines.length ? noteLines : ['（可在冲后记录页补充底片观察、评价与扫描参数）'])
    .map((line, i) => {
      const y = notesTop + 44 + i * 30
      return `
        <line x1="72" y1="${y + 8}" x2="${W - 44}" y2="${y + 8}" stroke="#e4e0d6" stroke-width="1"/>
        <text x="78" y="${y}" font-family="sans-serif" font-style="italic" font-size="16" fill="#353734">${xmlEscape(line)}</text>
      `
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#f6f5f0"/>
  <rect x="0" y="0" width="44" height="${H}" fill="#efece4"/>
  <line x1="44" y1="0" x2="44" y2="${H}" stroke="#e4e0d6" stroke-width="1.5"/>
  ${sprockets}
  <rect x="64" y="24" width="${W - 88}" height="${H - 48}" rx="10" fill="#ffffff" stroke="#e4e0d6" stroke-width="1.5"/>

  <text x="80" y="62" font-family="monospace" font-size="12" font-weight="700" letter-spacing="1.6" fill="#64625b">SILVER MANUAL · 摄影师暗房手记</text>
  <text x="${W - 44}" y="62" text-anchor="end" font-family="monospace" font-size="12" fill="#64625b">${xmlEscape(data.serial)} · ${xmlEscape(data.dateText)}</text>
  <line x1="72" y1="76" x2="${W - 44}" y2="76" stroke="#e4e0d6" stroke-width="1.2"/>

  <text x="80" y="130" font-family="sans-serif" font-size="30" font-weight="800" fill="#181a18">${xmlEscape(shortTitle(data.filmName))}</text>
  <line x1="80" y1="144" x2="210" y2="144" stroke="#c43b23" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>
  <text x="80" y="176" font-family="sans-serif" font-size="17" font-weight="600" fill="#353734">${xmlEscape(data.processTitle)}</text>
  <text x="80" y="206" font-family="monospace" font-size="13" fill="#64625b">画幅 ${xmlEscape(data.format)}   ·   ${xmlEscape(
    data.nominalIso || '标称未记',
  )}   ·   实拍 EI ${xmlEscape(data.shotEi || '未记')}   ·   ${xmlEscape(data.statusLabel)}</text>

  <g transform="translate(${W - 196}, 102) rotate(-2.5)">
    <rect x="0" y="0" width="144" height="42" rx="6" fill="${stampColors.bg}" stroke="${stampColors.border}" stroke-width="2"/>
    <text x="72" y="27" text-anchor="middle" font-family="monospace" font-size="15" font-weight="800" letter-spacing="1.1" fill="${stampColors.fg}">${xmlEscape(data.stampLabel)}</text>
  </g>

  <rect x="72" y="232" width="${W - 116}" height="34" rx="6" fill="#efece4"/>
  <text x="84" y="254" font-family="monospace" font-size="12.5" font-weight="700" fill="#181a18">逐浴计划 vs 实测时间轴</text>
  <text x="415" y="254" font-family="monospace" font-size="12.5" fill="#64625b">计划</text>
  <text x="520" y="254" font-family="monospace" font-size="12.5" fill="#64625b">实测</text>
  <text x="${W - 48}" y="254" text-anchor="end" font-family="monospace" font-size="12.5" fill="#64625b">偏差</text>

  ${rowsSvg}

  <text x="76" y="${notesTop}" font-family="monospace" font-size="12.5" font-weight="700" fill="#64625b">观片与暗房批注</text>
  ${notesLinesSvg}

  <text x="80" y="${H - 38}" font-family="monospace" font-size="11" fill="#8d8980">银盐手册 · Silver Manual 离线暗房档案</text>
  <text x="${W - 44}" y="${H - 38}" text-anchor="end" font-family="monospace" font-size="11" fill="#8d8980">总计划 ${xmlEscape(
    formatDurationCompact(data.totalPlanned_s),
  )} / 总实测 ${xmlEscape(formatDurationCompact(data.totalActual_s))}</text>
</svg>`
}
