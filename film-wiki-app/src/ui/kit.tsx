import React, { type ReactNode, useState } from 'react'
import {
  Text,
  View,
  Pressable,
  TextInput,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
  Linking,
  type TextStyle,
  type KeyboardTypeOptions,
} from 'react-native'
import { ArrowLeft, ChevronRight, ChevronDown } from 'lucide-react-native'
import * as Picker from 'expo-image-picker'
import { File, Paths } from 'expo-file-system'
import { uid } from '../domain'
import { FONT, PALETTE } from './theme'
export const C = {
  ink: PALETTE.ink,
  paper: PALETTE.canvas,
  hint: PALETTE.hint,
  line: PALETTE.border,
  accent: PALETTE.accent,
  muted: PALETTE.well,
  green: PALETTE.green,
}
export const style = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontFamily: FONT.sans, fontSize: 27, letterSpacing: -0.7, fontWeight: '800', color: C.ink },
  head: { fontFamily: FONT.sans, fontSize: 18, fontWeight: '700', letterSpacing: -0.2, color: C.ink },
  body: { fontFamily: FONT.sans, fontSize: 15, lineHeight: 24, color: C.ink },
  muted: { fontFamily: FONT.sans, fontSize: 13.5, color: C.hint, lineHeight: 20 },
  meta: { fontFamily: FONT.mono, fontSize: 11.5, fontWeight: '600', color: C.hint, letterSpacing: 0.3 },
  divider: { borderBottomWidth: 1, borderColor: C.line },
  box: { borderRadius: 12, padding: 15, gap: 10, backgroundColor: C.muted },
  stack: { gap: 14 },
})
export function Body({
  children,
  muted = false,
  css,
}: {
  children: ReactNode
  muted?: boolean
  css?: TextStyle
}) {
  return (
    <Text selectable style={[muted ? style.muted : style.body, css]}>
      {children}
    </Text>
  )
}
export function H({ children }: { children: ReactNode }) {
  return <Text style={[style.head, { marginTop: 10 }]}>{children}</Text>
}
export function IconBtn({
  children,
  label,
  action,
}: {
  children: ReactNode
  label: string
  action: () => void
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={5}
      onPress={action}
      style={({ pressed }) => ({
        opacity: pressed ? 0.5 : 1,
        width: 41,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      {children}
    </Pressable>
  )
}
export function Btn({
  label,
  action,
  muted = false,
  disabled = false,
  small = false,
  testID,
}: {
  label: string
  action: () => void
  muted?: boolean
  disabled?: boolean
  small?: boolean
  testID?: string
}) {
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={action}
      style={({ pressed }) => ({
        backgroundColor: muted ? C.muted : C.ink,
        paddingHorizontal: small ? 13 : 18,
        paddingVertical: small ? 10 : 15,
        borderRadius: 12,
        opacity: disabled ? 0.42 : pressed ? 0.7 : 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
      })}
    >
      <Text style={{ fontSize: small ? 14 : 16, fontWeight: '700', color: muted ? C.ink : 'white' }}>
        {label}
      </Text>
    </Pressable>
  )
}
export function Field({
  label,
  value,
  change,
  hint,
  secret = false,
  keyboard,
  multi = false,
  maxLength,
}: {
  label: string
  value: string
  change: (s: string) => void
  hint?: string
  secret?: boolean
  keyboard?: KeyboardTypeOptions
  multi?: boolean
  maxLength?: number
}) {
  return (
    <View style={{ gap: 6, flexGrow: 1, flexShrink: 1 }}>
      <Text style={{ fontSize: 14, color: C.ink, fontWeight: '500' }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        multiline={multi}
        keyboardType={keyboard}
        placeholder={hint ?? ''}
        secureTextEntry={secret}
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={maxLength ?? (secret ? 1024 : 600)}
        placeholderTextColor="#868983"
        style={{
          backgroundColor: '#fff',
          color: C.ink,
          fontSize: 16,
          borderRadius: 9,
          paddingHorizontal: 12,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: C.line,
          minHeight: multi ? 85 : 46,
          textAlignVertical: multi ? 'top' : 'center',
        }}
      />
    </View>
  )
}
export function Choice({
  value,
  options,
  change,
}: {
  value: string
  options: string[]
  change: (x: string) => void
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {options.map((x) => (
        <Pressable
          key={x}
          accessibilityRole="radio"
          accessibilityState={{ checked: x === value }}
          onPress={() => change(x)}
          style={{
            paddingHorizontal: 13,
            paddingVertical: 11,
            minHeight: 42,
            backgroundColor: x === value ? C.ink : C.muted,
            borderRadius: 10,
          }}
        >
          <Text style={{ fontWeight: '600', color: x === value ? 'white' : C.ink, fontSize: 14 }}>{x}</Text>
        </Pressable>
      ))}
    </View>
  )
}
export function Fold({
  title,
  children,
  show = false,
  open: controlled,
  onToggle,
  badge,
  badgeTone = 'muted',
}: {
  title: string
  children: ReactNode
  show?: boolean
  open?: boolean
  onToggle?: (next: boolean) => void
  badge?: string
  badgeTone?: 'ok' | 'warn' | 'muted'
}) {
  const [inner, setInner] = useState(show)
  const open = controlled ?? inner
  const toggle = () => {
    const next = !open
    if (controlled === undefined) setInner(next)
    onToggle?.(next)
  }
  const badgeColor = badgeTone === 'ok' ? C.green : badgeTone === 'warn' ? C.accent : C.hint
  return (
    <View style={[style.divider, { paddingBottom: 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[style.spread, { minHeight: 48 }]}
        onPress={toggle}
      >
        <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink, flex: 1 }}>{title}</Text>
        {!!badge && (
          <Text
            style={{
              fontSize: 12,
              fontWeight: '700',
              color: badgeColor,
              backgroundColor:
                badgeTone === 'ok' ? '#e3efe8' : badgeTone === 'warn' ? '#fbe7df' : C.muted,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 99,
              overflow: 'hidden',
            }}
          >
            {badge}
          </Text>
        )}
        {open ? <ChevronDown size={18} color={C.hint} /> : <ChevronRight size={18} color={C.hint} />}
      </Pressable>
      {open && <View style={{ gap: 14, paddingVertical: 12 }}>{children}</View>}
    </View>
  )
}
export function Page({
  title,
  back,
  right,
  children,
  footer,
  scrollRef,
}: {
  title: string
  back?: () => void
  right?: ReactNode
  children: ReactNode
  footer?: ReactNode
  scrollRef?: React.Ref<ScrollView>
}) {
  return (
    <View style={{ flex: 1 }}>
      <View style={[style.row, { paddingHorizontal: back ? 10 : 20, minHeight: 57 }]}>
        {back && (
          <IconBtn action={back} label="返回">
            <ArrowLeft size={23} color={C.ink} />
          </IconBtn>
        )}
        <Text style={[back ? style.head : style.title, { flex: 1 }]}>{title}</Text>
        {right}
      </View>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 15, paddingBottom: 44 }}
      >
        {children}
      </ScrollView>
      {footer && (
        <View
          style={{
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderTopWidth: 1,
            borderColor: C.line,
            gap: 9,
          }}
        >
          {footer}
        </View>
      )}
    </View>
  )
}
export function Photo({ uri, change, label }: { uri: string; change: (s: string) => void; label: string }) {
  const [err, set] = useState('')
  if (Platform.OS === 'web') return <Body muted>{label}需在原生 App 中操作。</Body>
  async function pick() {
    try {
      const res = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
      if (res.canceled) return
      const file = res.assets[0]

      const src = new File(file.uri),
        dest = new File(Paths.document, uid() + src.extension)
      src.copy(dest)
      change(dest.uri)
    } catch {
      set('无法读取照片，请检查相册权限或存储空间')
    }
  }
  return (
    <View style={style.stack}>
      {!!uri && <Image resizeMode="contain" source={{ uri }} style={{ height: 150, width: '100%' }} />}
      <View style={style.row}>
        <View style={{ flex: 1 }}>
          <Btn muted label={uri ? '更换照片' : label} action={pick} />
        </View>
        {!!uri && <Btn muted small label="清除照片" action={() => change('')} />}
      </View>
      {!!err && <Body>{err}</Body>}
    </View>
  )
}
export function Link({ title, url }: { title: string; url: string }) {
  const [error, set] = useState(false)
  return (
    <Pressable
      accessibilityRole="link"
      style={{ paddingVertical: 8 }}
      onPress={() => {
        if (/^https?:\/\//i.test(url)) Linking.openURL(url).catch(() => set(true))
        else set(true)
      }}
    >
      <Text style={{ fontSize: 15, color: C.accent, fontWeight: '600' }}>{title} ↗</Text>
      {error && <Body muted>暂时无法打开</Body>}
    </Pressable>
  )
}
