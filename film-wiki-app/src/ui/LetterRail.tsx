import React, { useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { C } from './kit'

const web = Platform.OS === 'web'
const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 40,
    justifyContent: 'center',
    pointerEvents: 'box-none',
    zIndex: 2,
  },
  rail: {
    maxHeight: '92%',
    // On native the rail itself must be the touch target so locationY is rail-relative.
    ...(web ? { touchAction: 'none' } : { pointerEvents: 'box-only' as const }),
  },
  key: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  letter: { color: C.ink, fontWeight: '800', includeFontPadding: false, userSelect: 'none' },
  loupe: {
    position: 'absolute',
    right: 51,
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.ink,
    boxShadow: '0 4px 16px rgba(26, 22, 15, 0.16)',
    pointerEvents: 'none',
  },
  tip: {
    position: 'absolute',
    width: 16,
    height: 16,
    right: -6,
    borderRadius: 3,
    transform: [{ rotate: '45deg' }],
    backgroundColor: C.ink,
  },
})

export function LetterRail({
  letters,
  current,
  onChoose,
  dark = false,
}: {
  letters: string[]
  current: string
  onChoose: (letter: string) => void
  dark?: boolean
}) {
  const [height, setHeight] = useState(0)
  const [preview, show] = useState('')
  const dragging = useRef('')
  if (letters.length < 2) return null
  const preferred = 36 * letters.length
  const step = (height || preferred) / letters.length
  const size = Math.min(24, step)
  const index = letters.indexOf(preview)

  const scrub = ({ nativeEvent }: GestureResponderEvent) => {
    if (!Number.isFinite(nativeEvent.locationY) || nativeEvent.touches.length > 1) return
    const at = Math.floor(nativeEvent.locationY / step)
    const next = letters[Math.max(0, Math.min(at, letters.length - 1))]
    if (dragging.current === next) return
    dragging.current = next
    show(next)
    onChoose(next)
  }
  const finish = () => {
    dragging.current = ''
    show('')
  }
  return (
    <View style={styles.host}>
      <View
        testID="library-rail"
        style={[styles.rail, { height: preferred }]}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        onStartShouldSetResponderCapture={() => true}
        onResponderGrant={scrub}
        onResponderMove={scrub}
        onResponderRelease={finish}
        onResponderTerminate={finish}
      >
        {letters.map((letter) => {
          const active = (preview || current) === letter
          return (
            <Pressable
              key={letter}
              testID={'library-letter-' + letter}
              accessibilityRole="button"
              accessibilityLabel={'跳至 ' + letter}
              accessibilityState={{ selected: current === letter }}
              onHoverIn={() => !dragging.current && show(letter)}
              onHoverOut={() => !dragging.current && show('')}
              onPress={({ nativeEvent }) => {
                // Keyboard and screen readers can activate a key directly. A browser
                // click following a pointer gesture would reselect the starting key.
                if (web && nativeEvent && 'detail' in nativeEvent && nativeEvent.detail !== 0) return
                onChoose(letter)
              }}
              style={styles.key}
            >
              <View
                style={{
                  width: size,
                  height: size,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: size / 2,
                  backgroundColor: active ? C.accent : 'transparent',
                }}
              >
                <Text
                  maxFontSizeMultiplier={1.25}
                  style={[
                    styles.letter,
                    { fontSize: Math.min(13, size * 0.68), color: dark ? '#d5dfd9' : C.ink },
                    active && { color: 'white' },
                  ]}
                >
                  {letter}
                </Text>
              </View>
            </Pressable>
          )
        })}
        {index >= 0 && (
          <View
            testID="library-loupe"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.loupe, { top: step * (index + 0.5) - 32 }]}
          >
            <View style={styles.tip} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.letter, { fontSize: 38, color: C.paper }]}>
              {preview}
            </Text>
          </View>
        )}
      </View>
    </View>
  )
}
