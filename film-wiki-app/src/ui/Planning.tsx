import React, { useEffect, useMemo, useState, useRef } from 'react'
import { Text, View, Pressable, ScrollView } from 'react-native'
import {
  type Snapshot,
  type Recipe,
  type PlanDraft,
  type Roll,
  uid,
  hash,
  type Chemical,
  type Equipment,
  localProposal,
  draft,
  applicability,
  drill,
  select,
  type RunPlan,
} from '../domain'
import { type Catalog } from '../catalog'
import { plan, type PlannerSession } from '../planner'
import { type Journal, type Task, type Review } from '../storage'
import { Body, H, Page, Fold, Btn, Field, Choice, C, style as s } from './kit'
import { Steps, RollInfo } from './Records'
import { methods } from './Recipe'

type Props = {
  journal: Journal
  catalog: Catalog
  roll: Roll
  edit: () => void
  back: () => void
  settings: () => void
  presets: () => void
  recipe: (input: Snapshot, base?: Recipe, from?: PlanDraft) => void
  review: (d: Review) => void
  start: (p: RunPlan) => void
  open: (id: string) => void
}
const emptyBath = (name = ''): Chemical => ({
  id: uid(),
  name,
  lot: '',
  dilution: '',
  prepared: '',
  opened: '',
  history: '',
  volume_ml: null,
})
function Volume({
  label,
  value,
  change,
}: {
  label: string
  value: number | null
  change: (n: number | null) => void
}) {
  const [text, T] = useState(String(value ?? ''))
  useEffect(() => {
    const trimmed = text.trim()
    const parsed = /^\d+(\.\d+)?$/.test(trimmed) && Number(trimmed) > 0 ? Number(trimmed) : null
    if (parsed !== value) T(String(value ?? ''))
  }, [value])
  const trimmed = text.trim()
  const invalid = !!trimmed && (!/^\d+(\.\d+)?$/.test(trimmed) || !(Number(trimmed) > 0))
  return (
    <View style={{ gap: 4 }}>
      <Field
        label={label}
        keyboard="decimal-pad"
        value={text}
        change={(v) => {
          T(v)
          const t = v.trim()
          change(/^\d+(\.\d+)?$/.test(t) && Number(t) > 0 ? Number(t) : null)
        }}
      />
      {invalid && <Body css={{ color: C.accent }}>请输入大于 0 的数字</Body>}
    </View>
  )
}
const statuses = {
  editing: '编辑中',
  needs_information: '待补条件',
  blocked: '校验阻断',
  ready_for_review: '可供审阅',
  selected: '已选定',
  superseded: '已有新修订',
}
const authorized = (r: Roll) => ({
  ...r,
  photo: '',
  fields: Object.fromEntries(Object.entries(r.fields).filter(([k]) => k !== 'notes')),
})
function initial(j: Journal, roll: Roll, catalog: Catalog): Snapshot {
  const old = j.read('setup', roll.id)
  const rolls = [roll, ...(old?.rolls.slice(1).flatMap((x) => j.read('roll', x.id) ?? []) ?? [])].map(
    authorized,
  )
  const a = catalog.get(roll.articleId)
  const input: Snapshot = {
    id: old?.id ?? uid(),
    rolls,
    chemicals: old?.chemicals ?? [],
    equipment: old?.equipment ?? {
      id: uid(),
      name: '',
      method: '',
      minimum_ml: null,
      capacity_ml: null,
      control: '',
    },
    goal: old?.goal ?? {
      process: roll.fields.process || '标准冲洗',
      color: '未知',
      polarity: '未知',
      priority: '保留未知，优先可核对的依据',
    },
    assertions: catalog.evidence(a?.facts.map((x) => x.assertion_id) ?? []),
    recipes: old?.recipes ?? [],
  }
  return old && hash(old) !== hash(input) ? { ...input, id: uid() } : input
}
export function withRecipe(input: Snapshot, r: Recipe): Snapshot {
  const chemicals = [...input.chemicals]
  for (const step of r.steps)
    if (!chemicals.some((c) => c.name === step.bath)) chemicals.push(emptyBath(step.bath))
  return {
    ...input,
    id: uid(),
    recipes: [r, ...input.recipes.filter((x) => x.id !== r.id && x.id !== r.parent)],
    chemicals,
    equipment: input.equipment ? { ...input.equipment, method: input.equipment.method || r.method } : null,
  }
}
export function Prepare(props: Props) {
  const { journal: j, roll, catalog } = props
  const [input, U] = useState(() => initial(j, roll, catalog))
  const [session, SS] = useState<PlannerSession | undefined>(() => {
    const t = j.read('task', roll.id)?.session
    return t &&
      t.input_snapshot_hash === hash(input) &&
      t.configuration_fingerprint === j.read('provider')?.profile?.configuration_fingerprint
      ? t
      : undefined
  })
  const [answer, A] = useState(''),
    [busy, B] = useState(false),
    [error, E] = useState('')
  const [dry, D] = useState(false)
  const [reviewTick, setReviewTick] = useState(0)
  const [presetTick, setPresetTick] = useState(0)
  const [presetNotice, setPresetNotice] = useState('')
  const [openGoalDetail, setOpenGoalDetail] = useState(false)
  const [openEquip, setOpenEquip] = useState(false)
  const scroll = useRef<ScrollView>(null)
  const sectionY = useRef<Record<string, number>>({})
  const ctrl = useRef<AbortController | null>(null)
  const latestInput = useRef(input)
  const dirtySetup = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  latestInput.current = input
  const flushSetup = (snapshot = latestInput.current) => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current)
      saveTimer.current = null
    }
    try {
      j.put('setup', snapshot, roll.id)
      dirtySetup.current = false
      E('')
    } catch {
      E('记录尚未保存，请检查本机空间')
    }
    return snapshot
  }
  useEffect(
    () => () => {
      ctrl.current?.abort()
      if (dirtySetup.current) {
        if (saveTimer.current) clearTimeout(saveTimer.current)
        try {
          j.put('setup', latestInput.current, roll.id)
        } catch {}
      }
    },
    [j, roll.id],
  )
  const provider = useMemo(() => j.read('provider'), [j]),
    e = input.equipment!,
    g = input.goal
  const all = useMemo(() => j.all('recipe'), [j]),
    other = useMemo(() => j.all('roll').filter((x) => x.id !== roll.id), [j, roll.id])
  const reviews = useMemo(() => j.all('review'), [j, reviewTick])
  const equipmentPresets = useMemo(() => j.all('equipment_preset'), [j, presetTick])
  const chemicalPresets = useMemo(() => j.all('chemical_preset'), [j, presetTick])
  const inputHash = useMemo(() => hash(input), [input])
  const primaryRecipe = input.recipes[0]
  const primaryIssues = useMemo(
    () => (primaryRecipe ? applicability(input, primaryRecipe) : []),
    [input, primaryRecipe],
  )
  const blockingIssues = primaryIssues.filter((x) => x.severity === 'error' || x.severity === 'needs_input')
  const equipIssues = blockingIssues.filter((x) =>
    ['equipment', 'method', 'chemicals', 'volume'].includes(x.field_path),
  )
  const goalIssues = blockingIssues.filter((x) => x.field_path === 'goal')
  const jumpToIssue = (fieldPath: string) => {
    if (['equipment', 'method', 'chemicals', 'volume'].includes(fieldPath)) {
      setOpenEquip(true)
      scroll.current?.scrollTo({ y: sectionY.current.equip ?? 0, animated: false })
    } else if (fieldPath === 'goal') {
      setOpenGoalDetail(true)
      scroll.current?.scrollTo({ y: sectionY.current.goal ?? 0, animated: false })
    } else if (fieldPath === 'material' || fieldPath === 'recipe' || fieldPath.startsWith('steps')) {
      scroll.current?.scrollTo({ y: sectionY.current.recipes ?? 0, animated: false })
    }
  }
  const saveEquipmentPreset = () => {
    if (!e.name.trim()) {
      setPresetNotice('请先填写设备名称再存为预设')
      return
    }
    const existing = equipmentPresets.find((x) => x.name === e.name.trim())
    const preset: Equipment = { ...e, id: existing?.id ?? uid(), name: e.name.trim() }
    try {
      j.put('equipment_preset', preset, preset.id)
      setPresetTick((n) => n + 1)
      setPresetNotice('已将「' + preset.name + '」存为常用设备')
    } catch {
      setPresetNotice('预设保存失败')
    }
  }
  const applyEquipmentPreset = (preset: Equipment) => {
    update({ equipment: { ...preset, id: e.id } })
    setPresetNotice('已套用设备「' + preset.name + '」')
  }
  const saveChemicalPreset = (c: Chemical) => {
    if (!c.name.trim()) {
      setPresetNotice('请先填写工作液名称再存为预设')
      return
    }
    const existing = chemicalPresets.find((x) => x.name === c.name.trim() && x.lot === c.lot.trim())
    const preset: Chemical = { ...c, id: existing?.id ?? uid(), name: c.name.trim() }
    try {
      j.put('chemical_preset', preset, preset.id)
      setPresetTick((n) => n + 1)
      setPresetNotice('已将「' + preset.name + '」存为常用药液')
    } catch {
      setPresetNotice('预设保存失败')
    }
  }
  const applyChemicalPreset = (targetId: string, preset: Chemical) => {
    update({
      chemicals: input.chemicals.map((a) =>
        a.id === targetId
          ? {
              ...preset,
              id: a.id,
              name: a.name.trim() || preset.name,
            }
          : a,
      ),
    })
    setPresetNotice('已套用药液「' + preset.name + '」')
  }
  const update = (patch: Partial<Snapshot>) => {
    const next = { ...input, ...patch, id: uid() }
    latestInput.current = next
    dirtySetup.current = true
    SS(undefined)
    A('')
    U(next)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null
      try {
        j.put('setup', latestInput.current, roll.id)
        dirtySetup.current = false
        E('')
      } catch {
        E('记录尚未保存，请检查本机空间')
      }
    }, 300)
  }
  const changeGoal = (patch: Partial<typeof g>) => update({ goal: { ...g, ...patch } })
  const save = () => flushSetup(latestInput.current)
  function review(d: PlanDraft) {
    const record = { input: save(), draft: d, id: d.plan_draft_id + '-' + d.revision }
    try {
      if (!j.read('review', record.id)) j.put('review', record, record.id)
    } catch {
      E('审阅记录未写入，请检查存储后重试')
      return
    }
    props.review(record)
  }
  function manual(r: Recipe) {
    try {
      review(
        draft(input, localProposal(input, r), {
          planner_session_id: uid(),
          provider_profile_id: null,
          model_id: null,
        }),
      )
    } catch {
      E('无法建立草稿，请检查目标和配方。')
    }
  }
  const previous = session?.drafts.at(-1)
  async function ask() {
    const { profile, report } = provider ?? {}
    if (!profile || !report) return
    const c = (ctrl.current = new AbortController())
    E('')
    B(true)
    try {
      const context = save()
      const response = await plan({
        profile,
        report,
        input: context,
        catalog,
        signal: c.signal,
        onUpdate: SS,
        previous,
        answer: answer ? (session?.questions ?? []).join(' ') + ' ' + answer : undefined,
      })
      if (ctrl.current !== c) return
      SS(response)
      const task: Task = { input: context, id: roll.id, session: response }
      j.atomic(() => {
        j.put('task', task, roll.id)
        for (const d of response.drafts) {
          const id = d.plan_draft_id + '-' + d.revision
          if (!j.read('review', id)) j.put('review', { id, input: context, draft: d }, id)
        }
      })
      setReviewTick((n) => n + 1)
      A('')
    } catch {
      E('规划未完成，请检查能力检测结果、网络和存储。')
    } finally {
      B(false)
    }
  }
  const enabled =
    provider?.profile &&
    provider.report?.tool_roundtrip === 'passed' &&
    provider.report.application_validation === 'passed' &&
    provider.report.connection === 'passed'
  const task = (
    <>
      {session && (
        <View style={s.box}>
          <Text style={s.head}>
            {
              {
                running: '正在查证',
                waiting: '需要补充',
                done: '查证结束',
                failed: '规划中断',
                cancelled: '已取消',
              }[session.status]
            }
          </Text>
          {session.activity.map((x, i) => (
            <Body key={i} muted>
              {x.ok ? '✓' : '×'} {x.label}　{x.resource_ids.join(' · ')}　{x.ms} ms
            </Body>
          ))}
          <Body muted>
            {session.reason}　{session.usage.turns} 轮 · {session.usage.tools} 次工具 ·{' '}
            {session.usage.actualTokens ?? '未知'} token · 费用未知
          </Body>
          {session.questions.map((x, i) => (
            <Body key={i}>{x}</Body>
          ))}
          {!busy && previous && (
            <>
              <Body>{previous.proposal.explanation}</Body>
              {previous.input_snapshot_hash === inputHash ? (
                <Btn
                  label={'查看提案 · ' + statuses[previous.review_state]}
                  action={() => review(previous)}
                />
              ) : (
                <Body muted>输入已更新，请重新规划。</Body>
              )}
            </>
          )}
        </View>
      )}
      {busy && <Btn label="取消本次规划" action={() => ctrl.current?.abort()} />}
    </>
  )
  const last = useMemo(
    () => reviews.find((x) => x.input.rolls[0].id === roll.id && x.draft.input_snapshot_hash === inputHash),
    [reviews, roll.id, inputHash],
  )
  if (busy) return <Page title="本卷查证">{task}</Page>
  const equipBadge = primaryRecipe
    ? equipIssues.length
      ? '缺 ' + equipIssues.length + ' 项'
      : '已就绪'
    : e.name.trim()
      ? undefined
      : '待填'
  const equipTone = primaryRecipe ? (equipIssues.length ? 'warn' : 'ok') : 'muted'
  const footer = primaryRecipe ? (
    <View style={{ gap: 8 }}>
      {blockingIssues.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => jumpToIssue(blockingIssues[0].field_path)}
          style={[
            s.spread,
            { backgroundColor: '#fbe7df', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
          ]}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: C.accent, flex: 1 }} numberOfLines={2}>
            还差 {blockingIssues.length} 项：{blockingIssues[0].message}
          </Text>
          <Text style={{ fontSize: 13, fontWeight: '700', color: C.accent }}>去补齐 ↓</Text>
        </Pressable>
      ) : (
        <Body css={{ color: C.green, fontSize: 14 }}>
          ✓ {primaryRecipe.title} 条件已就绪，可进入审阅并开始计时
        </Body>
      )}
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Btn
            label={blockingIssues.length ? '查看审阅缺项' : '审阅并准备冲洗'}
            muted={blockingIssues.length > 0}
            action={() => manual(primaryRecipe)}
          />
        </View>
      </View>
    </View>
  ) : undefined
  return (
    <Page
      scrollRef={scroll}
      title="准备冲洗"
      footer={footer}
      back={() => {
        save()
        props.back()
      }}
      right={
        <Btn
          label="编辑"
          muted
          small
          action={() => {
            save()
            props.edit()
          }}
        />
      }
    >
      <RollInfo r={roll} />
      {roll.articleId && (
        <Pressable
          onPress={() => {
            save()
            props.open(roll.articleId)
          }}
        >
          <Text style={{ fontSize: 15, color: C.accent }}>查看关联资料与出处 ↗</Text>
        </Pressable>
      )}
      {other.length > 0 && (
        <Fold title={'同罐胶卷 · ' + input.rolls.length}>
          {other.map((r) => {
            const yes = input.rolls.some((a) => a.id === r.id)
            return (
              <Btn
                key={r.id}
                muted={!yes}
                label={(yes ? '✓ ' : '＋ ') + r.name}
                action={() =>
                  update({
                    rolls: yes ? input.rolls.filter((a) => a.id !== r.id) : [...input.rolls, authorized(r)],
                  })
                }
              />
            )
          })}
          <Body muted>按相同版本、幅面、批次和拍摄条件核对，用液量按整罐填写。</Body>
        </Fold>
      )}
      <View onLayout={(ev) => (sectionY.current.goal = ev.nativeEvent.layout.y)} style={s.stack}>
        <H>1 · 本次目标与实验配方</H>
        <Choice
          value={g.process}
          options={['标准冲洗', '推或拉', '负片正冲', '交叉冲洗', '黑白反转', '自定义实验']}
          change={(process) => changeGoal({ process })}
        />
        <Fold
          title={'目标细节 · ' + g.process}
          open={openGoalDetail}
          onToggle={setOpenGoalDetail}
          badge={goalIssues.length ? '待核对' : undefined}
          badgeTone={goalIssues.length ? 'warn' : 'muted'}
        >
          <Field label="工艺目标" value={g.process} change={(process) => changeGoal({ process })} />
          <Choice
            options={['未知', '实体正片', '负片']}
            value={g.polarity}
            change={(polarity) => changeGoal({ polarity })}
          />
          <Choice
            options={['未知', '黑白', '彩色']}
            value={g.color}
            change={(color) => changeGoal({ color })}
          />
          <Field label="取舍偏好" value={g.priority} change={(priority) => changeGoal({ priority })} />
        </Fold>
      </View>
      <View onLayout={(ev) => (sectionY.current.recipes = ev.nativeEvent.layout.y)} style={s.stack}>
        <Body muted>资料库的工艺研究条目均不可直接执行。选入自己的完整实验版本后，即可补齐设备药液并开始计时。</Body>
        {all.map((r) => {
          const chosen = input.recipes.some((x) => x.id === r.id)
          const issues = chosen ? applicability(input, r) : []
          const blockers = issues.filter((x) => x.severity === 'error' || x.severity === 'needs_input')
          return (
            <View style={s.box} key={r.id}>
              <View style={s.spread}>
                <Text style={[s.head, { flex: 1 }]}>
                  {r.title} · v{r.version}
                </Text>
                {chosen && (
                  <Text style={[s.meta, { color: blockers.length ? C.accent : C.green }]}>
                    {blockers.length ? '缺 ' + blockers.length + ' 项' : '已就绪'}
                  </Text>
                )}
              </View>
              <Body muted>
                {r.material} · {r.goal} · {r.author}
              </Body>
              {chosen &&
                issues.map((x, i) => (
                  <Pressable key={i} onPress={() => jumpToIssue(x.field_path)}>
                    <Body css={{ color: x.severity === 'warning' ? C.hint : C.accent, fontSize: 14 }}>
                      {x.message}
                    </Body>
                  </Pressable>
                ))}
              <Btn
                label={chosen ? '已选入本次，点此移除' : '选入本次'}
                muted={chosen}
                action={() =>
                  update(
                    chosen ? { recipes: input.recipes.filter((x) => x.id !== r.id) } : withRecipe(input, r),
                  )
                }
              />
              <View style={s.row}>
                <Btn small muted label="另存修订" action={() => props.recipe(save(), r)} />
                {chosen && <Btn small label="手动审阅" action={() => manual(r)} />}
              </View>
            </View>
          )
        })}
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Btn label="＋ 录入完整配方" action={() => props.recipe(save())} />
          </View>
          <Btn
            muted
            small
            label="预设库"
            action={() => {
              save()
              props.presets()
            }}
          />
        </View>
      </View>
      <View onLayout={(ev) => (sectionY.current.equip = ev.nativeEvent.layout.y)} style={s.stack}>
        <H>2 · 设备与工作液</H>
        {!!presetNotice && <Body css={{ color: C.green }}>{presetNotice}</Body>}
        <Fold
          title={'设备与药液 · ' + (e.name || '待记录')}
          open={openEquip}
          onToggle={setOpenEquip}
          badge={equipBadge}
          badgeTone={equipTone}
        >
          {equipmentPresets.length > 0 && (
            <View style={{ gap: 6 }}>
              <Text style={s.meta}>从常用设备一键套用</Text>
              <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
                {equipmentPresets.map((preset) => (
                  <Pressable
                    key={preset.id}
                    testID={'preset-eq-' + preset.id}
                    accessibilityRole="button"
                    onPress={() => applyEquipmentPreset(preset)}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 8,
                      borderRadius: 9,
                      backgroundColor: C.muted,
                      minHeight: 40,
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: C.ink }}>{preset.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          <Field
            label="设备名称"
            hint="如 Paterson 双卷罐"
            value={e.name}
            change={(name) => update({ equipment: { ...e, name } })}
          />
          <Choice
            options={methods}
            value={e.method}
            change={(method) => update({ equipment: { ...e, method } })}
          />
          <Volume
            label="最低用液量（ml）"
            value={e.minimum_ml}
            change={(v) => update({ equipment: { ...e, minimum_ml: v } })}
          />
          <Volume
            label="罐容量（ml）"
            value={e.capacity_ml}
            change={(v) => update({ equipment: { ...e, capacity_ml: v } })}
          />
          <Field
            label="温控和测量条件"
            hint="如 室温水浴 / 探针测液温"
            value={e.control}
            change={(control) => update({ equipment: { ...e, control } })}
          />
          <Btn muted small label="存为常用设备预设" action={saveEquipmentPreset} />
          {input.chemicals.map((c, i) => {
            const change = (p: Partial<Chemical>) =>
              update({ chemicals: input.chemicals.map((a) => (a.id === c.id ? { ...a, ...p } : a)) })
            return (
              <View style={[s.box, { backgroundColor: '#f2f1ec' }]} key={c.id}>
                <View style={s.spread}>
                  <H>工作液 {i + 1}</H>
                  <Btn muted small label="存为常用" action={() => saveChemicalPreset(c)} />
                </View>
                {chemicalPresets.length > 0 && (
                  <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
                    {chemicalPresets.map((preset) => (
                      <Pressable
                        key={preset.id}
                        accessibilityRole="button"
                        onPress={() => applyChemicalPreset(c.id, preset)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 7,
                          borderRadius: 8,
                          backgroundColor: C.paper,
                          borderWidth: 1,
                          borderColor: C.line,
                          minHeight: 38,
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>
                          套用 {preset.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {Object.entries({
                  name: '工作液名称',
                  lot: '套药版本及批次',
                  dilution: '稀释方式（填原液、即用、水或数字＋数字，原液份数在前）',
                  prepared: '配制时间',
                  opened: '开封时间',
                  history: '已处理用量、复用史与状态',
                }).map(([k, label]) => (
                  <Field
                    key={k}
                    label={label}
                    value={String(c[k as keyof Chemical] ?? '')}
                    change={(v) => change({ [k]: v })}
                  />
                ))}
                <Volume label="本次用量（ml）" value={c.volume_ml} change={(v) => change({ volume_ml: v })} />
                <Btn
                  label="从本次移除"
                  muted
                  action={() => update({ chemicals: input.chemicals.filter((a) => a.id !== c.id) })}
                />
              </View>
            )
          })}
          <Btn
            muted
            label="＋ 添加药液批次"
            action={() => update({ chemicals: [...input.chemicals, emptyBath()] })}
          />
        </Fold>
      </View>
      <H>3 · 辅助查证与空罐演练</H>
      {task}
      {enabled ? (
        <>
          <Body muted>
            将向 {provider.profile!.base_url}{' '}
            发送当前卷和拍摄条件、上面选定的设备与药液、勾选的实验版本和所需摘录。照片与私人备注留在本地。仅查本地资料。
          </Body>
          {session && <Field label="补充或修订要求" value={answer} change={A} />}
          <Btn label={session ? '授权并继续查证' : '授权本次查证'} action={ask} />
        </>
      ) : (
        <View style={s.box}>
          <Text style={[s.body, { fontWeight: '700' }]}>AI 查证（可选）</Text>
          <Body muted>离线可直接使用上面的实验配方。如需模型辅助核对出处和稀释计算，可配置个人服务。</Body>
          <Btn
            label="设置模型服务"
            muted
            action={() => {
              save()
              props.settings()
            }}
          />
        </View>
      )}
      {!!error && <Body>{error}</Body>}
      {last && <Btn muted label="恢复上次审阅" action={() => props.review(last)} />}
      <View style={s.box}>
        <Text style={[s.body, { fontWeight: '700' }]}>先试一遍 · 空罐演练</Text>
        <Body muted>不装片、不加液，仅演练语音提示与进排液确认顺序。</Body>
        {!dry ? (
          <Btn muted label="查看空罐演练" action={() => D(true)} />
        ) : (
          <>
            <Body>
              模拟进排液 · 注入完成起计 12 秒，开始排出时结束计时。第 4 秒提示轻转，四个动作都需手动或语音确认。
            </Body>
            <Btn label="选定空罐演练" action={() => props.start(drill(save()))} />
          </>
        )}
      </View>
    </Page>
  )
}
export function ReviewPage({
  record,
  journal: j,
  back,
  revise,
  start,
}: {
  record: Review
  journal: Journal
  back: () => void
  revise: (r?: Recipe) => void
  start: (p: RunPlan) => void
}) {
  const { input, draft: d } = record,
    p = d.proposal,
    r = input.recipes.find((x) => x.id === p.recipe_version_id)
  const [error, E] = useState('')
  function freeze() {
    try {
      const latest = j.all('review').find((x) => x.draft.plan_draft_id === d.plan_draft_id)!
      const current = j.read('setup', input.rolls[0].id)
      if (
        !current ||
        hash(current) !== hash(input) ||
        input.rolls.some((x) => j.read('roll', x.id)?.version !== x.version) ||
        hash(r) !== hash(r ? j.read('recipe', r.id) : undefined)
      )
        throw Error()
      start(select(current, d, latest.draft))
    } catch {
      E('卷、设备、药液或配方已变更，需返回重新审阅。')
    }
  }
  return (
    <Page
      title="审阅计划"
      back={back}
      footer={
        <>
          {!!error && <Body>{error}</Body>}
          <Btn
            label={d.review_state === 'ready_for_review' ? '选定计划，进入准备' : '返回补充条件'}
            action={d.review_state === 'ready_for_review' ? freeze : back}
          />
        </>
      }
    >
      <Text style={s.title}>{r?.title ?? '尚无完整方案'}</Text>
      <Text style={s.meta}>
        {statuses[d.review_state]}　/　修订 {d.revision}　/　{d.model_id ?? '手动选择'}
      </Text>
      <Body>{p.explanation}</Body>
      {d.validation_report.issues.map((x, i) => (
        <Body key={i} css={{ color: C.accent }}>
          {x.message}
        </Body>
      ))}
      {input.rolls.map((x) => (
        <RollInfo key={x.id} r={x} />
      ))}
      <View style={s.box}>
        <Text style={s.meta}>本次工艺目标</Text>
        <Body>
          工艺：{p.goal.process}　·　正负片：{p.goal.polarity}　·　色彩：{p.goal.color}
        </Body>
        <Body muted>取舍偏好：{p.goal.priority}</Body>
      </View>
      <Body muted>
        设备　{input.equipment?.name || '未知'}　{input.equipment?.method}　{input.equipment?.control}
        {input.equipment?.minimum_ml && input.equipment?.capacity_ml
          ? '　' + input.equipment.minimum_ml + '–' + input.equipment.capacity_ml + ' ml'
          : ''}
      </Body>
      {input.chemicals
        .filter((c) => p.chemical_batch_ids.includes(c.id))
        .map((c) => (
          <Body key={c.id}>
            {c.name} · {c.lot} · {c.dilution} · {c.volume_ml} ml{'\n'}配制 {c.prepared || '未知'}　开封{' '}
            {c.opened || '未知'}　使用史 {c.history || '未知'}
          </Body>
        ))}
      {p.candidate_recipe_versions.map((c, i) => (
        <Body key={i}>
          {[
            input.recipes.find((x) => x.id === c.recipe_version_id)?.title,
            ...c.matches,
            ...c.mismatches,
            ...c.limitations,
          ].join(' · ')}
        </Body>
      ))}
      {p.known_facts.length > 0 && (
        <Fold title="模型引用的事实">
          {p.known_facts.map((f, i) => (
            <Body key={i}>
              {f.field_path} ·{' '}
              {f.assertion_ids
                .map((id) => input.assertions.find((a) => a.id === id)?.locator ?? '未核实')
                .join('，') || '本次输入'}
            </Body>
          ))}
        </Fold>
      )}
      {p.tradeoffs.map((t, i) => (
        <Body key={i}>{t}</Body>
      ))}
      {p.calculations.map((x, i) => (
        <Body key={i}>
          原液 {x.parts} 份加水 {x.water_parts} 份，共 {x.total_ml} ml，用原液 {x.output_ml} ml
        </Body>
      ))}
      {p.proposed_changes.map((x, i) => (
        <Body key={i}>
          未应用　{x.original_value} → {x.proposed_value} {x.unit}　{x.reason}
        </Body>
      ))}
      {r && (
        <>
          <H>用户实验 · v{r.version}</H>
          <Body>
            各浴时间、温度、操作和提示均由 {r.author} 设定。{r.provenance}，效果未经证实。
          </Body>
          <Body>{r.coverage}</Body>
          <Steps steps={r.steps} />
        </>
      )}
      <Fold title="本卷背景资料与定位">
        {input.assertions.map((a) => (
          <View key={a.id}>
            <Body>{a.excerpt}</Body>
            <Body muted>{[a.source_id, a.version, a.locator, a.conditions, a.status].join(' · ')}</Body>
          </View>
        ))}
      </Fold>
      <Btn label="编辑为新的实验版本" muted action={() => revise(r)} />
    </Page>
  )
}
