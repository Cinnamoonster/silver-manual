import React, { useMemo, useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { type Chemical, type Equipment, uid } from '../domain'
import {
  createKitLedgerEntry,
  incrementKitRollCount,
  KIT_PROCESS_LABELS,
  kitStatusSummary,
  resetKitLedger,
  type KitLedgerEntry,
  type KitProcessTag,
} from '../kitLedger'
import { type Journal } from '../storage'
import { Body, Btn, C, Choice, Field, Fold, H, Page, style as s } from './kit'
import { methods } from './Recipe'
import { Steps } from './Records'

type Tab = 'recipes' | 'equipment' | 'chemicals'

const blankEquipment = (): Equipment => ({
  id: uid(),
  name: '',
  method: '手动倒置',
  minimum_ml: null,
  capacity_ml: null,
  control: '',
})

const blankChemical = (): Chemical => ({
  id: uid(),
  name: '',
  lot: '',
  dilution: '',
  prepared: '',
  opened: '',
  history: '',
  volume_ml: null,
})

function NumField({
  label,
  value,
  hint,
  change,
}: {
  label: string
  value: number | null
  hint?: string
  change: (n: number | null) => void
}) {
  const [text, setText] = useState(String(value ?? ''))
  return (
    <Field
      label={label}
      hint={hint}
      keyboard="decimal-pad"
      value={text}
      change={(v) => {
        setText(v)
        const t = v.trim()
        change(/^\d+(\.\d+)?$/.test(t) && Number(t) > 0 ? Number(t) : null)
      }}
    />
  )
}

export function Presets({ journal: j, back }: { journal: Journal; back: () => void }) {
  const [tab, setTab] = useState<Tab>('recipes')
  const [tick, bump] = useState(0)
  const [query, setQuery] = useState('')
  const [editingEq, setEditingEq] = useState<Equipment | null>(null)
  const [editingChem, setEditingChem] = useState<Chemical | null>(null)
  const [newKitName, setNewKitName] = useState('')
  const [newKitTag, setNewKitTag] = useState<KitProcessTag>('c41')
  const [newKitCap, setNewKitCap] = useState('12')
  const [addingKit, setAddingKit] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string>('')
  const [notice, setNotice] = useState('')

  const recipes = useMemo(() => j.all('recipe'), [j, tick])
  const equipmentList = useMemo(() => j.all('equipment_preset'), [j, tick])
  const chemicalList = useMemo(() => j.all('chemical_preset'), [j, tick])
  const kits = useMemo(() => j.all('kit_ledger'), [j, tick])

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return recipes
    return recipes.filter((r) =>
      [r.title, r.material, r.goal, r.author, r.method, ...r.steps.map((x) => x.bath)].some((x) =>
        x.toLowerCase().includes(q),
      ),
    )
  }, [recipes, query])

  function saveEquipment() {
    if (!editingEq) return
    if (!editingEq.name.trim()) {
      setNotice('请填写设备名称')
      return
    }
    try {
      j.put('equipment_preset', { ...editingEq, name: editingEq.name.trim() }, editingEq.id)
      setEditingEq(null)
      setNotice('已保存常用设备预设')
      bump((n) => n + 1)
    } catch {
      setNotice('预设未保存，请检查本机存储')
    }
  }

  function saveChemical() {
    if (!editingChem) return
    if (!editingChem.name.trim()) {
      setNotice('请填写工作液名称')
      return
    }
    try {
      j.put('chemical_preset', { ...editingChem, name: editingChem.name.trim() }, editingChem.id)
      setEditingChem(null)
      setNotice('已保存常用药液预设')
      bump((n) => n + 1)
    } catch {
      setNotice('预设未保存，请检查本机存储')
    }
  }

  function saveNewKit() {
    try {
      const cap = /^\d+$/.test(newKitCap.trim()) ? Number(newKitCap.trim()) : 12
      const entry = createKitLedgerEntry({
        name: newKitName,
        processTag: newKitTag,
        capacityRolls: cap,
      })
      j.put('kit_ledger', entry, entry.id)
      setNewKitName('')
      setAddingKit(false)
      setNotice('已新增暗房套药瓶「' + entry.name + '」')
      bump((n) => n + 1)
    } catch {
      setNotice('套药瓶保存失败')
    }
  }

  function updateKit(next: KitLedgerEntry, msg: string) {
    try {
      j.put('kit_ledger', next, next.id)
      setNotice(msg)
      bump((n) => n + 1)
    } catch {
      setNotice('套药更新失败')
    }
  }

  function removePreset(kind: 'equipment_preset' | 'chemical_preset' | 'kit_ledger', id: string) {
    try {
      j.remove(kind, id)
      setConfirmDelete('')
      setNotice('已移除预设')
      bump((n) => n + 1)
    } catch {
      setNotice('移除未完成')
    }
  }

  const tabs: [Tab, string][] = [
    ['recipes', '我的配方 ' + recipes.length],
    ['equipment', '常用设备 ' + equipmentList.length],
    ['chemicals', '常用药液 ' + (chemicalList.length + kits.length)],
  ]

  return (
    <Page title="配方与预设库" back={back}>
      <View style={[s.row, { gap: 6 }]}>
        {tabs.map(([key, label]) => {
          const active = tab === key
          return (
            <Pressable
              key={key}
              testID={'presets-tab-' + key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setTab(key)
                setNotice('')
                setConfirmDelete('')
              }}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? C.ink : C.muted,
                paddingHorizontal: 6,
              }}
            >
              <Text
                style={{ fontSize: 13, fontWeight: '700', color: active ? C.paper : C.ink }}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {!!notice && <Body css={{ color: C.green }}>{notice}</Body>}

      {tab === 'recipes' && (
        <>
          <Body muted>所有实验配方按独立修订保存，不可覆盖。新建或修订请从具体一卷的准备页进入。</Body>
          {recipes.length > 0 && (
            <Field label="筛选配方" hint="按名称、胶片、工艺或药液搜索" value={query} change={setQuery} />
          )}
          {!filteredRecipes.length && (
            <Body muted>{recipes.length ? '未找到匹配的配方。' : '还没有录入实验配方。'}</Body>
          )}
          {filteredRecipes.map((r) => (
            <View key={r.id} style={s.box}>
              <Text style={s.head}>
                {r.title} · v{r.version}
              </Text>
              <Body muted>
                {r.material} · {r.goal} · {r.method} · {r.author}
              </Body>
              <Body muted>{r.coverage}</Body>
              <Fold title={'查看各浴步骤 · ' + r.steps.length + ' 浴'}>
                <Steps steps={r.steps} />
              </Fold>
            </View>
          ))}
        </>
      )}

      {tab === 'equipment' && (
        <>
          <Body muted>保存常用显影罐、温控与容量，准备冲洗时可一键套用，避免每次重复填写。</Body>
          {editingEq ? (
            <View style={s.box}>
              <H>编辑设备预设</H>
              <Field
                label="设备名称"
                hint="如 Paterson 双卷罐"
                value={editingEq.name}
                change={(name) => setEditingEq({ ...editingEq, name })}
              />
              <Body>搅拌方式</Body>
              <Choice
                options={methods}
                value={editingEq.method}
                change={(method) => setEditingEq({ ...editingEq, method })}
              />
              <NumField
                label="最低用液量（ml）"
                hint="如 290"
                value={editingEq.minimum_ml}
                change={(minimum_ml) => setEditingEq({ ...editingEq, minimum_ml })}
              />
              <NumField
                label="罐容量（ml）"
                hint="如 600"
                value={editingEq.capacity_ml}
                change={(capacity_ml) => setEditingEq({ ...editingEq, capacity_ml })}
              />
              <Field
                label="温控和测量条件"
                hint="如 恒温水浴 / 探针测液温"
                value={editingEq.control}
                change={(control) => setEditingEq({ ...editingEq, control })}
              />
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Btn label="保存设备预设" action={saveEquipment} />
                </View>
                <Btn muted label="取消" action={() => setEditingEq(null)} />
              </View>
            </View>
          ) : (
            <Btn label="＋ 新建常用设备" action={() => setEditingEq(blankEquipment())} />
          )}
          {!equipmentList.length && !editingEq && <Body muted>暂无常用设备预设。</Body>}
          {equipmentList.map((eq) => (
            <View key={eq.id} style={s.box}>
              <Text style={s.head}>{eq.name}</Text>
              <Body muted>
                {[
                  eq.method,
                  eq.minimum_ml && eq.capacity_ml ? eq.minimum_ml + '–' + eq.capacity_ml + ' ml' : '',
                  eq.control,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Body>
              <View style={s.row}>
                <Btn small muted label="编辑" action={() => setEditingEq(eq)} />
                {confirmDelete === eq.id ? (
                  <>
                    <Btn small label="确认移除" action={() => removePreset('equipment_preset', eq.id)} />
                    <Btn small muted label="取消" action={() => setConfirmDelete('')} />
                  </>
                ) : (
                  <Btn small muted label="移除" action={() => setConfirmDelete(eq.id)} />
                )}
              </View>
            </View>
          ))}
        </>
      )}

      {tab === 'chemicals' && (
        <>
          <H>暗房套药寿命记账</H>
          <Body muted>记录正在使用的 C-41 / E-6 / ECN-2 套药瓶或黑白复用液，在工艺手稿绑定后每次冲完自动 +1 卷。</Body>
          {addingKit ? (
            <View style={s.box}>
              <Field
                label="套药瓶名称"
                hint="如 Bellini C-41 1L 套药"
                value={newKitName}
                change={setNewKitName}
              />
              <Choice
                value={KIT_PROCESS_LABELS[newKitTag]}
                options={(Object.keys(KIT_PROCESS_LABELS) as KitProcessTag[]).map((k) => KIT_PROCESS_LABELS[k])}
                change={(label) => {
                  const found = (Object.keys(KIT_PROCESS_LABELS) as KitProcessTag[]).find(
                    (k) => KIT_PROCESS_LABELS[k] === label,
                  )
                  if (found) setNewKitTag(found)
                }}
              />
              <Field
                label="建议最多冲洗卷数"
                keyboard="numeric"
                value={newKitCap}
                change={setNewKitCap}
              />
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Btn label="保存套药瓶" action={saveNewKit} />
                </View>
                <Btn muted label="取消" action={() => setAddingKit(false)} />
              </View>
            </View>
          ) : (
            <Btn testID="add-kit-btn" label="＋ 新建套药寿命瓶" action={() => setAddingKit(true)} />
          )}
          {kits.map((kit) => {
            const info = kitStatusSummary(kit)
            return (
              <View key={kit.id} testID={'kit-card-' + kit.id} style={s.box}>
                <View style={s.spread}>
                  <Text style={s.head}>{kit.name}</Text>
                  <Text style={s.meta}>{KIT_PROCESS_LABELS[kit.processTag]}</Text>
                </View>
                <Body
                  css={{
                    color:
                      info.tone === 'danger' ? C.accent : info.tone === 'warn' ? '#8c5414' : C.green,
                    fontSize: 13.5,
                  }}
                >
                  {info.label}
                </Body>
                <Body muted>配制日期 {kit.preparedAt}</Body>
                <View style={s.row}>
                  <Btn
                    small
                    label="＋1 卷"
                    action={() =>
                      updateKit(incrementKitRollCount(kit, 1), `「${kit.name}」已记为 ${kit.rollsUsed + 1} 卷`)
                    }
                  />
                  <Btn
                    small
                    muted
                    label="新配归零"
                    action={() => updateKit(resetKitLedger(kit), `「${kit.name}」已重置为新配 0 卷`)}
                  />
                  <Btn small muted label="移除" action={() => removePreset('kit_ledger', kit.id)} />
                </View>
              </View>
            )
          })}
          <H>严格审阅用药液批次预设</H>
          <Body muted>记录常用显影液、停显与定影套药的批次、配比与配制日期，准备冲洗时一键套用。</Body>
          {editingChem ? (
            <View style={s.box}>
              <H>编辑药液预设</H>
              <Field
                label="工作液名称"
                hint="如 D-76 / 定影液"
                value={editingChem.name}
                change={(name) => setEditingChem({ ...editingChem, name })}
              />
              <Field
                label="套药版本及批次"
                hint="瓶身批号或配制编号"
                value={editingChem.lot}
                change={(lot) => setEditingChem({ ...editingChem, lot })}
              />
              <Field
                label="稀释方式"
                hint="原液、即用、水或数字＋数字（原液在前）"
                value={editingChem.dilution}
                change={(dilution) => setEditingChem({ ...editingChem, dilution })}
              />
              <Field
                label="配制时间"
                hint="如 2026-12-01"
                value={editingChem.prepared}
                change={(prepared) => setEditingChem({ ...editingChem, prepared })}
              />
              <Field
                label="开封时间"
                hint="如 2026-11-20"
                value={editingChem.opened}
                change={(opened) => setEditingChem({ ...editingChem, opened })}
              />
              <Field
                label="已处理用量、复用史与状态"
                hint="如 一次性使用 / 已冲 3 卷"
                value={editingChem.history}
                change={(history) => setEditingChem({ ...editingChem, history })}
              />
              <NumField
                label="常用用量（ml，选填）"
                hint="如 500"
                value={editingChem.volume_ml}
                change={(volume_ml) => setEditingChem({ ...editingChem, volume_ml })}
              />
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Btn label="保存药液预设" action={saveChemical} />
                </View>
                <Btn muted label="取消" action={() => setEditingChem(null)} />
              </View>
            </View>
          ) : (
            <Btn label="＋ 新建常用药液" action={() => setEditingChem(blankChemical())} />
          )}
          {!chemicalList.length && !editingChem && <Body muted>暂无常用药液预设。</Body>}
          {chemicalList.map((c) => (
            <View key={c.id} style={s.box}>
              <Text style={s.head}>{c.name}</Text>
              <Body muted>
                {[c.lot, c.dilution, c.volume_ml ? c.volume_ml + ' ml' : ''].filter(Boolean).join(' · ') ||
                  '批次待补'}
              </Body>
              {(!!c.prepared || !!c.history) && (
                <Body muted>{[c.prepared && '配制 ' + c.prepared, c.history].filter(Boolean).join(' · ')}</Body>
              )}
              <View style={s.row}>
                <Btn small muted label="编辑" action={() => setEditingChem(c)} />
                {confirmDelete === c.id ? (
                  <>
                    <Btn small label="确认移除" action={() => removePreset('chemical_preset', c.id)} />
                    <Btn small muted label="取消" action={() => setConfirmDelete('')} />
                  </>
                ) : (
                  <Btn small muted label="移除" action={() => setConfirmDelete(c.id)} />
                )}
              </View>
            </View>
          ))}
        </>
      )}
    </Page>
  )
}
