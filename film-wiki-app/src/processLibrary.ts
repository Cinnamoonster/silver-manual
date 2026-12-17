import { uid, type Recipe, type Roll, type Step } from './domain'
import type { ReferenceDevTime, Summary } from './catalog'

export type FilmClass =
  | 'bw-neg'
  | 'bw-rev'
  | 'c41'
  | 'c41-bw'
  | 'e6'
  | 'ecn2'
  | 'print-pos'
  | 'k14-historic'
  | 'unknown'

export type FilmProfile = {
  filmClass: FilmClass
  nominalIso: number | null
  hasRemjet: boolean
  noOrangeMask: boolean
  filmKey: string | null
  label: string
}

export type PushRule =
  | { kind: 'bw-factor' }
  | { kind: 'seconds-per-stop'; pushSec: number; pullSec: number }
  | { kind: 'delta-table'; deltas: Record<number, number> }
  | { kind: 'none' }

export type ExpiredStrategy = 'overexpose-only' | 'overexpose-and-pull'

export type AgitationPatternId =
  | 'ilford-standard'
  | 'kodak-30s'
  | 'c41-gentle'
  | 'rotary-continuous'
  | 'stand-60m'
  | 'manual-minimal'

export type AgitationPattern = {
  id: AgitationPatternId
  label: string
  summary: string
  instruction: string
}

export const AGITATION_PATTERNS: AgitationPattern[] = [
  {
    id: 'ilford-standard',
    label: '标准每分钟倒置',
    summary: '首 10 秒倒置，此后每分钟前 10 秒倒置 4 次',
    instruction: '入罐后先倒置 10 秒并轻磕排泡，此后每分钟前 10 秒倒置 4 次。',
  },
  {
    id: 'kodak-30s',
    label: '每 30 秒倒置',
    summary: '首 30 秒连续倒置，此后每 30 秒倒置 5 秒',
    instruction: '首 30 秒连续轻柔倒置，此后每 30 秒倒置 5 秒并轻磕排泡。',
  },
  {
    id: 'c41-gentle',
    label: '彩冲恒温倒置',
    summary: '首 30 秒持续搅拌，此后每 30 秒倒置 4 次并放回水浴',
    instruction: '首 30 秒轻柔倒置并轻磕排泡，此后每 30 秒倒置 4 次，间隙保持水浴恒温。',
  },
  {
    id: 'rotary-continuous',
    label: '旋转罐连续滚动',
    summary: '全程连续旋转搅拌，每分钟提醒核对水温',
    instruction: '旋转罐全程连续滚动，注意每隔 1 分钟复核水浴温度。',
  },
  {
    id: 'stand-60m',
    label: '静置显影节奏',
    summary: '首 1 分钟轻摇，第 30 分钟轻转 3 次，其余静置',
    instruction: '首 60 秒轻柔倒置排泡，静置至第 30 分钟轻柔倒置 3 次，随后静置至结束。',
  },
  {
    id: 'manual-minimal',
    label: '仅关键倒数',
    summary: '不插入搅拌节点，仅保留最后 10 秒与到点提醒',
    instruction: '按个人暗房习惯手动搅拌，仅播报收尾倒数与到点提醒。',
  },
]

export type DeveloperOption = {
  id: string
  name: string
  dilution: string
  /** Default 20°C base duration in seconds when a specific film lookup is not present. */
  defaultSeconds: number
  /** Film-specific 20°C reference seconds keyed by FilmProfile.filmKey. */
  byFilm: Record<string, { seconds: number; note?: string }>
}

export const BW_DEVELOPERS: DeveloperOption[] = [
  {
    id: 'd76-1+1',
    name: 'Kodak D-76',
    dilution: '1+1',
    defaultSeconds: 660,
    byFilm: {
      hp5: { seconds: 780, note: 'ILFORD 原厂参考 · 20°C 13 分钟' },
      'tri-x': { seconds: 585, note: 'Kodak 原厂参考 · 20°C 9 分 45 秒' },
      'pan-f': { seconds: 510, note: 'ILFORD 原厂参考 · 20°C 8 分 30 秒' },
      'gp3-100': { seconds: 600, note: '经典参考 · 20°C 10 分钟' },
      'gp3-400': { seconds: 690, note: '经典参考 · 20°C 11 分 30 秒' },
      'acros-100': { seconds: 630, note: 'Fujifilm 原厂参考 · 20°C 10 分 30 秒' },
      'neopan-400': { seconds: 570, note: 'Fujifilm 参考 · 20°C 9 分 30 秒' },
      'neopan-1600': { seconds: 450, note: 'Fujifilm 参考 · 20°C 7 分 30 秒' },
      un54: { seconds: 540, note: 'ORWO 参考 · 20°C 9 分钟' },
      'pancro-400': { seconds: 720, note: 'BERGGER 参考 · 20°C 12 分钟' },
      ir750: { seconds: 600, note: '红外参考 · 20°C 10 分钟' },
    },
  },
  {
    id: 'd76-stock',
    name: 'Kodak D-76',
    dilution: '原液',
    defaultSeconds: 450,
    byFilm: {
      hp5: { seconds: 450, note: 'ILFORD 原厂参考 · 20°C 7 分 30 秒' },
      'tri-x': { seconds: 405, note: 'Kodak 原厂参考 · 20°C 6 分 45 秒' },
      'pan-f': { seconds: 390, note: 'ILFORD 原厂参考 · 20°C 6 分 30 秒' },
      'gp3-100': { seconds: 420, note: '经典参考 · 20°C 7 分钟' },
      'gp3-400': { seconds: 480, note: '经典参考 · 20°C 8 分钟' },
      'acros-100': { seconds: 435, note: 'Fujifilm 原厂参考 · 20°C 7 分 15 秒' },
      'neopan-400': { seconds: 450, note: 'Fujifilm 参考 · 20°C 7 分 30 秒' },
      un54: { seconds: 390, note: 'ORWO 参考 · 20°C 6 分 30 秒' },
      'pancro-400': { seconds: 540, note: 'BERGGER 参考 · 20°C 9 分钟' },
    },
  },
  {
    id: 'hc110-b',
    name: 'Kodak HC-110',
    dilution: '1+31',
    defaultSeconds: 360,
    byFilm: {
      hp5: { seconds: 300, note: 'ILFORD 原厂参考 · 20°C 5 分钟' },
      'tri-x': { seconds: 225, note: 'Kodak 原厂参考 · 20°C 3 分 45 秒' },
      'pan-f': { seconds: 240, note: 'ILFORD 参考 · 20°C 4 分钟' },
      'gp3-100': { seconds: 360, note: '经典参考 · 20°C 6 分钟' },
      'gp3-400': { seconds: 390, note: '经典参考 · 20°C 6 分 30 秒' },
      'acros-100': { seconds: 330, note: '经典参考 · 20°C 5 分 30 秒' },
      'neopan-400': { seconds: 360, note: '经典参考 · 20°C 6 分钟' },
    },
  },
  {
    id: 'rodinal-1+25',
    name: 'Rodinal / R09',
    dilution: '1+25',
    defaultSeconds: 420,
    byFilm: {
      hp5: { seconds: 360, note: '经典参考 · 20°C 6 分钟' },
      'tri-x': { seconds: 420, note: '经典参考 · 20°C 7 分钟' },
      'pan-f': { seconds: 360, note: '经典参考 · 20°C 6 分钟' },
      'gp3-100': { seconds: 420, note: '经典参考 · 20°C 7 分钟' },
      'acros-100': { seconds: 480, note: '经典参考 · 20°C 8 分钟' },
      un54: { seconds: 420, note: '经典参考 · 20°C 7 分钟' },
    },
  },
  {
    id: 'rodinal-1+50',
    name: 'Rodinal / R09',
    dilution: '1+50',
    defaultSeconds: 660,
    byFilm: {
      hp5: { seconds: 660, note: '经典参考 · 20°C 11 分钟' },
      'tri-x': { seconds: 780, note: '经典参考 · 20°C 13 分钟' },
      'pan-f': { seconds: 660, note: '经典参考 · 20°C 11 分钟' },
      'gp3-100': { seconds: 720, note: '经典参考 · 20°C 12 分钟' },
      'acros-100': { seconds: 810, note: '经典参考 · 20°C 13 分 30 秒' },
      un54: { seconds: 600, note: '经典参考 · 20°C 10 分钟' },
    },
  },
  {
    id: 'xtol-stock',
    name: 'Kodak XTOL',
    dilution: '原液',
    defaultSeconds: 480,
    byFilm: {
      hp5: { seconds: 510, note: 'ILFORD 参考 · 20°C 8 分 30 秒' },
      'tri-x': { seconds: 420, note: 'Kodak 原厂参考 · 20°C 7 分钟' },
      'pan-f': { seconds: 375, note: '经典参考 · 20°C 6 分 15 秒' },
      'acros-100': { seconds: 465, note: 'Fujifilm 参考 · 20°C 7 分 45 秒' },
      'pancro-400': { seconds: 600, note: 'BERGGER 参考 · 20°C 10 分钟' },
    },
  },
]

export type TemplateStepSpec = {
  key: string
  name: string
  bath: string
  duration_s: number | null
  temperature_c: number
  temperature_point: string
  start: Step['start']
  end: Step['end']
  completion: string
  agitation: string
  light: string
  check: string
  isPrimaryDev?: boolean
  useAgitationPattern?: boolean
}

export type ProcessTemplate = {
  id: string
  category: 'official' | 'community'
  title: string
  shortTitle: string
  tagline: string
  sourceNote: string
  catalogProcessId: string
  polarity: '负片' | '实体正片'
  color: '黑白' | '彩色'
  goalProcess: string
  method: string
  defaultTempC: number
  supportsDeveloperPicker: boolean
  supportsTempComp: boolean
  supportsRollExhaustion: boolean
  defaultRemjetPrewash: boolean
  defaultAgitation: AgitationPatternId
  pushRule: PushRule
  preferredClasses: FilmClass[]
  compatibleClasses: FilmClass[]
  steps: TemplateStepSpec[]
}

export const PROCESS_TEMPLATES: ProcessTemplate[] = [
  {
    id: 'std-bw-neg',
    category: 'official',
    title: '标准黑白负片显影',
    shortTitle: '标准黑白',
    tagline: '适配绝大多数传统银盐黑白负片，可切换显影液、迫冲档位与 20°C 水温补偿',
    sourceNote: '原厂通用四浴流程参考（请以所用显影液瓶身说明为准）',
    catalogProcessId: 'proc-stand',
    polarity: '负片',
    color: '黑白',
    goalProcess: '标准冲洗',
    method: '手冲罐倒置',
    defaultTempC: 20,
    supportsDeveloperPicker: true,
    supportsTempComp: true,
    supportsRollExhaustion: false,
    defaultRemjetPrewash: false,
    defaultAgitation: 'ilford-standard',
    pushRule: { kind: 'bw-factor' },
    preferredClasses: ['bw-neg'],
    compatibleClasses: ['bw-neg', 'bw-rev', 'unknown'],
    steps: [
      {
        key: 'dev',
        name: '显影',
        bath: '黑白显影液',
        duration_s: 660,
        temperature_c: 20,
        temperature_point: '入罐前药液温度',
        start: 'fill_start',
        end: 'drain_start',
        completion: '达到计划显影时间后立即排液',
        agitation: '首 10 秒倒置，此后每分钟倒置 4 次',
        light: '显影罐完全闭光',
        check: '核对显影液稀释比与 20°C 液温',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'stop',
        name: '停显',
        bath: '停显液 / 清水',
        duration_s: 60,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '持续轻柔搅动满 60 秒后排出',
        agitation: '持续轻柔倒置',
        light: '显影罐闭光',
        check: '确认酸性停显或两次清水冲洗',
      },
      {
        key: 'fix',
        name: '定影',
        bath: '快速定影液',
        duration_s: 300,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 5 分钟（或达到清透时间的两倍）后排出',
        agitation: '首 30 秒倒置，此后每分钟倒置 4 次',
        light: '定影完成前保持闭光',
        check: '检查定影液澄清度，片基应完全通透',
      },
      {
        key: 'wash',
        name: '水洗与润湿',
        bath: '清水',
        duration_s: 600,
        temperature_c: 20,
        temperature_point: '冲洗水流温度',
        start: 'fill_start',
        end: 'drain_start',
        completion: '完成换水倒置水洗（或流水 10 分钟）后滴加润湿剂',
        agitation: '每 2 分钟彻底换水并倒置 10 次',
        light: '定影后可自然光操作',
        check: '确保水温与定影液温差不超过 3°C，避免网状皱纹',
      },
    ],
  },
  {
    id: 'std-c41',
    category: 'official',
    title: '标准 C-41 彩色负片',
    shortTitle: '标准 C-41',
    tagline: '38.0°C 恒温彩负标准工艺，涵盖主流彩色负片与 XP2 等 C-41 染料黑白片',
    sourceNote: 'C-41 / CN-16 标准工艺参考（38.0°C ±0.15°C）',
    catalogProcessId: 'proc-c41',
    polarity: '负片',
    color: '彩色',
    goalProcess: '标准冲洗',
    method: '手冲罐倒置',
    defaultTempC: 38,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: false,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'delta-table', deltas: { [-2]: -60, [-1]: -30, 0: 0, 1: 30, 2: 60, 3: 90 } },
    preferredClasses: ['c41', 'c41-bw'],
    compatibleClasses: ['c41', 'c41-bw', 'unknown'],
    steps: [
      {
        key: 'cd',
        name: '彩色显影',
        bath: 'C-41 彩显液',
        duration_s: 195,
        temperature_c: 38,
        temperature_point: '水浴与入罐彩显液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 3 分 15 秒立即倒回药瓶，避免交叉污染',
        agitation: '首 30 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '彩显液温需精准稳定在 38.0°C ±0.2°C',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'blix',
        name: '漂白定影',
        bath: 'C-41 漂定液',
        duration_s: 390,
        temperature_c: 38,
        temperature_point: '水浴液温（35–40°C）',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分 30 秒倒回回收瓶',
        agitation: '首 30 秒搅拌并开盖排气，此后每 30 秒倒置 4 次',
        light: '前 2 分钟保持闭光',
        check: '漂定液易产气，注意适时轻压顶盖排气',
      },
      {
        key: 'wash',
        name: '温水水洗',
        bath: '38°C 清水',
        duration_s: 180,
        temperature_c: 38,
        temperature_point: '冲洗水温（35–40°C）',
        start: 'fill_start',
        end: 'drain_start',
        completion: '换水冲洗满 3 分钟至排出水无色',
        agitation: '每 30 秒换水并倒置 5 次',
        light: '可明室操作',
        check: '最后一次水洗泡沫应基本消散',
      },
      {
        key: 'stab',
        name: '稳定浴',
        bath: 'C-41 稳定液',
        duration_s: 60,
        temperature_c: 25,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '轻晃 1 分钟后直接悬挂晾干，不再过清水',
        agitation: '首 15 秒轻柔转动，切忌起泡',
        light: '明室操作',
        check: '稳定浴后勿再水洗，直接阴干',
      },
    ],
  },
  {
    id: 'std-e6',
    category: 'official',
    title: '标准 E-6 彩色反转片',
    shortTitle: '标准 E-6',
    tagline: '38.0°C 正片反转标准工艺，首显精准控温决定画面密度与高光层次',
    sourceNote: 'E-6 / CR-56 反转片标准工艺参考（首显 38.0°C ±0.15°C）',
    catalogProcessId: 'proc-e6',
    polarity: '实体正片',
    color: '彩色',
    goalProcess: '标准冲洗',
    method: '手冲罐倒置',
    defaultTempC: 38,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: false,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'delta-table', deltas: { [-2]: -180, [-1]: -120, 0: 0, 1: 120, 2: 270, 3: 450 } },
    preferredClasses: ['e6'],
    compatibleClasses: ['e6', 'unknown'],
    steps: [
      {
        key: 'fd',
        name: '第一显影（黑白首显）',
        bath: 'E-6 首显液',
        duration_s: 360,
        temperature_c: 38,
        temperature_point: '首显液实测温度',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟立即排出，严控误差',
        agitation: '首 15 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '首显时间与温度直接决定正片曝光密度',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'wash1',
        name: '首次水洗',
        bath: '38°C 清水',
        duration_s: 120,
        temperature_c: 38,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '2 分钟连续换水停显',
        agitation: '每 30 秒换水并倒置',
        light: '保持罐体闭光',
        check: '彻底洗净首显残液',
      },
      {
        key: 'cd',
        name: '彩色显影（含反转）',
        bath: 'E-6 彩显液',
        duration_s: 360,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟倒回药瓶（如用六浴套药请先走反转浴）',
        agitation: '首 15 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '前 2 分钟闭光，之后可开盖检查',
        check: '确认所用三浴/六浴套药是否含独立反转浴',
      },
      {
        key: 'wash2',
        name: '中段水洗',
        bath: '38°C 清水',
        duration_s: 120,
        temperature_c: 38,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '换水清洗 2 分钟',
        agitation: '每 30 秒换水一次',
        light: '可明室操作',
        check: '保护漂定液不被彩显碱液中和',
      },
      {
        key: 'blix',
        name: '漂白定影',
        bath: 'E-6 漂定液',
        duration_s: 360,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟倒回回收瓶',
        agitation: '首 15 秒连续倒置，此后每 30 秒倒置 4 次并注意排气',
        light: '可明室操作',
        check: '确保银盐完全漂白通透',
      },
      {
        key: 'wash3',
        name: '终洗与稳定',
        bath: '清水 / 稳定液',
        duration_s: 240,
        temperature_c: 35,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '水洗 3 分钟后过稳定浴 1 分钟并阴干',
        agitation: '每分钟换水并轻柔倒置',
        light: '明室操作',
        check: '对灯箱初看片基通透度，勿触摸湿乳剂面',
      },
    ],
  },
  {
    id: 'std-ecn2',
    category: 'official',
    title: '标准 ECN-2 电影负片',
    shortTitle: '标准 ECN-2',
    tagline: '41.1°C 电影片标准流程，默认开启 Remjet 碳层小苏打预洗',
    sourceNote: 'Kodak ECN-2 电影负片工艺参考（41.1°C · CD-3 彩显）',
    catalogProcessId: 'proc-ecn2',
    polarity: '负片',
    color: '彩色',
    goalProcess: '标准冲洗',
    method: '手冲罐倒置',
    defaultTempC: 41.1,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: true,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'seconds-per-stop', pushSec: 30, pullSec: 25 },
    preferredClasses: ['ecn2'],
    compatibleClasses: ['ecn2', 'unknown'],
    steps: [
      {
        key: 'cd',
        name: 'ECN-2 彩显（CD-3）',
        bath: 'ECN-2 彩显液',
        duration_s: 180,
        temperature_c: 41.1,
        temperature_point: '水浴与入罐彩显液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 3 分钟立即排出',
        agitation: '首 15 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '确认碳层已预洗，液温稳定在 41.1°C ±0.2°C',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'stop',
        name: '酸性停显',
        bath: 'ECN-2 停显液',
        duration_s: 30,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 30 秒排出并过一次温水',
        agitation: '持续轻柔倒置',
        light: '显影罐闭光',
        check: '迅速终止高温彩显反应',
      },
      {
        key: 'bleach',
        name: '漂白',
        bath: 'ECN-2 漂白液',
        duration_s: 180,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 3 分钟倒回回收瓶',
        agitation: '每 30 秒倒置 4 次',
        light: '可明室操作',
        check: '铁氰化钾或 UL 漂白需按药包标注安全时长',
      },
      {
        key: 'fix',
        name: '定影',
        bath: 'ECN-2 定影液',
        duration_s: 120,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 2 分钟排出',
        agitation: '每 30 秒倒置 4 次',
        light: '可明室操作',
        check: '漂白与定影之间应过清水 1 分钟',
      },
      {
        key: 'wash',
        name: '水洗与除碳收尾',
        bath: '清水 / 稳定液',
        duration_s: 180,
        temperature_c: 35,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '冲洗 3 分钟并用湿润海绵/指腹轻拭背面残留碳粉后过稳定液',
        agitation: '换水冲洗并检查片基背面无黑渍',
        light: '明室操作',
        check: '仅轻擦片基背面，勿刮伤乳剂面',
      },
    ],
  },
  {
    id: 'comm-ecn2-c41',
    category: 'community',
    title: '电影负片脱碳走 C-41',
    shortTitle: '脱碳走 C-41',
    tagline: '家庭暗房常见省心方案：先小苏打脱碳，再走 38°C C-41（反差略高于原厂 ECN-2）',
    sourceNote: '社区经验参考 · 须在彩显前完成 Remjet 脱碳以免污染套药',
    catalogProcessId: 'proc-ecn2-film-in-c41',
    polarity: '负片',
    color: '彩色',
    goalProcess: '交叉冲洗',
    method: '手冲罐倒置',
    defaultTempC: 38,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: true,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'seconds-per-stop', pushSec: 30, pullSec: 25 },
    preferredClasses: ['ecn2'],
    compatibleClasses: ['ecn2', 'c41', 'unknown'],
    steps: [
      {
        key: 'cd',
        name: 'C-41 彩色显影',
        bath: 'C-41 彩显液',
        duration_s: 195,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 3 分 15 秒倒回药瓶（如需压低反差可手动减至 2 分 45 秒）',
        agitation: '首 30 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '确认预洗出水已基本清澈再倒入 C-41 彩显',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'blix',
        name: '漂白定影',
        bath: 'C-41 漂定液',
        duration_s: 390,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分 30 秒倒回回收瓶',
        agitation: '首 30 秒倒置排气，此后每 30 秒倒置 4 次',
        light: '前 2 分钟保持闭光',
        check: '注意排气并防止漏液',
      },
      {
        key: 'wash',
        name: '温水水洗与背面拭碳',
        bath: '清水 / 稳定液',
        duration_s: 240,
        temperature_c: 35,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '彻底水洗并轻拭背面残碳后过稳定液',
        agitation: '多次换水摇洗至无黑屑',
        light: '明室操作',
        check: '晾干前逆光检查片基背面无碳迹',
      },
    ],
  },
  {
    id: 'comm-c41-e6',
    category: 'community',
    title: '彩负 E-6 负片正冲',
    shortTitle: '负片正冲',
    tagline: '把彩色负片或无色罩航空/电影负片送入 E-6 反转流程，直接得到彩色正像',
    sourceNote: '社区实验路线 · 常规彩负会带暖橙色罩，无色罩片（如 Aerocolor 2460）更通透',
    catalogProcessId: 'proc-c41-film-in-e6',
    polarity: '实体正片',
    color: '彩色',
    goalProcess: '负片正冲',
    method: '手冲罐倒置',
    defaultTempC: 38,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: false,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'seconds-per-stop', pushSec: 90, pullSec: 75 },
    preferredClasses: ['c41', 'ecn2'],
    compatibleClasses: ['c41', 'ecn2', 'unknown'],
    steps: [
      {
        key: 'fd',
        name: '黑白首显（负片正冲关键）',
        bath: 'E-6 首显液',
        duration_s: 390,
        temperature_c: 38,
        temperature_point: '首显液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分 30 秒立即排出（负片乳剂通常略长于正片）',
        agitation: '首 15 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '负片正冲宽容度窄，建议先拍包围曝光测试',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'wash1',
        name: '温水停显洗',
        bath: '38°C 清水',
        duration_s: 120,
        temperature_c: 38,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '彻底换水 2 分钟',
        agitation: '每 30 秒换水并倒置',
        light: '保持闭光',
        check: '彻底洗去首显液',
      },
      {
        key: 'cd',
        name: 'E-6 彩显（含反转）',
        bath: 'E-6 彩显液',
        duration_s: 360,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟排出',
        agitation: '每 30 秒倒置 4 次',
        light: '前 2 分钟闭光',
        check: '带 Remjet 电影片请务必先勾选脱碳预洗',
      },
      {
        key: 'blix',
        name: '漂白定影',
        bath: 'E-6 漂定液',
        duration_s: 360,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟倒回回收瓶',
        agitation: '每 30 秒倒置 4 次并注意排气',
        light: '可明室操作',
        check: '确保高光部分银盐漂清',
      },
      {
        key: 'wash2',
        name: '水洗与稳定',
        bath: '清水 / 稳定液',
        duration_s: 180,
        temperature_c: 35,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '水洗 2 分钟后过稳定液 1 分钟',
        agitation: '每分钟换水',
        light: '明室操作',
        check: '观片台查看正像密度与色罩底色',
      },
    ],
  },
  {
    id: 'comm-e6-c41',
    category: 'community',
    title: '反转片 C-41 正片负冲（X-Pro）',
    shortTitle: '正片负冲 X-Pro',
    tagline: '经典交叉冲洗：彩色反转片走 C-41，呈现高反差、青绿暗部与浓郁戏剧偏色',
    sourceNote: '社区经典 X-Pro 玩法 · 不同型号反转片偏色差异大（Velvia / Provia / Ektachrome 各具特色）',
    catalogProcessId: 'proc-e6-film-in-c41',
    polarity: '负片',
    color: '彩色',
    goalProcess: '交叉冲洗',
    method: '手冲罐倒置',
    defaultTempC: 38,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: true,
    defaultRemjetPrewash: false,
    defaultAgitation: 'c41-gentle',
    pushRule: { kind: 'seconds-per-stop', pushSec: 30, pullSec: 25 },
    preferredClasses: ['e6'],
    compatibleClasses: ['e6', 'unknown'],
    steps: [
      {
        key: 'cd',
        name: 'C-41 交叉彩显',
        bath: 'C-41 彩显液',
        duration_s: 195,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 3 分 15 秒立即倒回（压反差可试减 15–30 秒）',
        agitation: '首 30 秒连续倒置，此后每 30 秒倒置 4 次',
        light: '显影罐完全闭光',
        check: '反转片片基无橙罩，扫片时需手调色温与曲线',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'blix',
        name: '漂白定影',
        bath: 'C-41 漂定液',
        duration_s: 390,
        temperature_c: 38,
        temperature_point: '水浴液温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分 30 秒倒回回收瓶',
        agitation: '首 30 秒搅拌并排气，此后每 30 秒倒置 4 次',
        light: '前 2 分钟闭光',
        check: '注意排气，漂定充分以保证暗部干净',
      },
      {
        key: 'wash',
        name: '水洗与稳定',
        bath: '清水 / 稳定液',
        duration_s: 240,
        temperature_c: 35,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '水洗 3 分钟后稳定浴 1 分钟并阴干',
        agitation: '每 30 秒换水倒置',
        light: '明室操作',
        check: '晾干后在扫描仪关闭自动色彩校正保留 X-Pro 色调',
      },
    ],
  },
  {
    id: 'comm-bw-reversal',
    category: 'community',
    title: '黑白负片正冲（黑白反转）',
    shortTitle: '黑白反转',
    tagline: '首显 → 漂白 → 二次曝光 → 二显，将普通黑白负片或原生反转片冲成通透幻灯正片',
    sourceNote: 'ILFORD / FOMA / ORWO 黑白反转工艺结构参考（透明片基效果最佳）',
    catalogProcessId: 'proc-ilford-bw-reversal',
    polarity: '实体正片',
    color: '黑白',
    goalProcess: '黑白反转',
    method: '手冲罐倒置',
    defaultTempC: 20,
    supportsDeveloperPicker: false,
    supportsTempComp: true,
    supportsRollExhaustion: false,
    defaultRemjetPrewash: false,
    defaultAgitation: 'ilford-standard',
    pushRule: { kind: 'bw-factor' },
    preferredClasses: ['bw-rev', 'bw-neg'],
    compatibleClasses: ['bw-rev', 'bw-neg', 'unknown'],
    steps: [
      {
        key: 'fd',
        name: '第一显影（加硫氰酸钾）',
        bath: '黑白反转首显液',
        duration_s: 720,
        temperature_c: 20,
        temperature_point: '20°C 药液温度',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 12 分钟排出并彻底水洗 2 分钟',
        agitation: '首 30 秒连续倒置，此后每分钟倒置 10 秒',
        light: '显影罐完全闭光',
        check: '首显决定幻灯片高光亮度，请核对药水配方与片种',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'bleach',
        name: '漂白（溶解负像银）',
        bath: '高锰酸钾 / 重铬酸钾漂白液',
        duration_s: 300,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 5 分钟排出并水洗 1 分钟',
        agitation: '每 30 秒轻柔倒置',
        light: '前 2 分钟闭光，后可开盖',
        check: '强氧化漂白液须戴手套护目镜，远离皮肤与织物',
      },
      {
        key: 'clear',
        name: '清净浴',
        bath: '焦亚硫酸钠清净液',
        duration_s: 120,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 2 分钟至棕褐色氧化锰褪净',
        agitation: '持续轻柔搅动',
        light: '可明室操作',
        check: '彻底清除漂白残留，避免正片泛黄',
      },
      {
        key: 'reexpose',
        name: '均匀二次曝光',
        bath: '自然光 / 强灯光水浴',
        duration_s: 60,
        temperature_c: 20,
        temperature_point: '清水浸泡',
        start: 'fill_start',
        end: 'drain_start',
        completion: '两面各受强白光均匀照射约 30 秒',
        agitation: '旋转片轴确保每圈卤化银充分感光',
        light: '明室强白光均匀照射片轴两面',
        check: '确保片轴中心与边缘都充分受光，避免局部发灰',
      },
      {
        key: 'sd',
        name: '第二显影',
        bath: '常规黑白显影液',
        duration_s: 360,
        temperature_c: 20,
        temperature_point: '20°C 药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 6 分钟使剩余卤化银充分显出黑位',
        agitation: '每分钟倒置 10 秒',
        light: '明室操作即可',
        check: '二显宜充分，确保正片暗部密度扎实',
      },
      {
        key: 'fix',
        name: '定影与水洗',
        bath: '快速定影液 / 清水',
        duration_s: 300,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '定影 3 分钟后换水洗净晾干',
        agitation: '每分钟倒置 4 次',
        light: '明室操作',
        check: '观片灯下检查片基清透度与黑白反差',
      },
    ],
  },
  {
    id: 'comm-caffenol',
    category: 'community',
    title: 'Caffenol-C 咖啡显影',
    shortTitle: '咖啡显影',
    tagline: '速溶黑咖啡 + 维生素 C + 无水碳酸钠，低毒环保、带迷人微暖染色的经典 DIY 配方',
    sourceNote: '社区 Caffenol-C-M 经典配比参考（每升水：54g 碳酸钠 + 16g 维C + 40g 速溶黑咖啡）',
    catalogProcessId: 'proc-caffenol',
    polarity: '负片',
    color: '黑白',
    goalProcess: '自定义实验',
    method: '手冲罐倒置',
    defaultTempC: 20,
    supportsDeveloperPicker: false,
    supportsTempComp: true,
    supportsRollExhaustion: false,
    defaultRemjetPrewash: false,
    defaultAgitation: 'ilford-standard',
    pushRule: { kind: 'bw-factor' },
    preferredClasses: ['bw-neg'],
    compatibleClasses: ['bw-neg', 'bw-rev', 'unknown'],
    steps: [
      {
        key: 'dev',
        name: '咖啡显影（Caffenol-C）',
        bath: 'Caffenol-C 咖啡显影液',
        duration_s: 780,
        temperature_c: 20,
        temperature_point: '现配药液温度',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 13 分钟倒出（ISO 100 片可试 11–12 分钟，ISO 400 可试 13–15 分钟）',
        agitation: '首 30 秒连续轻柔倒置，此后每分钟倒置 3 次（避免过多泡沫）',
        light: '显影罐完全闭光',
        check: '咖啡液现配现用，静置 5 分钟待气泡消散后再入罐',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'stop',
        name: '清水停显',
        bath: '清水',
        duration_s: 60,
        temperature_c: 20,
        temperature_point: '室温清水',
        start: 'fill_start',
        end: 'drain_start',
        completion: '换水两遍洗去深色咖啡液',
        agitation: '连续轻摇 1 分钟',
        light: '显影罐闭光',
        check: '洗净咖啡液防止污染定影液',
      },
      {
        key: 'fix',
        name: '定影',
        bath: '快速定影液',
        duration_s: 300,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 5 分钟排出',
        agitation: '每分钟倒置 4 次',
        light: '定影前闭光',
        check: '咖啡显影底片略带暖棕染色属正常现象',
      },
      {
        key: 'wash',
        name: '充分水洗',
        bath: '清水',
        duration_s: 600,
        temperature_c: 20,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '换水冲洗 10 分钟后加润湿剂阴干',
        agitation: '每 2 分钟换水倒置',
        light: '明室操作',
        check: '彻底洗净防干渍',
      },
    ],
  },
  {
    id: 'comm-stand-dev',
    category: 'community',
    title: 'Rodinal 1+100 静置显影',
    shortTitle: '静置显影',
    tagline: '60 分钟高稀释静置（Stand Dev），兼具高锐度边缘效应与温和的阴影补偿',
    sourceNote: '社区经典半静置参考 · 每卷 135/120 至少保证 5 ml Rodinal 原液配 500 ml 水',
    catalogProcessId: 'proc-stand',
    polarity: '负片',
    color: '黑白',
    goalProcess: '自定义实验',
    method: '手冲罐倒置',
    defaultTempC: 20,
    supportsDeveloperPicker: false,
    supportsTempComp: false,
    supportsRollExhaustion: false,
    defaultRemjetPrewash: false,
    defaultAgitation: 'stand-60m',
    pushRule: { kind: 'none' },
    preferredClasses: ['bw-neg'],
    compatibleClasses: ['bw-neg', 'bw-rev', 'unknown'],
    steps: [
      {
        key: 'dev',
        name: '半静置显影（1+100）',
        bath: 'Rodinal 1+100',
        duration_s: 3600,
        temperature_c: 20,
        temperature_point: '初始液温（18–22°C 皆宽容）',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 60 分钟排出（第 30 分钟轻转 3 次防溴流痕）',
        agitation: '首 60 秒轻柔倒置，第 30 分钟轻转 3 次，其余静置',
        light: '显影罐完全闭光',
        check: '确保单卷至少含有 5 ml 原液，罐内液面高于片轴防留气泡',
        isPrimaryDev: true,
        useAgitationPattern: true,
      },
      {
        key: 'stop',
        name: '停显 / 清水',
        bath: '清水',
        duration_s: 60,
        temperature_c: 20,
        temperature_point: '室温清水',
        start: 'fill_start',
        end: 'drain_start',
        completion: '清水冲洗 1 分钟',
        agitation: '轻柔倒置',
        light: '显影罐闭光',
        check: '静置显影碱度低，清水停显即可',
      },
      {
        key: 'fix',
        name: '定影',
        bath: '快速定影液',
        duration_s: 300,
        temperature_c: 20,
        temperature_point: '室温药液',
        start: 'fill_start',
        end: 'drain_start',
        completion: '满 5 分钟排出',
        agitation: '首 30 秒倒置，此后每分钟倒置 4 次',
        light: '定影前闭光',
        check: '片基通透即可',
      },
      {
        key: 'wash',
        name: '水洗',
        bath: '清水',
        duration_s: 600,
        temperature_c: 20,
        temperature_point: '冲洗水温',
        start: 'fill_start',
        end: 'drain_start',
        completion: '换水冲洗 10 分钟并加润湿剂阴干',
        agitation: '每 2 分钟换水倒置',
        light: '明室操作',
        check: '静置显影颗粒感明显，晾干过程避灰',
      },
    ],
  },
]

export function parseNominalIso(text: string): number | null {
  const m = /(?:ISO|EI|ASA)\s*(\d{2,4})/i.exec(text)
  if (m) {
    const n = Number(m[1])
    if (n >= 6 && n <= 6400) return n
  }
  const stockCode = /\b(?:E|RVP|RDP|RAP|PRO|SUPERIA|PORTRA|GOLD|ULTRAMAX|HP5|FP4)?(50|64|100|125|160|200|250|400|500|800|1600|3200)(?:VS|GX|G|SW|F|H|C|S|Z|D|T|TX)?\b/i.exec(
    text,
  )
  if (stockCode) {
    const n = Number(stockCode[1])
    if (n >= 6 && n <= 6400) return n
  }
  const fallback = /\b(20|25|50|64|80|100|125|160|200|250|320|400|500|800|1600|3200)\b/.exec(text)
  return fallback ? Number(fallback[1]) : null
}

function detectFilmKey(id: string, hay: string): string | null {
  if (id === 'pdf-hp5' || /hp5/i.test(hay)) return 'hp5'
  if (id === 'film-tri-x-400' || /tri-?x|400tx/i.test(hay)) return 'tri-x'
  if (id === 'F003' || /pan\s*f/i.test(hay)) return 'pan-f'
  if (id === 'film-gp3-bw400' || /gp3.*400/i.test(hay)) return 'gp3-400'
  if (id === 'film-gp3-127' || id === 'film-gp3-220' || /gp3|上海.*100/i.test(hay)) return 'gp3-100'
  if (id === 'fuji05-neopan-100-acros' || /acros/i.test(hay)) return 'acros-100'
  if (id === 'fuji05-neopan-1600-professional' || /neopan\s*1600/i.test(hay)) return 'neopan-1600'
  if (id === 'fuji05-neopan-400-professional' || /neopan\s*400/i.test(hay)) return 'neopan-400'
  if (id === 'F008' || /un\s*54/i.test(hay)) return 'un54'
  if (id === 'F012' || /pancro\s*400/i.test(hay)) return 'pancro-400'
  if (id === 'F006' || /cms\s*20/i.test(hay)) return 'cms20'
  if (id === 'F004' || /fomapan\s*r\s*100/i.test(hay)) return 'fomapan-r100'
  if (id === 'F005' || /scala\s*160/i.test(hay)) return 'scala-160'
  if (id === 'film-konica-ir750' || /ir\s*750|infrared/i.test(hay)) return 'ir750'
  return null
}

export function classifyFilm(roll: Roll, article?: Summary | null): FilmProfile {
  const id = article?.id || roll.articleId || ''
  const hay = [
    id,
    roll.name,
    roll.fields.revision ?? '',
    roll.fields.candidates ?? '',
    roll.fields.rated ?? '',
    article?.title ?? '',
    article?.subtitle ?? '',
    ...(article?.tags ?? []),
  ].join(' ')
  const nominalIso = parseNominalIso(roll.fields.rated || hay)
  const filmKey = detectFilmKey(id, hay)
  const noOrangeMask =
    id === 'F002' || id === 'F007' || /aerocolor|2460|xp2|phoenix|无整体色罩|无橙罩/i.test(hay)

  if (/kodachrome|k-14|k14/i.test(hay)) {
    return {
      filmClass: 'k14-historic',
      nominalIso,
      hasRemjet: true,
      noOrangeMask: true,
      filmKey,
      label: '历史外偶彩反（K-14 已停产）',
    }
  }
  if (id === 'F007' || /xp2/i.test(hay)) {
    return {
      filmClass: 'c41-bw',
      nominalIso: nominalIso ?? 400,
      hasRemjet: false,
      noOrangeMask: true,
      filmKey,
      label: 'C-41 染料黑白负片',
    }
  }
  if (id === 'F009' || id === 'film-ddh-positive' || /2383|3383|ecp-2|拷贝正片|电影正片/i.test(hay)) {
    return {
      filmClass: 'print-pos',
      nominalIso,
      hasRemjet: false,
      noOrangeMask: true,
      filmKey,
      label: '电影拷贝正片',
    }
  }
  if (
    id === 'F001' ||
    id === 'film-reala-500d' ||
    id === 'film-ddh-negative' ||
    /vision3|5207|7207|5219|5213|5203|ecn-?2|remjet|reala\s*500d|电影.*彩.*负/i.test(hay)
  ) {
    return {
      filmClass: 'ecn2',
      nominalIso,
      hasRemjet: true,
      noOrangeMask: false,
      filmKey,
      label: '电影彩色负片（ECN-2）',
    }
  }
  if (
    id === 'F004' ||
    id === 'F005' ||
    /fomapan\s*r\s*100|scala\s*160|原生黑白反转/i.test(hay)
  ) {
    return {
      filmClass: 'bw-rev',
      nominalIso,
      hasRemjet: false,
      noOrangeMask: true,
      filmKey,
      label: '原生黑白反转片',
    }
  }
  if (
    id === 'F011' ||
    id === 'film-velvia-rvp50' ||
    id === 'film-sakura-natural' ||
    id.startsWith('fuji05-fujichrome-') ||
    /fujichrome|ektachrome|velvia|provia|astia|sensia|elite\s*chrome|agfachrome|\be100(?:vs|g|gx|sw)?\b|\be200\b|彩色反转|正片|e-?6/i.test(
      hay,
    )
  ) {
    return {
      filmClass: 'e6',
      nominalIso,
      hasRemjet: false,
      noOrangeMask: true,
      filmKey,
      label: '彩色反转片（E-6）',
    }
  }
  if (
    id === 'F002' ||
    id === 'film-gold-200' ||
    id === 'film-portra-400' ||
    id === 'film-fujicolor-c200' ||
    id === 'film-gp3-color' ||
    id.startsWith('film-lucky-') ||
    id.startsWith('fuji05-fujicolor-') ||
    id === 'film-konica-gx3200' ||
    id === 'film-konica-impresa50' ||
    id === 'film-reala-ace' ||
    /c-?41|cn-?16|portra|gold\s*200|ultramax|colorplus|fujicolor|superia|pro\s*400h|aerocolor|2460|乐凯|彩色负片/i.test(
      hay,
    )
  ) {
    return {
      filmClass: 'c41',
      nominalIso,
      hasRemjet: false,
      noOrangeMask,
      filmKey,
      label: noOrangeMask ? '无色罩彩色负片（C-41）' : '彩色负片（C-41）',
    }
  }
  if (
    ['F003', 'F006', 'F008', 'F010', 'F012', 'pdf-hp5', 'film-tri-x-400', 'film-konica-ir750'].includes(id) ||
    id.startsWith('film-gp3-') ||
    id.startsWith('fuji05-neopan-') ||
    /黑白|hp5|fp4|delta|tri-?x|tmax|t-max|pan\s*f|gp3|neopan|acros|orwo|un54|fomapan|bergger|pancro|cms\s*20|infrared/i.test(
      hay,
    )
  ) {
    return {
      filmClass: 'bw-neg',
      nominalIso,
      hasRemjet: false,
      noOrangeMask: true,
      filmKey,
      label: '传统黑白负片',
    }
  }
  return {
    filmClass: 'unknown',
    nominalIso,
    hasRemjet: false,
    noOrangeMask: false,
    filmKey,
    label: '未指定片种（请核对包装工艺标注）',
  }
}

export type CompatibilityLevel = 'recommended' | 'compatible' | 'experimental' | 'incompatible'

export function compatibilityOf(template: ProcessTemplate, profile: FilmProfile): CompatibilityLevel {
  if (profile.filmClass === 'k14-historic') return 'incompatible'
  if (profile.filmClass === 'c41-bw' && template.id === 'std-bw-neg') return 'incompatible'
  if (profile.filmClass === 'unknown') {
    return template.category === 'official' ? 'compatible' : 'experimental'
  }
  if (template.preferredClasses.includes(profile.filmClass)) {
    return template.category === 'official' ? 'recommended' : 'experimental'
  }
  if (template.compatibleClasses.includes(profile.filmClass)) {
    return template.category === 'official' ? 'compatible' : 'experimental'
  }
  return 'incompatible'
}

export function rankProcessesForFilm(profile: FilmProfile): {
  official: Array<{ template: ProcessTemplate; level: CompatibilityLevel }>
  community: Array<{ template: ProcessTemplate; level: CompatibilityLevel }>
  defaultTemplateId: string
} {
  const weight: Record<CompatibilityLevel, number> = {
    recommended: 0,
    compatible: 1,
    experimental: 2,
    incompatible: 3,
  }
  const sortList = (list: ProcessTemplate[]) =>
    list
      .map((template) => ({ template, level: compatibilityOf(template, profile) }))
      .sort((a, b) => weight[a.level] - weight[b.level])

  const official = sortList(PROCESS_TEMPLATES.filter((t) => t.category === 'official'))
  const community = sortList(PROCESS_TEMPLATES.filter((t) => t.category === 'community'))

  let defaultTemplateId = official[0]?.template.id ?? 'std-bw-neg'
  if (profile.filmClass === 'bw-rev') {
    defaultTemplateId = 'comm-bw-reversal'
  } else if (official[0]?.level === 'recommended') {
    defaultTemplateId = official[0].template.id
  } else if (community[0]?.level === 'experimental') {
    defaultTemplateId = official[0]?.template.id ?? community[0].template.id
  }
  return { official, community, defaultTemplateId }
}

export function roundTo5s(sec: number): number {
  return Math.max(15, Math.round(sec / 5) * 5)
}

export function applyPushPull(baseSeconds: number, stops: number, rule: PushRule): number {
  const clamped = Math.max(-2, Math.min(3, Math.round(stops)))
  if (clamped === 0 || rule.kind === 'none') return baseSeconds
  if (rule.kind === 'bw-factor') {
    const factors: Record<number, number> = {
      [-2]: 0.62,
      [-1]: 0.78,
      0: 1,
      1: 1.4,
      2: 2.0,
      3: 2.8,
    }
    return roundTo5s(baseSeconds * (factors[clamped] ?? 1))
  }
  if (rule.kind === 'delta-table') {
    const delta = rule.deltas[clamped] ?? 0
    return Math.max(45, Math.round(baseSeconds + delta))
  }
  const delta = clamped > 0 ? clamped * rule.pushSec : clamped * rule.pullSec
  return Math.max(30, Math.round(baseSeconds + delta))
}

/**
 * Ilford-style B&W 20°C temperature compensation approximation (valid 16–26°C).
 * Warmer water shortens dev time (~9.5% per °C), cooler water lengthens it.
 */
export function applyTempCompensation(secondsAt20C: number, targetTempC: number): number {
  const temp = Math.max(16, Math.min(26, targetTempC))
  if (Math.abs(temp - 20) < 0.05) return secondsAt20C
  const factor = Math.pow(0.905, temp - 20)
  return roundTo5s(secondsAt20C * factor)
}

export function effectivePushEi(nominalIso: number | null, stops: number): number | null {
  if (!nominalIso || !Number.isFinite(nominalIso) || nominalIso <= 0) return null
  return Math.round(nominalIso * Math.pow(2, stops))
}

export function buildAgitationCues(
  durationS: number | null,
  pattern: AgitationPatternId,
): { at_s: number; text: string }[] {
  if (!durationS || durationS < 25 || pattern === 'manual-minimal') return []
  const cues: { at_s: number; text: string }[] = []
  const stopBefore = durationS - 14
  if (pattern === 'ilford-standard') {
    for (let t = 60; t < stopBefore; t += 60) {
      cues.push({ at_s: t, text: '倒置显影罐 10 秒，约四次，轻磕排泡' })
    }
  } else if (pattern === 'kodak-30s') {
    for (let t = 30; t < stopBefore; t += 30) {
      cues.push({ at_s: t, text: '倒置 5 秒并轻磕罐底' })
    }
  } else if (pattern === 'c41-gentle') {
    for (let t = 30; t < stopBefore; t += 30) {
      cues.push({ at_s: t, text: '倒置四次，轻磕排泡并放回恒温水浴' })
    }
  } else if (pattern === 'rotary-continuous') {
    for (let t = 60; t < stopBefore; t += 60) {
      cues.push({ at_s: t, text: '保持匀速滚动，顺便核对水浴温度' })
    }
  } else if (pattern === 'stand-60m') {
    if (60 < stopBefore) cues.push({ at_s: 60, text: '首分钟搅拌结束，轻磕排泡后静置显影罐' })
    if (1800 < stopBefore) cues.push({ at_s: 1800, text: '已过三十分钟，轻柔倒置三次后继续静置' })
  }
  return cues.slice(0, 60)
}

export type ManuscriptStepOverride = {
  duration_s?: number
  temperature_c?: number
}

export type ManuscriptState = {
  templateId: string
  developerId: string
  pushStops: number
  waterTempC: number
  applyTempComp: boolean
  preSoak: boolean
  remjetPrewash: boolean
  agitation: AgitationPatternId
  kitRollCount: number
  stepOverrides: Record<string, ManuscriptStepOverride>
  photographerNote: string
  expiredMode?: boolean
  expiredOverexposeStops?: number
  expiredStrategy?: ExpiredStrategy
  boundKitId?: string
}

export function defaultManuscript(
  profile: FilmProfile,
  catalogDevTimes?: ReferenceDevTime[],
): ManuscriptState {
  const { defaultTemplateId } = rankProcessesForFilm(profile)
  const tpl = PROCESS_TEMPLATES.find((t) => t.id === defaultTemplateId) ?? PROCESS_TEMPLATES[0]!
  let developerId = BW_DEVELOPERS[0]!.id
  if (tpl.supportsDeveloperPicker && catalogDevTimes?.length) {
    const firstMatches = matchCatalogDevTime(
      catalogDevTimes,
      BW_DEVELOPERS[0]!.name,
      BW_DEVELOPERS[0]!.dilution,
    )
    if (!firstMatches) {
      const matched = BW_DEVELOPERS.find((d) =>
        Boolean(matchCatalogDevTime(catalogDevTimes, d.name, d.dilution)),
      )
      if (matched) developerId = matched.id
    }
  }
  return {
    templateId: tpl.id,
    developerId,
    pushStops: 0,
    waterTempC: tpl.defaultTempC,
    applyTempComp: false,
    preSoak: false,
    remjetPrewash: tpl.defaultRemjetPrewash || (profile.hasRemjet && tpl.color === '彩色'),
    agitation: tpl.defaultAgitation,
    kitRollCount: 1,
    stepOverrides: {},
    photographerNote: '',
    expiredMode: false,
    expiredOverexposeStops: 2,
    expiredStrategy: profile.filmClass === 'e6' ? 'overexpose-and-pull' : 'overexpose-only',
  }
}

export function overexposedEi(nominalIso: number | null, overexposeStops: number): number | null {
  if (!nominalIso || !Number.isFinite(nominalIso) || nominalIso <= 0) return null
  const raw = nominalIso / Math.pow(2, Math.max(0, overexposeStops))
  return raw >= 10 ? Math.round(raw) : Math.round(raw * 10) / 10
}

export type PushPullGuidance = {
  badge: string
  headline: string
  shootingRule: string
  devEffect: string
  visualEffects: string[]
  caution: string
}

export function describePushPullGuidance(
  template: ProcessTemplate,
  profile: FilmProfile,
  manuscript: ManuscriptState,
  baseDevSeconds: number,
  finalDevSeconds: number | null,
): PushPullGuidance {
  const stops = manuscript.pushStops
  const iso = profile.nominalIso
  const baseStr = formatDurationCompact(baseDevSeconds)
  const finalStr = formatDurationCompact(finalDevSeconds)
  const delta = finalDevSeconds !== null ? finalDevSeconds - baseDevSeconds : 0
  const devName = template.id === 'std-e6' || template.id === 'comm-c41-e6' ? '第一显影' : '主显影'
  const devEffect =
    delta === 0
      ? `${devName}维持标准 ${baseStr}，其余各浴不变`
      : `${devName} ${baseStr} → ${finalStr}（${delta > 0 ? '延长 +' : '缩短 '}${Math.abs(delta)} 秒），停显/漂定/水洗不变`

  if (manuscript.expiredMode) {
    const over = Math.max(1, Math.min(3, manuscript.expiredOverexposeStops ?? 2))
    const shotHint = overexposedEi(iso, over)
    const shotText =
      iso && shotHint
        ? `标称 ISO ${iso}，拍摄时按 EI ${shotHint} 测光（过曝 +${over} 档，进光量 ×${Math.pow(2, over)}）`
        : `拍摄时相对标称过曝 +${over} 档（进光量 ×${Math.pow(2, over)}）`

    if (manuscript.expiredStrategy === 'overexpose-and-pull') {
      const pullLabel = stops < 0 ? `拉冲 ${stops} 档` : '尚未设拉冲减档'
      return {
        badge: `过期卷修正 · 过曝+${over} / 冲洗${stops}`,
        headline: `降感拍摄 + 缩短显影：既盖过底灰，又防高光冲白`,
        shootingRule: `${shotText}；冲洗端对应设「${pullLabel}」`,
        devEffect,
        visualEffects: [
          '多给的光线把有效影像抬高到陈旧灰雾（Base Fog）之上，暗部不再发灰发空',
          '缩短显影把多拍进来的高光密度压回正常区间（反转片如 E100VS 若不拉冲会整片过曝死白）',
          '显影时间变短同时抑制过期乳剂的化学灰雾与偏红/偏品红底色，画面更干净通透',
        ],
        caution:
          template.id === 'std-e6'
            ? 'E-6 拉冲会略微降低最大黑位（Dmax）与饱和度；首显变短后，入液与排液秒数误差占比变大，请提前备好停显温水。'
            : '拉冲会让整体反差略柔；过期卷受保存温湿度影响大，建议冲后记下本卷观感作为同批次校准依据。',
      }
    }

    return {
      badge: `过期卷修正 · 过曝+${over} / 标准冲洗`,
      headline: `降感多给光 + 正常冲洗（彩色/黑白负片常用「十年一档」法）`,
      shootingRule: `${shotText}；冲洗端保持「标准 0 档」不减时`,
      devEffect,
      visualEffects: [
        '靠多给光线把影像信号推离底灰层，挽回过期负片暗部发绿/发灰、颗粒粗糙的问题',
        '负片高光宽容度极广，过曝 1–2 档走标准冲洗通常不会死白，还能保住正常反差与色彩饱和度',
      ],
      caution:
        profile.filmClass === 'e6' || template.id === 'std-e6'
          ? '注意：你当前是反转片（E-6）！反转片高光极易过曝死白，若已按低 EI 过曝拍摄，通常应切到「过曝 + 拉冲减档」而非正常冲洗。'
          : '若胶卷过期超 15 年且出现严重灰雾，也可以尝试切到「过曝 + 拉冲 -1 档」进一步压灰雾。',
    }
  }

  if (stops > 0) {
    const targetEi = effectivePushEi(iso, stops)
    return {
      badge: `迫冲 PUSH +${stops}`,
      headline: `欠曝换快门 + 延长显影补回密度`,
      shootingRule:
        iso && targetEi
          ? `标称 ISO ${iso}，拍摄时按 EI ${targetEi} 测光（欠曝 ${stops} 档，方便暗光手持）`
          : `拍摄时按高于标称 ${stops} 档的 EI 测光（欠曝 ${stops} 档）`,
      devEffect,
      visualEffects: [
        '反差明显增强，高光更亮、暗部更容易沉为纯黑（适合夜景、街拍与舞台）',
        '银盐颗粒感会变粗，暗部阴影细节无法凭空补回，测光时尽量照顾中灰与亮部',
        template.color === '彩色'
          ? '彩色胶片大幅迫冲（+2 以上）可能出现轻微暗部偏色或高光发黄'
          : '黑白胶片如 HP5 / Tri-X 迫冲 +1 至 +2 档宽容度极佳，层次硬朗有张力',
      ],
      caution:
        stops >= 2
          ? `迫冲 +${stops} 档高光密度上升快，搅拌保持轻柔均匀，切忌过度剧烈摇晃导致高光死白。`
          : '迫冲 +1 档通常非常稳健，是日常暗光最安全的提速手段。',
    }
  }

  if (stops < 0) {
    const abs = Math.abs(stops)
    const targetEi = effectivePushEi(iso, stops)
    return {
      badge: `拉冲 PULL ${stops}`,
      headline: `过曝吃暗部 + 缩短显影压柔高光`,
      shootingRule:
        iso && targetEi
          ? `标称 ISO ${iso}，拍摄时按 EI ${targetEi} 测光（过曝 +${abs} 档）`
          : `拍摄时相对标称过曝 +${abs} 档`,
      devEffect,
      visualEffects: [
        '画面反差变柔、明暗过渡更细腻，大晴天高光不易过曝死白',
        '颗粒更细、暗部层次更丰富，也常用于过期卷抑制灰雾与偏色',
      ],
      caution:
        template.id === 'std-e6'
          ? `E-6 拉冲 ${stops} 档会明显缩短首显时长，请精准把控 38.0°C 液温与倒液速度。`
          : '拉冲会略微降低画面明快反差，扫片时可按需微调黑位与对比度。',
    }
  }

  return {
    badge: '标准冲洗 0 EV',
    headline: '按原厂设定均衡还原反差、颗粒与色彩',
    shootingRule: iso ? `按标称 ISO ${iso} 正常测光拍摄` : '按胶片标称感光度正常测光拍摄',
    devEffect,
    visualEffects: [
      '保留胶片原厂设计的反差曲线、颗粒细腻度与色彩平衡',
      '如果是过期卷，或暗光欠曝 / 强光过曝拍摄，可点选上方「过期卷修正」或增减档位',
    ],
    caution: '标准参数最稳妥；首次尝试一款新胶片时建议先用标准 0 档建立基准。',
  }
}

export type ProcessWarning = {
  id: string
  severity: 'danger' | 'caution'
  title: string
  detail: string
  fixLabel?: string
  fixPatch?: Partial<ManuscriptState>
}

export function warningsForSelection(
  profile: FilmProfile,
  template: ProcessTemplate,
  manuscript: ManuscriptState,
): ProcessWarning[] {
  const list: ProcessWarning[] = []
  if (profile.filmClass === 'k14-historic') {
    list.push({
      id: 'k14-discontinued',
      severity: 'danger',
      title: 'K-14 原厂彩反药水已停产',
      detail: 'Kodachrome 无法通过常规 E-6/C-41 还原彩色正像，暗房仅能作历史黑白负片探索。',
    })
  }
  if (profile.filmClass === 'c41-bw' && template.id === 'std-bw-neg') {
    list.push({
      id: 'xp2-needs-c41',
      severity: 'danger',
      title: '染料黑白片请走 C-41 工艺',
      detail: 'ILFORD XP2 SUPER 属于 C-41 染料成像黑白片，改用标准 C-41 才能获得原厂设计宽容度。',
      fixLabel: '一键切换标准 C-41',
      fixPatch: {
        templateId: 'std-c41',
        waterTempC: 38,
        agitation: 'c41-gentle',
        applyTempComp: false,
        stepOverrides: {},
      },
    })
  }
  if (profile.hasRemjet && template.color === '彩色' && !manuscript.remjetPrewash) {
    list.push({
      id: 'remjet-missing',
      severity: 'danger',
      title: '高危提醒：电影片未勾选 Remjet 脱碳预洗',
      detail: '带碳层（Remjet）电影片直接进彩显会脱落黑炭并污染整套彩色药液（若确认为新版无碳层 AHU 版本可忽略）。',
      fixLabel: '一键开启脱碳预洗',
      fixPatch: { remjetPrewash: true },
    })
  }
  if (profile.filmClass === 'e6' && template.id === 'std-c41') {
    list.push({
      id: 'e6-in-c41-standard',
      severity: 'caution',
      title: '跨工艺提醒：反转片正处于 C-41 负片工艺',
      detail: '将得到高反差、偏色的交叉冲洗负片（X-Pro）。如需常规彩色正片，请切回标准 E-6。',
      fixLabel: '切回标准 E-6',
      fixPatch: { templateId: 'std-e6', waterTempC: 38, stepOverrides: {} },
    })
  }
  if (profile.filmClass === 'c41' && template.id === 'std-e6') {
    list.push({
      id: 'c41-in-e6-standard',
      severity: 'caution',
      title: '跨工艺提醒：彩色负片走 E-6 会得到偏橙正像',
      detail: '常规彩负带橙色色罩，直接走 E-6 会整体偏暖。可切到「彩负 E-6 负片正冲」社区模板或回标准 C-41。',
    })
  }
  if (template.supportsRollExhaustion && manuscript.kitRollCount >= 5) {
    list.push({
      id: 'kit-exhaustion',
      severity: 'caution',
      title: `套药已累计冲洗第 ${manuscript.kitRollCount} 卷`,
      detail: '复用彩冲套药从第 5 卷起活性逐渐衰减，建议按药包说明为彩显额外增加 5–15 秒，或配制新套药。',
    })
  }
  if (manuscript.pushStops >= 2) {
    list.push({
      id: 'heavy-push',
      severity: 'caution',
      title: `大幅迫冲 +${manuscript.pushStops} EV`,
      detail: '暗部细节会减少、反差与颗粒明显增强，建议保持搅拌节奏均匀以防高光死白。',
    })
  }
  return list
}

function matchCatalogDevTime(
  catalogDevTimes: ReferenceDevTime[] | undefined,
  developerName: string,
  dilution: string,
): ReferenceDevTime | undefined {
  if (!catalogDevTimes?.length) return undefined
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+]/g, '')
  const devTokens = developerName
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2 && t !== 'kodak' && t !== 'ilford')
  const expandedTokens = new Set(devTokens)
  if (expandedTokens.has('d-76') || expandedTokens.has('d76')) {
    expandedTokens.add('id-11')
    expandedTokens.add('id11')
  }
  if (expandedTokens.has('id-11') || expandedTokens.has('id11')) {
    expandedTokens.add('d-76')
    expandedTokens.add('d76')
  }
  const targetDil = norm(dilution)
  return catalogDevTimes.find((dt) => {
    if (dt.process !== 'bw' || !Number.isFinite(dt.seconds) || dt.seconds <= 0) return false
    const dtDev = dt.developer.toLowerCase()
    const devMatch = [...expandedTokens].some((tok) => dtDev.includes(tok))
    if (!devMatch) return false
    const dtDil = norm(dt.dilution)
    if (dilution.includes('原液') || targetDil === 'stock' || targetDil === '') {
      return dt.dilution.includes('原液') || dtDil === 'stock' || dtDil === '10'
    }
    return dtDil === targetDil
  })
}

export function resolveBaseDevInfo(
  template: ProcessTemplate,
  profile: FilmProfile,
  developerId: string,
  catalogDevTimes?: ReferenceDevTime[],
): { bathName: string; baseSeconds: number; referenceNote: string; exactMatch: boolean } {
  const primary = template.steps.find((s) => s.isPrimaryDev) ?? template.steps[0]!
  if (!template.supportsDeveloperPicker) {
    return {
      bathName: primary.bath,
      baseSeconds: primary.duration_s ?? 180,
      referenceNote: template.sourceNote,
      exactMatch: true,
    }
  }
  const dev = BW_DEVELOPERS.find((d) => d.id === developerId) ?? BW_DEVELOPERS[0]!
  const catalogHit = matchCatalogDevTime(catalogDevTimes, dev.name, dev.dilution)
  if (catalogHit) {
    return {
      bathName: `${catalogHit.developer} (${catalogHit.dilution})`,
      baseSeconds: Math.round(catalogHit.seconds),
      referenceNote: `${catalogHit.source_note} · ${catalogHit.temp_c}°C ${formatDurationCompact(catalogHit.seconds)}`,
      exactMatch: true,
    }
  }
  const hit = profile.filmKey ? dev.byFilm[profile.filmKey] : undefined
  if (hit) {
    return {
      bathName: `${dev.name} (${dev.dilution})`,
      baseSeconds: hit.seconds,
      referenceNote: hit.note ?? `${dev.name} ${dev.dilution} · 20°C 参考`,
      exactMatch: true,
    }
  }
  return {
    bathName: `${dev.name} (${dev.dilution})`,
    baseSeconds: dev.defaultSeconds,
    referenceNote: `通用黑白初值（${dev.name} ${dev.dilution} @ 20°C），开冲前请按药瓶与胶片说明微调`,
    exactMatch: false,
  }
}

export function formatDurationCompact(sec: number | null): string {
  if (sec === null) return '手动观察'
  const s = Math.max(0, Math.round(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return m > 0 ? `${m}'${String(r).padStart(2, '0')}"` : `${r}"`
}

export type ResolvedManuscriptStep = Step & {
  key: string
  isPrimaryDev: boolean
  isStageZero: boolean
  computedDuration_s: number | null
}

export function resolveManuscriptSteps(
  manuscript: ManuscriptState,
  profile: FilmProfile,
  catalogDevTimes?: ReferenceDevTime[],
): {
  template: ProcessTemplate
  baseDevInfo: ReturnType<typeof resolveBaseDevInfo>
  steps: ResolvedManuscriptStep[]
  totalSeconds: number
} {
  const template = PROCESS_TEMPLATES.find((t) => t.id === manuscript.templateId) ?? PROCESS_TEMPLATES[0]!
  const baseDevInfo = resolveBaseDevInfo(template, profile, manuscript.developerId, catalogDevTimes)
  const agi = AGITATION_PATTERNS.find((a) => a.id === manuscript.agitation) ?? AGITATION_PATTERNS[0]!

  const out: ResolvedManuscriptStep[] = []

  if (manuscript.remjetPrewash) {
    const ov = manuscript.stepOverrides['pre-remjet']
    const dur = ov?.duration_s ?? 180
    const temp = ov?.temperature_c ?? Math.min(40, Math.max(35, manuscript.waterTempC))
    out.push({
      key: 'pre-remjet',
      step_id: 'step-pre-remjet',
      name: 'Remjet 碳层脱碳预洗',
      bath: '温水小苏打预洗液',
      duration_s: dur,
      computedDuration_s: 180,
      temperature_c: temp,
      temperature_point: '预洗水温',
      start: 'fill_start',
      end: 'drain_start',
      completion: '用力摇洗并反复换温水至排出水不再发黑',
      agitation: '持续剧烈摇晃 30 秒，排黑水后再换温水重复 2–3 次',
      light: '显影罐完全闭光',
      check: '1 升温水配 1 汤匙小苏打，倒出应见明显黑炭水',
      cues: [
        { at_s: 45, text: '倒出第一遍小苏打黑水，换入温水继续摇洗' },
        { at_s: 110, text: '再次换入温水摇洗，观察出水颜色变浅' },
      ],
      isPrimaryDev: false,
      isStageZero: true,
    })
  } else if (manuscript.preSoak) {
    const ov = manuscript.stepOverrides['pre-soak']
    const dur = ov?.duration_s ?? 60
    const temp = ov?.temperature_c ?? manuscript.waterTempC
    out.push({
      key: 'pre-soak',
      step_id: 'step-pre-soak',
      name: '入罐温水预湿',
      bath: '预湿清水',
      duration_s: dur,
      computedDuration_s: 60,
      temperature_c: temp,
      temperature_point: '与主显影一致水温',
      start: 'fill_start',
      end: 'drain_start',
      completion: '满 1 分钟排尽预湿水，顺便润湿乳剂并平衡罐温',
      agitation: '入水后轻柔倒置 10 秒并轻磕排泡',
      light: '显影罐完全闭光',
      check: '预湿水温度应与主显影液一致',
      cues: [],
      isPrimaryDev: false,
      isStageZero: true,
    })
  }

  for (const spec of template.steps) {
    const isPrimary = Boolean(spec.isPrimaryDev)
    let computedDur = spec.duration_s
    let bathName = spec.bath
    let temp = spec.temperature_c

    if (isPrimary) {
      bathName = baseDevInfo.bathName
      computedDur = applyPushPull(baseDevInfo.baseSeconds, manuscript.pushStops, template.pushRule)
      if (template.supportsTempComp && manuscript.applyTempComp && computedDur !== null) {
        computedDur = applyTempCompensation(computedDur, manuscript.waterTempC)
      }
      temp = manuscript.waterTempC
    } else if (template.supportsTempComp) {
      temp = manuscript.waterTempC
    }

    const ov = manuscript.stepOverrides[spec.key]
    const finalDur = ov?.duration_s ?? computedDur
    const finalTemp = ov?.temperature_c ?? temp
    const cues = spec.useAgitationPattern ? buildAgitationCues(finalDur, manuscript.agitation) : []
    const agitationText = spec.useAgitationPattern ? agi.instruction : spec.agitation

    out.push({
      key: spec.key,
      step_id: 'step-' + spec.key,
      name: spec.name,
      bath: bathName,
      duration_s: finalDur,
      computedDuration_s: computedDur,
      temperature_c: finalTemp,
      temperature_point: spec.temperature_point,
      start: spec.start,
      end: spec.end,
      completion: spec.completion,
      agitation: agitationText,
      light: spec.light,
      check: spec.check,
      cues,
      isPrimaryDev: isPrimary,
      isStageZero: false,
    })
  }

  const totalSeconds = out.reduce((acc, s) => acc + (s.duration_s ?? 0), 0)
  return { template, baseDevInfo, steps: out, totalSeconds }
}

export function compileManuscriptToRecipe(
  manuscript: ManuscriptState,
  roll: Roll,
  profile: FilmProfile,
  catalogDevTimes?: ReferenceDevTime[],
): Recipe {
  const { template, baseDevInfo, steps } = resolveManuscriptSteps(manuscript, profile, catalogDevTimes)
  const expiredPrefix = manuscript.expiredMode
    ? ` · 过期修正${
        manuscript.expiredOverexposeStops ? `(+${manuscript.expiredOverexposeStops}曝)` : ''
      }`
    : ''
  const pushTag =
    manuscript.pushStops > 0
      ? ` · 迫冲 +${manuscript.pushStops}`
      : manuscript.pushStops < 0
        ? ` · 拉冲 ${manuscript.pushStops}`
        : ''
  const devTag = template.supportsDeveloperPicker ? ` · ${baseDevInfo.bathName}` : ''
  const title = `${template.shortTitle}${devTag}${expiredPrefix}${pushTag}`

  const cleanSteps: Step[] = steps.map(
    ({ key: _k, isPrimaryDev: _p, isStageZero: _z, computedDuration_s: _c, ...rest }) => rest,
  )

  return {
    id: uid(),
    title,
    mode: 'experimental',
    author: template.category === 'official' ? '暗房手稿 · 原厂参考' : '暗房手稿 · 社区经验',
    created_at: new Date().toISOString(),
    version: 1,
    parent: null,
    steps: cleanSteps,
    goal: manuscript.pushStops !== 0 ? '推或拉' : template.goalProcess,
    polarity: template.polarity,
    color: template.color,
    material: roll.fields.revision || roll.name,
    method: template.method,
    process: template.title,
    coverage: `${template.sourceNote}${
      manuscript.expiredMode
        ? ` · 过期卷修正（过曝 +${manuscript.expiredOverexposeStops ?? 2} 档，${
            manuscript.expiredStrategy === 'overexpose-and-pull'
              ? `冲洗拉冲 ${manuscript.pushStops} 档`
              : '标准冲洗'
          }）`
        : ''
    }${manuscript.photographerNote.trim() ? ' · 手记：' + manuscript.photographerNote.trim() : ''}`,
    provenance:
      template.category === 'official'
        ? `依据 ${baseDevInfo.referenceNote} 在暗房手稿中核对生成`
        : `依据社区经验模板（${template.title}）在暗房手稿中定制生成`,
  }
}
