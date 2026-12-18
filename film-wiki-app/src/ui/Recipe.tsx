import React, { useMemo, useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import {
  type Snapshot,
  type Step,
  type Recipe,
  type RecipeSkeleton,
  uid,
  recipeIssues,
  recipeSkeletons,
  type PlanDraft,
} from '../domain'
import { Btn, Field, Page, Body, H, Choice, style as s, C } from './kit'
import { edition } from '../edition'
import { editStep } from './recipeAlerts'
const blank = () => ({
  step_id: uid(),
  name: '',
  bath: '',
  duration: '',
  temperature: '',
  temperature_point: '',
  start: '',
  end: '',
  completion: '',
  agitation: '',
  light: '',
  check: '',
  alerts: '',
  reviewAlerts: false,
  conditional: false,
})
type Entry = ReturnType<typeof blank>
export const methods = ['手动倒置', '旋转罐', 'Lab-Box', '其他']
export function RecipeEditor({
  input,
  base,
  from,
  back,
  save,
}: {
  input: Snapshot
  base?: Recipe
  from?: PlanDraft
  back: () => void
  save: (r: Recipe) => void
}) {
  const access = edition.useAccess('recipe')
  const TimerTools = edition.TimerTools
  const [title, T] = useState(base?.title ?? ''),
    [author, A] = useState(base?.author ?? ''),
    [method, M] = useState(base?.method ?? input.equipment?.method ?? '')
  const [coverage, Cv] = useState(base?.coverage ?? ''),
    [issues, I] = useState<string[]>([])
  const skeletons = useMemo(() => recipeSkeletons(), [])
  const [entries, S] = useState<Entry[]>(() =>
    base
      ? base.steps.map((x) => ({
          ...x,
          temperature: String(x.temperature_c ?? ''),
          duration: String(x.duration_s ?? ''),
          conditional: x.duration_s === null,
          reviewAlerts: false,
          alerts: x.cues.map((c) => c.at_s + ' ' + c.text).join('\n'),
        }))
      : [blank()],
  )
  function applySkeleton(sk: RecipeSkeleton) {
    S(
      sk.steps.map((st) => ({
        ...blank(),
        ...st,
      })),
    )
    I([])
  }
  function moveStep(index: number, delta: -1 | 1) {
    const next = index + delta
    if (next < 0 || next >= entries.length) return
    const copy = [...entries]
    const [picked] = copy.splice(index, 1)
    copy.splice(next, 0, picked)
    S(copy)
  }
  function duplicateStep(index: number) {
    const copy = [...entries]
    copy.splice(index + 1, 0, { ...entries[index], step_id: uid() })
    S(copy)
  }
  function submit() {
    const parseErrors: string[] = []
    const steps = entries.map((x, i) => {
      if (x.reviewAlerts) parseErrors.push('第 ' + (i + 1) + ' 浴 · 请核对计时调整后的附加提醒')
      const durationText = x.duration.trim()
      const tempText = x.temperature.trim()
      const alertLines = x.alerts
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      const cues = alertLines.map((t) => {
        const m = t.match(/^(\d+)\s+(.+)$/)
        if (!m) parseErrors.push('第 ' + (i + 1) + ' 浴 · 附加提醒每行请填写非负整数秒、空格和提示内容')
        return { at_s: Number(m?.[1]), text: m?.[2]?.trim() ?? '' }
      })
      return {
        step_id: x.step_id,
        name: x.name.trim(),
        bath: x.bath.trim(),
        duration_s: x.conditional ? null : /^\d+$/.test(durationText) ? Number(durationText) : NaN,
        temperature_c: /^\d+(\.\d+)?$/.test(tempText) ? Number(tempText) : null,
        temperature_point: x.temperature_point,
        start: x.start as Step['start'],
        end: x.end as Step['end'],
        completion: x.completion,
        agitation: x.agitation,
        light: x.light,
        check: x.check,
        cues,
      }
    })
    const r: Recipe = {
      id: uid(),
      author: author.trim(),
      title: title.trim(),
      created_at: new Date().toISOString(),
      mode: 'experimental',
      version: (base?.version ?? 0) + 1,
      parent: base?.id ?? null,
      method,
      material: input.rolls[0].name,
      goal: input.goal.process,
      polarity: input.goal.polarity,
      color: input.goal.color,
      process: input.rolls[0].articleId,
      coverage,
      steps,
      provenance: from?.model_id
        ? '根据模型提议由用户重录 · ' + from.plan_draft_id + ' / ' + from.revision
        : '用户设定',
    }
    const list = [...new Set([...parseErrors, ...recipeIssues(r).map((x) => x.message)])]
    if (list.length) I(list)
    else save(r)
  }
  return (
    <Page
      title="实验配方"
      back={back}
      footer={
        <>
          {!!issues.length && <Body css={{ color: C.accent }}>{issues[0]}</Body>}
          <Btn label="保存为独立实验版本" action={submit} />
        </>
      }
    >
      <Body>
        {input.rolls[0].name}　·　{input.goal.process}
      </Body>
      <Body muted>
        逐浴记录从进液到排出的完整流程。当前编辑器适用于线性罐冲。不要只填显影时间，也不要把研究条目当作完整配方。
      </Body>
      {access.panel}
      {!base && (
        <View style={s.box}>
          <Text style={s.meta}>快速套用空白步骤骨架（不含时间与温度数值）</Text>
          <View style={[s.row, { flexWrap: 'wrap' }]}>
            {skeletons.map((sk) => (
              <Pressable
                key={sk.id}
                testID={'recipe-skeleton-' + sk.id}
                accessibilityRole="button"
                onPress={() => applySkeleton(sk)}
                style={({ pressed }) => ({
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor: pressed ? '#dcdcd4' : C.paper,
                  borderWidth: 1,
                  borderColor: C.line,
                  minHeight: 44,
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{sk.title}</Text>
                <Text style={s.meta}>{sk.summary}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {from?.proposal.proposed_changes.map((x, i) => (
        <Body key={i} css={{ color: C.accent }}>
          待核对建议　{x.reason} · {x.proposed_value} {x.unit}，未自动套用
        </Body>
      ))}
      <Field label="配方名称" value={title} change={T} hint="我的实验" />
      <Field label="作者" value={author} change={A} hint="姓名或署名" />
      <Body>适用的搅拌方式</Body>
      <Choice options={methods} value={method} change={M} />
      <Field
        label="完整流程与适用条件"
        value={coverage}
        change={Cv}
        multi
        hint="列出所需各浴、处理前后操作、限制与依据"
      />
      {entries.map((x, i) => {
        function update(patch: Partial<Entry>) {
          S(entries.map((item, j) => (i === j ? editStep(item, patch) : item)))
          if (patch.reviewAlerts === false) I([])
        }
        const field = (
          key: Exclude<keyof Entry, 'conditional' | 'reviewAlerts'>,
          label: string,
          hint?: string,
          multi = false,
        ) => (
          <Field
            label={label}
            value={x[key]}
            change={(v) => update({ [key]: v })}
            hint={hint}
            multi={multi}
          />
        )
        return (
          <View style={s.stack} key={x.step_id}>
            <View style={[s.spread, { flexWrap: 'wrap' }]}>
              <H>第 {i + 1} 浴</H>
              <View style={[s.row, { gap: 6 }]}>
                {i > 0 && <Btn muted small label="上移" action={() => moveStep(i, -1)} />}
                {i < entries.length - 1 && <Btn muted small label="下移" action={() => moveStep(i, 1)} />}
                <Btn muted small label="复制" action={() => duplicateStep(i)} />
                {entries.length > 1 && (
                  <Btn muted small label="移除此浴" action={() => S(entries.filter((_, j) => i !== j))} />
                )}
              </View>
            </View>
            {field('name', '操作名称')}
            {field('bath', '工作液名称', '与实际药液批次对应')}
            <Choice
              options={['定时', '观察终止']}
              value={x.conditional ? '观察终止' : '定时'}
              change={(v) => update({ conditional: v === '观察终止' })}
            />
            {!x.conditional && field('duration', '目标时长（秒）', '正整数秒')}
            {field('temperature', '目标温度（°C）')}
            {field('temperature_point', '测温位置')}
            <Body>计时起点</Body>
            <Choice
              value={x.start ? (x.start === 'fill_start' ? '开始注入' : '注入完成') : ''}
              change={(v) => update({ start: v === '开始注入' ? 'fill_start' : 'fill_end' })}
              options={['开始注入', '注入完成']}
            />
            <Body>计时终点</Body>
            <Choice
              value={x.end ? (x.end === 'drain_start' ? '开始排出' : '排出完成') : ''}
              change={(v) => update({ end: v === '开始排出' ? 'drain_start' : 'drain_end' })}
              options={['开始排出', '排出完成']}
            />
            {field(
              'completion',
              x.conditional ? '可观察的终止条件（必填）' : '终止条件',
              x.conditional ? '写明观察对象与终止判据' : '以何种实际动作或观察结束',
            )}
            {field('agitation', '搅拌要求')}
            {field('check', '检查与记录要求')}
            {field('light', '光照要求')}
            {field('alerts', '附加提醒（选填）', '每行填写起计后秒数、空格和提示内容', true)}
            {x.reviewAlerts && (
              <View style={s.box}>
                <Body>计时条件已改动，原提醒仍按旧秒数填写。请核对每条提醒的时间和操作。</Body>
                <Btn muted label="已核对本浴提醒" action={() => update({ reviewAlerts: false })} />
              </View>
            )}
            {TimerTools && (
              <TimerTools
                editable={access.editable}
                end={x.end === 'drain_end' || x.end === 'drain_start' ? x.end : ''}
                duration={x.conditional ? '' : x.duration}
                alerts={x.alerts}
                onAlerts={(alerts) => {
                  if (access.editable) update({ alerts })
                }}
              />
            )}
          </View>
        )
      })}
      <Btn label="＋ 添加下一浴" muted action={() => S([...entries, blank()])} />
      {issues.slice(1).map((msg, i) => (
        <Body key={i}>{msg}</Body>
      ))}
    </Page>
  )
}
