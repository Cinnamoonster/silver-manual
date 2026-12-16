import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ArrowRight, ArrowUpRight, ChevronLeft, FileText, Film, RotateCcw } from 'lucide-react-native'
import type { Article, Catalog, Summary } from '../catalog'
import { Body, C, Page, style as s } from './kit'
import { short } from './LibraryEntries'
import { Mailer } from './Mailer'
import { RollWindow } from './RollWindow'
import { Projection } from './Projection'

type Pair = { work: Article; interview: Summary }
export type Exhibit =
  | { key: 'mail'; anchor: Article; story?: Summary }
  | { key: 'roll'; anchor: Article; ilford: Summary; guide: Article; story?: Summary }
  | { key: 'cinema'; anchor: Article; works: [Pair, Pair]; initial?: string; story?: Summary }

export type ExhibitsProps = { exhibits: Exhibit[]; read: (item: Exhibit) => void }
type Open = (id: string) => void

// These are reading paths through existing entries. Nothing here adds records
// to search, identifies a roll, or changes the evidence available to the advisor.
export function exhibitsFor(catalog: Catalog) {
  const exhibits: Exhibit[] = []
  const archive = catalog.get('S005')
  if (archive?.kind === 'source') {
    exhibits.push({ key: 'mail', anchor: archive, story: catalog.get('story-02') ?? undefined })
  }

  const film = catalog.get('pdf-hp5')
  const ilford = film?.sources.find((s) => s.id === 'doc-hp5')
  const guide = catalog.get('S027')
  // The page references on the drawing belong to these two editions only.
  if (
    film &&
    ilford &&
    catalog.get(ilford.id)?.documents.some((d) => d.version?.includes('2018')) &&
    guide?.documents.some((d) => d.version?.includes('2005') && d.pages >= 55)
  ) {
    exhibits.push({
      key: 'roll',
      anchor: film,
      ilford,
      guide,
      story: catalog.get('story-10') ?? undefined,
    })
  }

  const reversal = catalog.get('F011')
  const pair = (id: string, sourceId: string) => {
    if (!reversal?.related.some((r) => r.kind === 'work' && r.id === id)) return
    const work = catalog.get(id)
    const interview = work?.sources.find((s) => s.id === sourceId)
    return work && interview ? { work, interview } : undefined
  }
  const party = pair('W001', 'S047'),
    lisbon = pair('W002', 'S048')
  if (reversal && party && lisbon)
    exhibits.push({
      key: 'cinema',
      anchor: reversal,
      works: [party, lisbon],
      story: catalog.get('story-03') ?? undefined,
    })
  return exhibits
}

const headings = {
  mail: '拍完第 20 张，\n把胶卷装进黄信封',
  roll: 'HP5 Plus 片边的 19，\n代表能拍 19 张吗？',
  cinema: '《亢奋》的派对和\n《可怜的东西》的里斯本',
}
const tabs = { mail: '信封', roll: '画幅', cinema: '银幕' }
const paper = { mail: '#e8e3d8', roll: '#122321', cinema: '#222325' }

export function ExhibitShelf({ exhibits, read }: ExhibitsProps) {
  const [index, set] = useState(0)
  const selected = exhibits[index] ?? exhibits[0]
  if (!selected) return null
  const { key } = selected
  return (
    <View style={[s.divider, { paddingTop: 12, paddingBottom: 14, gap: 6 }]}>
      <View style={[s.spread, { gap: 4, flexWrap: 'wrap' }]}>
        <Text accessibilityRole="header" style={[s.head, { fontSize: 21 }]}>
          打开胶卷盒
        </Text>
        <View style={s.row}>
          {exhibits.map(({ key: id }, i) => (
            <Pressable
              key={id}
              testID={'library-story-' + id}
              accessibilityRole="tab"
              accessibilityState={{ selected: id === key }}
              onPress={() => set(i)}
              style={{ minWidth: 40, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}
            >
              <Text
                style={{
                  color: id === key ? C.accent : C.hint,
                  fontWeight: id === key ? '700' : '500',
                  fontSize: 15,
                }}
              >
                {tabs[id]}
              </Text>
              {id === key && (
                <View
                  style={{
                    width: 14,
                    height: 2,
                    backgroundColor: C.accent,
                    position: 'absolute',
                    bottom: 3,
                  }}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable
        testID="library-story-open"
        accessibilityRole="button"
        accessibilityLabel={headings[key].replace('\n', '')}
        onPress={() => read(selected)}
        style={({ pressed }) => [s.row, { gap: 14, opacity: pressed ? 0.74 : 1 }]}
      >
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: '32%',
            maxWidth: 112,
            height: 88,
            borderRadius: 5,
            overflow: 'hidden',
            backgroundColor: paper[key],
          }}
        >
          {key === 'mail' ? (
            <Mailer stage={2} onAdvance={() => {}} compact />
          ) : key === 'roll' ? (
            <RollWindow format="6×6" compact />
          ) : (
            <Projection second={false} compact />
          )}
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text
            style={[s.body, { fontWeight: '700', fontSize: 16, lineHeight: 23, letterSpacing: -0.4 }]}
          >
            {headings[key]}
          </Text>
          <View style={[s.row, { gap: 4 }]}>
            <Text style={[s.meta, { flexShrink: 1, letterSpacing: 0 }]}>
              {key === 'mail' ? 'Kodachrome 25' : key === 'roll' ? '120 卷片' : 'Ektachrome 100D'}
            </Text>
            <ArrowUpRight size={15} color={C.hint} />
          </View>
        </View>
      </Pressable>
    </View>
  )
}

export function ExhibitLink({
  exhibit,
  read,
  work,
}: {
  exhibit: Exhibit
  read: ExhibitsProps['read']
  work?: string
}) {
  return (
    <Pressable
      testID={'library-story-from-' + exhibit.key}
      accessibilityRole="button"
      onPress={() => read(exhibit.key === 'cinema' ? { ...exhibit, initial: work } : exhibit)}
      style={({ pressed }) => [
        s.row,
        {
          minHeight: 56,
          paddingVertical: 10,
          paddingHorizontal: 12,
          backgroundColor: pressed ? '#dbdfd4' : '#edf0e6',
          borderRadius: 7,
        },
      ]}
    >
      <Film size={18} color={C.green} />
      <Text style={{ flex: 1, lineHeight: 22, fontSize: 15, fontWeight: '600', color: C.green }}>
        {headings[exhibit.key].replace('\n', '')}
      </Text>
      <ArrowUpRight size={18} color={C.green} />
    </Pressable>
  )
}

function Reference({ item, open, locator }: { item: Summary; open: Open; locator?: string }) {
  const subject = item.kind === 'source'
  return (
    <Pressable
      testID={'library-story-link-' + item.id}
      accessibilityRole="button"
      onPress={() => open(item.id)}
      style={({ pressed }) => [
        s.row,
        s.divider,
        { minHeight: 51, paddingVertical: 10, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      {subject ? <FileText color={C.hint} size={16} /> : <Film color={C.green} size={17} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontWeight: '600', fontSize: subject ? 14 : 16, lineHeight: 21, color: C.green }}>
          {item.kind === 'film' ? short(item.title) : item.title}
        </Text>
        {!!locator && <Text style={[s.meta, { lineHeight: 18 }]}>{locator}</Text>}
      </View>
      <ArrowUpRight color={C.green} size={17} />
    </Pressable>
  )
}

// Captions describe the original illustration. Source: the carton and the
// two faces of dekuNukem's mailer, cited in docs/film-stories.md, §02.
function Post({ archive, story, open }: { archive: Article; story?: Summary; open: Open }) {
  const [stage, set] = useState<0 | 1 | 2 | 3>(0)
  const next = () => set(([1, 2, 3, 0] as const)[stage])
  const action = ['开盒取信', '展开信封', '翻到背面', '装回纸盒'][stage]
  return (
    <>
      <View style={{ backgroundColor: paper.mail, borderRadius: 9, overflow: 'hidden' }}>
        <Mailer stage={stage} onAdvance={next} />
        <View style={[s.spread, { paddingHorizontal: 12, paddingBottom: 10 }]}>
          <View style={[s.row, { gap: 6 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="上一步"
              disabled={!stage}
              accessibilityState={{ disabled: !stage }}
              onPress={() => set(([0, 0, 1, 2] as const)[stage])}
              style={{ width: 38, height: 44, justifyContent: 'center', alignItems: 'center' }}
            >
              <ChevronLeft color={stage ? C.ink : '#a9a69f'} size={20} />
            </Pressable>
            <Text testID="library-mail-step" style={[s.meta, { fontVariant: ['tabular-nums'] }]}>
              0{stage + 1} / 04
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action}
            testID="library-mail-next"
            onPress={next}
            style={({ pressed }) => [
              s.row,
              {
                backgroundColor: pressed ? '#3e403c' : C.ink,
                paddingHorizontal: 16,
                borderRadius: 6,
                minHeight: 44,
              },
            ]}
          >
            <Text style={{ fontSize: 15, fontWeight: '600', color: C.paper }}>{action}</Text>
            {stage === 3 ? (
              <RotateCcw color={C.paper} size={16} />
            ) : (
              <ArrowRight color={C.paper} size={16} />
            )}
          </Pressable>
        </View>
      </View>
      <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
        <Text style={s.head}>
          {
            ['英国制造的 Kodachrome 25', '冲洗费藏在盒背上', '寄往柯达冲洗实验室', '照片该寄回哪里？'][
              stage
            ]
          }
        </Text>
        <Body css={{ fontSize: 17, lineHeight: 28 }}>
          {
            [
              '这盒反转片能拍 20 张。最后一张拍完，盒里还有一样东西派得上用场。',
              '盒背的小字写着「Film price includes processing by Kodak」。买下这盒胶卷，连柯达的冲洗费也一并付了。',
              '寄给实验室的地址写在这一面。右上角贴邮票的地方还印着一句话，问你填好自己的姓名和地址了吗？',
              '翻到写着 FROM 的一面，空白横线留给拍照的人。胶卷冲好后，实验室就照着这个地址寄回去。',
            ][stage]
          }
        </Body>
      </View>
      <View>
        {story && <Reference open={open} item={story} locator="延伸故事 · 完整文字与出处" />}
        <Reference
          open={open}
          item={archive}
          locator={
            'dekuNukem · Kodachrome 25 · ' +
            (stage < 2 ? '外盒' : stage === 2 ? '信封收件面' : '信封寄件面')
          }
        />
      </View>
    </>
  )
}

function Choice({
  label,
  selected,
  onPress,
  id,
}: {
  label: string
  selected: boolean
  onPress: () => void
  id: string
}) {
  return (
    <Pressable
      testID={'library-' + id}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 7,
        backgroundColor: selected ? C.ink : C.muted,
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: '600',
          color: selected ? C.paper : C.ink,
          padding: 6,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

function Frames({ item, open }: { item: Extract<Exhibit, { key: 'roll' }>; open: Open }) {
  const [wide, set] = useState(false)
  return (
    <>
      <View style={{ borderRadius: 9, overflow: 'hidden', backgroundColor: paper.roll }}>
        <RollWindow format={wide ? '6×9' : '6×6'} />
      </View>
      <View style={[s.row, { gap: 5 }]}>
        <Choice id="ratio-66" label="6×6" selected={!wide} onPress={() => set(false)} />
        <Choice id="ratio-69" label="6×9" selected={wide} onPress={() => set(true)} />
      </View>
      <View accessibilityLiveRegion="polite" style={{ gap: 5 }}>
        <Text style={s.head}>{wide ? '6×9 画幅，通常拍 8 张' : '6×6 画幅，通常拍 12 张'}</Text>
        <Body>
          HP5 Plus 的 120 卷片在片边印有 1 到 19 的编号。每张照片占多长的底片，取决于相机的画幅。
        </Body>
      </View>
      <View>
        {item.story && <Reference open={open} item={item.story} locator="延伸故事 · 完整文字与出处" />}
        <Reference open={open} item={item.ilford} locator="片边编号 · 2018 年 11 月 · p.1" />
        <Reference
          open={open}
          item={item.guide}
          locator="画幅与张数 · Roll Film · PDF p.55 · 印刷页 110"
        />
        <Reference open={open} item={item.anchor} locator="胶片专题" />
      </View>
    </>
  )
}

function Screen({ item, open }: { item: Extract<Exhibit, { key: 'cinema' }>; open: Open }) {
  const [second, set] = useState(item.works[1].work.id === item.initial)
  const { work, interview } = item.works[second ? 1 : 0]
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="切换作品"
        onPress={() => set(!second)}
        style={{ borderRadius: 9, overflow: 'hidden', backgroundColor: paper.cinema }}
      >
        <Projection second={second} />
      </Pressable>
      <View style={[s.row, { gap: 5 }]}>
        {item.works.map(({ work: entry }, i) => (
          <Choice
            key={entry.id}
            id={'cinema-' + entry.id}
            label={entry.title.match(/（(.+)）/)?.[1] || entry.title}
            selected={work.id === entry.id}
            onPress={() => set(i === 1)}
          />
        ))}
      </View>
      <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
        <Text style={s.head}>{second ? '里斯本的外景' : '第二季第一集的派对'}</Text>
        <Body>
          {second
            ? '罗比·瑞恩的团队在柏林找到了一家能为 35 毫米电影胶片做 E-6 反转冲洗的实验室。'
            : '马塞尔·雷夫用纸灯笼柔化人物近景的光线。他选了 Ektachrome 反转片，交叉冲成负片。'}
        </Body>
        <Text selectable style={s.muted}>
          {work.summary}
        </Text>
      </View>
      <View>
        {item.story && <Reference open={open} item={item.story} locator="延伸故事 · 完整文字与出处" />}
        <Reference open={open} item={interview} locator={interview.subtitle} />
        <Reference open={open} item={work} locator={work.subtitle} />
        <Reference open={open} item={item.anchor} locator="胶片专题" />
      </View>
    </>
  )
}

export function ExhibitReader({
  exhibit,
  open,
  back,
}: {
  exhibit: Exhibit
  open: Open
  back: () => void
}) {
  return (
    <Page title="打开胶卷盒" back={back}>
      <View testID="library-story-reader" style={{ gap: 14 }}>
        <Text style={[s.meta, { color: C.green }]}>
          {exhibit.key === 'mail'
            ? '包装图解'
            : exhibit.key === 'roll'
              ? '画幅图解'
              : '电影对读 · 原创插画'}
        </Text>
        <Text accessibilityRole="header" style={[s.title, { fontSize: 25, lineHeight: 33 }]}>
          {headings[exhibit.key]}
        </Text>
        {exhibit.key === 'mail' ? (
          <Post open={open} archive={exhibit.anchor} story={exhibit.story} />
        ) : exhibit.key === 'roll' ? (
          <Frames open={open} item={exhibit} />
        ) : (
          <Screen open={open} item={exhibit} />
        )}
      </View>
    </Page>
  )
}
