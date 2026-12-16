import React, { useMemo, useState } from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import { ChevronRight, Settings2, SlidersHorizontal } from 'lucide-react-native'
import { type Roll, uid, type Step } from '../domain'
import { type Journal, type Outcome } from '../storage'
import { summarize, type RunSession } from '../runtime'
import { C, Body, H, Page, Fold, Btn, IconBtn, Field, Choice, Photo, style as s } from './kit'
import { Memo } from './Objects'
import type { Article } from '../catalog'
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
export function EditRoll({
  article,
  roll,
  canDelete = false,
  back,
  save,
  saveOnly,
  remove,
}: {
  article?: Article
  roll?: Roll
  canDelete?: boolean
  back: () => void
  save: (r: Roll) => void
  saveOnly?: (r: Roll) => void
  remove?: (id: string) => void
}) {
  const process = article?.kind === 'process'
  const [name, N] = useState(roll?.name ?? (article && !process ? short(article.title) : ''))
  const [format, F] = useState(roll?.format ?? '')
  const [photo, P] = useState(roll?.photo ?? '')
  const [values, V] = useState<Record<string, string>>(
    roll?.fields ??
      (process ? { process: article.title } : article ? { candidates: short(article.title) } : {}),
  )
  const [error, E] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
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
      E('给这卷取一个便于辨认的名字')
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
        .filter(([k, v]) => v.trim())
        .map(([k, v]) => [k, v.trim()]),
    )
    return {
      name: name.trim(),
      format,
      fields: clean,
      photo,
      id: roll?.id ?? uid(),
      articleId: roll?.articleId ?? article?.id ?? '',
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
      {article && (
        <View style={s.row}>
          <Memo id={article.id} format={format} />
          <View style={{ flex: 1 }}>
            <Text style={s.head}>{process ? '工艺目标' : '参考条目'}</Text>
            <Body muted>{article.title}</Body>
          </View>
        </View>
      )}
      <Field label="卷名" value={name} change={N} hint="这卷拍了什么？" />
      <Body>幅面</Body>
      <Choice
        value={format || '未知'}
        options={['未知', '135', '120', '页片', '电影片', '其他']}
        change={(v) => F(v === '未知' ? '' : v)}
      />
      {field('ei', '实际拍摄 EI', '留空表示未知')}
      <Body muted>条目只作为线索。未确认的母卷、日期和感光度会保留未知。</Body>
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
  edit,
  prepare,
  resume,
  presets,
  settings,
  openArchive,
}: {
  journal: Journal
  edit: () => void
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
          <Btn label="＋ 新建" muted small action={edit} />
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
        <>
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            <Memo id="" format="" />
          </View>
          <H>记下手边这一卷</H>
          <Body muted>从材料条目建立记录，或先记一个卷名，之后再补充。</Body>
          <Btn label="新建胶卷" action={edit} />
          <Btn muted label="管理配方与常用预设" action={presets} />
        </>
      )}
      {!!rolls.length && !visible.length && <Body muted>该分组下暂无胶卷。</Body>}
      {visible.map((r) => {
        const history = runsByRoll.get(r.id) ?? []
        const isRunning = active?.plan.rolls.some((x) => x.id === r.id)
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
              style={[s.row, { gap: 15 }]}
            >
              <Memo id={r.articleId} format={r.format} />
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
  const runs = journal.all('run').filter((x) => x.status !== 'active')
  const realCount = runs.filter((x) => x.plan.kind !== 'drill').length
  const drillCount = runs.length - realCount
  const visible = runs.filter((x) =>
    filter === 'real' ? x.plan.kind !== 'drill' : filter === 'drill' ? x.plan.kind === 'drill' : true,
  )
  return (
    <Page
      title="冲后档案"
      right={
        <IconBtn action={settings} label="设置">
          <Settings2 color={C.ink} size={22} />
        </IconBtn>
      }
    >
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
        const out = journal.read('outcome', r.id)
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
                {isDrill ? '空罐演练' : r.status === 'aborted' ? '中止' : out ? '已归档' : '待补结果'}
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
  r,
  back,
  done,
}: {
  journal: Journal
  r: RunSession
  back: () => void
  done: () => void
}) {
  const [out, O] = useState<Outcome>(
    () => journal.read('outcome', r.id) ?? { id: r.id, notes: '', rating: '', observation: '', scans: [] },
  )
  const [error, E] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const save = () => {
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
      title="冲后记录"
      back={back}
      footer={
        <>
          {!!error && <Body css={{ color: C.accent }}>{error}</Body>}
          <Btn label="保存档案" action={save} />
        </>
      }
    >
      <Text style={s.title}>{r.plan.title}</Text>
      <Body muted>
        {r.status === 'aborted'
          ? '中止记录'
          : r.plan.kind === 'drill'
            ? '不含胶片与药液 · 空罐演练'
            : '用户实验'}
        　·　{new Date(r.plan.selected_at).toLocaleString()}
      </Body>
      {r.plan.rolls.map((x) => (
        <RollInfo key={x.id} r={x} />
      ))}
      <H>实际过程</H>
      {summarize(r).map((t, i) => (
        <Body key={i}>{t}</Body>
      ))}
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
