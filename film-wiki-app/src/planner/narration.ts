import { z } from 'zod'
import { uid, type Step } from '../domain'
import { adapter, Meter, parse } from './provider'
import { verifyProfile, type ProviderProfile } from './profile'

export type NarrationTone = 'technician' | 'companion' | 'minimal'

export const NARRATION_TONES: Record<NarrationTone, { label: string; desc: string }> = {
  technician: {
    label: '暗房技师',
    desc: '沉稳精准，专注控温、搅拌节奏与换浴衔接',
  },
  companion: {
    label: '暗房搭子',
    desc: '轻松陪伴，顺手提醒片种特性与暗房细节',
  },
  minimal: {
    label: '极简播报',
    desc: '只保留关键动作与倒数，尽量安静不打扰',
  },
}

export type StepNarration = {
  intro: string
  mid: string
  closing: string
}

export type NarrationScript = {
  id: string
  planTitle: string
  filmName: string
  tone: NarrationTone
  source: 'ai' | 'offline'
  modelId?: string
  created_at: string
  opening: string
  steps: Record<string, StepNarration>
}

export type NarrationInput = {
  filmName: string
  processTitle: string
  isCommunity: boolean
  pushStops: number
  steps: Step[]
  tone: NarrationTone
}

function fmtDurZh(sec: number | null): string {
  if (sec === null) return '按观察条件结束'
  const m = Math.floor(sec / 60)
  const r = sec % 60
  if (m && r) return `${m} 分 ${r} 秒`
  if (m) return `${m} 分钟`
  return `${r} 秒`
}

export function buildOfflineNarration(input: NarrationInput): NarrationScript {
  const { filmName, processTitle, isCommunity, pushStops, steps, tone } = input
  const pushPhrase =
    pushStops > 0 ? `，迫冲加 ${pushStops} 档` : pushStops < 0 ? `，拉冲减 ${Math.abs(pushStops)} 档` : ''

  const opening =
    tone === 'minimal'
      ? `${filmName}，${processTitle}${pushPhrase}。准备好后确认开始注入。`
      : tone === 'companion'
        ? `暗房就位，今天一起冲这卷 ${filmName}，走的是${processTitle}${pushPhrase}。${
            isCommunity ? '这是一套个性玩法，留意每一浴的温度和节奏。' : '稳住手温与节奏，一切慢慢来。'
          }准备好后点按或说出「开始注入」。`
        : `${filmName}，${processTitle}${pushPhrase}。共 ${steps.length} 浴。请先复核药液温度、瓶签顺序与避光状态，就绪后确认开始注入。`

  const stepMap: Record<string, StepNarration> = {}
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i]!
    const next = steps[i + 1]
    const dur = fmtDurZh(st.duration_s)
    const tempText = st.temperature_c !== null ? `${st.temperature_c} 摄氏度` : '室温'
    const nextText = next ? `下一浴准备${next.name}（${next.bath}）。` : '这一浴结束后就可以整理收尾、生成本卷暗房手记。'

    if (tone === 'minimal') {
      stepMap[st.step_id] = {
        intro: `第 ${i + 1} 浴，${st.name}，${dur}。`,
        mid: `${st.name}进行中。${next ? '下步' + next.name + '。' : '末浴。'}`,
        closing: `准备排出${st.bath}。`,
      }
    } else if (tone === 'companion') {
      const specialHint = /脱碳|Remjet/i.test(st.name)
        ? '这一步把碳层摇洗干净，后面彩显药水才不会变黑。'
        : /显影|首显/i.test(st.name)
          ? pushStops > 0
            ? `迫冲加 ${pushStops} 档会拉高反差，记得按节拍稳稳倒置，别太用力起泡。`
            : '这是定调子的一浴，保持液温平稳、倒置轻柔顺手就好。'
          : /漂白|漂定/i.test(st.name)
            ? '漂定液容易微微产气，倒置后顺手轻按一下盖子泄压。'
            : /二次曝光/i.test(st.name)
              ? '片轴两面均匀照光，反转正片的层次才通透。'
              : `稳稳完成${st.name}，顺便整理下台面。`
      stepMap[st.step_id] = {
        intro: `进入第 ${i + 1} 浴，${st.name}，计划 ${dur}，目标温度 ${tempText}。`,
        mid: `${specialHint}${nextText}`,
        closing: `快到点了，提前拧开回收瓶盖，准备排出${st.bath}。`,
      }
    } else {
      stepMap[st.step_id] = {
        intro: `第 ${i + 1} 浴，${st.name}，${st.bath}，目标 ${tempText}，时长 ${dur}。`,
        mid: `核对要点：${st.check}。${nextText}`,
        closing: `即将到达目标时间，请做好准备，按动作确认排出${st.bath}。`,
      }
    }
  }

  return {
    id: uid(),
    planTitle: processTitle,
    filmName,
    tone,
    source: 'offline',
    created_at: new Date().toISOString(),
    opening,
    steps: stepMap,
  }
}

const aiNarrationSchema = z.object({
  opening: z.string().trim().min(4).max(260),
  steps: z
    .array(
      z.object({
        step_id: z.string().trim().min(1).max(128),
        intro: z.string().trim().min(2).max(200),
        mid: z.string().trim().min(2).max(240),
        closing: z.string().trim().min(2).max(180),
      }),
    )
    .min(1)
    .max(32),
})

const narrationJsonFormat = {
  name: 'darkroom_narration',
  strict: false,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['opening', 'steps'],
    properties: {
      opening: { type: 'string' },
      steps: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['step_id', 'intro', 'mid', 'closing'],
          properties: {
            step_id: { type: 'string' },
            intro: { type: 'string' },
            mid: { type: 'string' },
            closing: { type: 'string' },
          },
        },
      },
    },
  },
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  if (fenced) return fenced[1]!.trim()
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1)
  return trimmed
}

export async function generateAiNarration(
  params: NarrationInput & {
    profile: ProviderProfile
    signal: AbortSignal
  },
): Promise<NarrationScript> {
  const profile = verifyProfile(params.profile)
  const fallback = buildOfflineNarration(params)
  const client = adapter(profile)
  const meter = new Meter(profile, params.signal)

  const toneGuide =
    params.tone === 'companion'
      ? '语气温暖轻松，像一位懂胶片的老朋友在暗房陪冲，偶尔穿插实用小提示。'
      : params.tone === 'minimal'
        ? '极简干练，每句不超过 20 字，直奔动作要点。'
        : '像沉稳老练的暗房技师，专业克制、口齿清晰，强调温控与搅拌节奏。'

  const payload = {
    film: params.filmName,
    process: params.processTitle,
    experimental: params.isCommunity,
    push_stops: params.pushStops,
    steps: params.steps.map((s, idx) => ({
      index: idx + 1,
      step_id: s.step_id,
      name: s.name,
      bath: s.bath,
      duration_s: s.duration_s,
      temperature_c: s.temperature_c,
      agitation: s.agitation,
      check: s.check,
    })),
  }

  const prompt = [
    '你是胶片暗房语音陪冲脚本编剧。请严格只输出一个 JSON 对象，包含 opening（开场白）和 steps 数组（每项含 step_id、intro、mid、closing）。',
    toneGuide,
    '所有台词供中文语音朗读（TTS），每句自然口语、简洁易听清，不要包含 Markdown、表情符号或修改任何时间和温度数值。',
    '本卷暗房手稿数据：' + JSON.stringify(payload),
  ].join('\n')

  const turn = await meter.ask(client, {
    prompt,
    tools: [],
    format: narrationJsonFormat,
    maxOutput: Math.min(1800, profile.budget_policy.outputTokens),
  })

  const parsed = aiNarrationSchema.parse(parse(extractJsonObject(turn.text)))
  const mergedSteps: Record<string, StepNarration> = { ...fallback.steps }
  for (const item of parsed.steps) {
    if (mergedSteps[item.step_id]) {
      mergedSteps[item.step_id] = {
        intro: item.intro,
        mid: item.mid,
        closing: item.closing,
      }
    }
  }

  return {
    id: uid(),
    planTitle: params.processTitle,
    filmName: params.filmName,
    tone: params.tone,
    source: 'ai',
    modelId: profile.model_id,
    created_at: new Date().toISOString(),
    opening: parsed.opening,
    steps: mergedSteps,
  }
}
