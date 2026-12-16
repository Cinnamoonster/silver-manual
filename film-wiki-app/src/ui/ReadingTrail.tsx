import React, { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BookOpen, CornerUpLeft, History, X } from 'lucide-react-native'
import { C, IconBtn, style as s } from './kit'

export type TrailStop = { index: number; id: string; title: string }
export type TrailProps = { trail: TrailStop[]; returnTo: (index: number) => void }

export function ReadingTrail({ trail, returnTo }: TrailProps) {
  const [shown, show] = useState(false)
  const close = () => show(false)
  return (
    <>
      <Pressable
        testID="library-trail"
        accessibilityRole="button"
        accessibilityLabel="阅读足迹"
        accessibilityState={{ expanded: shown }}
        onPress={() => show(true)}
        style={({ pressed }) => [s.row, { gap: 4, minHeight: 44, opacity: pressed ? 0.5 : 1 }]}
      >
        <History color={C.green} size={17} />
        <Text style={{ color: C.green, fontSize: 14, fontWeight: '600' }}>足迹</Text>
      </Pressable>
      {shown && (
        <Modal transparent onRequestClose={close}>
          <Pressable
            accessible={false}
            tabIndex={-1}
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(13,25,20,0.34)' }]}
            onPress={close}
          />
          <SafeAreaView pointerEvents="box-none" style={{ flex: 1, alignItems: 'center' }}>
            <View
              pointerEvents="box-none"
              style={{ width: '100%', maxWidth: 600, padding: 12, maxHeight: '76%' }}
            >
              <View
                style={{
                  backgroundColor: C.paper,
                  borderRadius: 15,
                  paddingHorizontal: 16,
                  paddingBottom: 8,
                  flexShrink: 1,
                }}
              >
                <View style={s.spread}>
                  <Text accessibilityRole="header" style={s.head}>
                    阅读足迹
                  </Text>
                  <IconBtn label="关闭足迹" action={close}>
                    <X size={20} color={C.ink} />
                  </IconBtn>
                </View>
                <ScrollView style={{ flexGrow: 0 }}>
                  {trail.map(({ index, id, title }) => {
                    const home = id === 'home'
                    return (
                      <Pressable
                        key={index}
                        testID={'library-trail-' + id}
                        accessibilityRole="button"
                        onPress={() => {
                          close()
                          returnTo(index)
                        }}
                        style={({ pressed }) => [
                          s.row,
                          {
                            minHeight: 52,
                            borderTopColor: C.line,
                            borderTopWidth: 1,
                            paddingVertical: 10,
                            opacity: pressed ? 0.5 : 1,
                          },
                        ]}
                      >
                        <View style={{ width: 25, alignItems: 'center' }}>
                          {home ? (
                            <BookOpen color={C.green} size={18} />
                          ) : (
                            <Text style={s.meta}>{String(index).padStart(2, '0')}</Text>
                          )}
                        </View>
                        <Text
                          numberOfLines={2}
                          style={{
                            color: home ? C.green : C.ink,
                            fontWeight: '600',
                            fontSize: 15,
                            lineHeight: 21,
                            flex: 1,
                          }}
                        >
                          {home ? '回到资料馆' : title}
                        </Text>
                        <CornerUpLeft size={16} color={C.hint} />
                      </Pressable>
                    )
                  })}
                </ScrollView>
              </View>
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </>
  )
}
