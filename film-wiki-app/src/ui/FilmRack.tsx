import React, { useId, useRef, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import type { Summary } from '../catalog'
import { boxPalette } from './motion'
import { objectOf, short } from './LibraryEntries'
import { measureNode, useSharedTransition } from './SharedTransition'

// Tactile top/end-flap label of a film box stacked tightly in a darkroom drawer.
export function BoxTopTile({
  item,
  open,
  depth = 0,
  reduced = false,
}: {
  item: Summary
  open: (id: string) => void
  depth?: number
  reduced?: boolean
}) {
  const uid = 'flap' + useId().replace(/[^a-z0-9]/gi, '')
  const pal = boxPalette(item)
  const tileRef = useRef<View>(null)
  const { launch } = useSharedTransition()
  const [hoverX, setHoverX] = useState<number | null>(null)
  const boxWidth = useRef(150)

  const name = short(item.title)
  const subtitle = name !== item.title ? item.title.slice(item.title.indexOf('：') + 1) : item.subtitle
  const clamped = reduced ? 0 : Math.max(-1, Math.min(1, depth))
  const rotateX = -clamped * 11
  const scale = 1 - Math.abs(clamped) * 0.045
  const glarePos =
    hoverX !== null
      ? Math.max(0.1, Math.min(0.9, hoverX))
      : Math.max(0.15, Math.min(0.85, 0.5 - clamped * 0.32))
  const sheenOpacity = reduced ? 0 : hoverX !== null ? 0.32 : Math.max(0.06, 0.22 - Math.abs(clamped) * 0.14)

  const handlePress = () => {
    const isCard = !objectOf(item.id)
    measureNode(tileRef.current, (rect) => {
      if (rect) {
        launch({
          item,
          from: rect,
          fromAngle: isCard ? 4 : 8,
          fromTilt: isCard ? 16 : 42,
          card: isCard,
        })
      }
      open(item.id)
    })
  }

  return (
    <View
      ref={tileRef}
      collapsable={false}
      onLayout={(e) => {
        boxWidth.current = e.nativeEvent.layout.width || 150
      }}
      onPointerMove={(e) => {
        const ne = e.nativeEvent as { pointerType?: string; offsetX?: number; locationX?: number }
        if (Platform.OS === 'web' && !reduced && ne.pointerType === 'mouse') {
          const x = ne.offsetX ?? ne.locationX ?? boxWidth.current / 2
          setHoverX(x / boxWidth.current)
        }
      }}
      onPointerLeave={() => setHoverX(null)}
      style={{
        flex: 1,
        minWidth: 0,
        transform: reduced
          ? undefined
          : [
              { perspective: 720 },
              { rotateX: rotateX.toFixed(2) + 'deg' },
              { scale },
            ],
      }}
    >
      <Pressable
        testID={'library-entry-' + item.id}
        accessibilityRole="button"
        accessibilityLabel={item.title + '，' + (pal.speed || pal.typeTag)}
        onPress={handlePress}
        style={({ pressed }) => ({
          backgroundColor: pal.base,
          borderRadius: 6,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: 'rgba(18, 22, 20, 0.24)',
          borderBottomWidth: pressed ? 2 : 5,
          borderBottomColor: 'rgba(10, 13, 12, 0.42)',
          transform: pressed ? [{ translateY: 2 }, { scale: 0.985 }] : undefined,
        })}
      >
        {/* Physical carton top-flap score lines, thumb notch & dynamic specular glare */}
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 180 104" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={uid + 'g'} x1="0" y1="0" x2="1" y2="0.7">
                <Stop offset={String(Math.max(0, glarePos - 0.26))} stopColor="#fff" stopOpacity="0" />
                <Stop offset={String(glarePos)} stopColor="#fffef5" stopOpacity="1" />
                <Stop offset={String(Math.min(1, glarePos + 0.26))} stopColor="#fff" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            {/* Flap crease & tuck-in thumb cutout */}
            <Path
              d="M8 10H172 M8 94H172"
              stroke={pal.ink}
              strokeOpacity="0.18"
              strokeWidth="1"
              fill="none"
            />
            <Path d="M77 0A13 9 0 0 0 103 0Z" fill="#0d1110" opacity="0.28" />
            <Rect width="180" height="104" fill={'url(#' + uid + 'g)'} opacity={sheenOpacity} />
          </Svg>
        </View>

        <View style={{ flexDirection: 'row', minHeight: 96 }}>
          {/* Brand accent spine band */}
          <View style={{ width: 6, backgroundColor: pal.accent }} />
          <View style={{ flex: 1, paddingHorizontal: 9, paddingTop: 9, paddingBottom: 8, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  letterSpacing: 0.8,
                  color: pal.ink,
                  opacity: 0.78,
                  flexShrink: 1,
                }}
              >
                {pal.brand}
              </Text>
              {!!pal.speed && (
                <View
                  style={{
                    backgroundColor: pal.ink,
                    paddingHorizontal: 5,
                    paddingVertical: 1.5,
                    borderRadius: 3,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      fontVariant: ['tabular-nums'],
                      color: pal.base,
                    }}
                  >
                    {pal.speed}
                  </Text>
                </View>
              )}
            </View>

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: pal.code.length > 6 ? 17 : 22,
                fontWeight: '900',
                letterSpacing: -0.7,
                color: pal.ink,
                lineHeight: 25,
              }}
            >
              {pal.code}
            </Text>

            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                fontWeight: '600',
                color: pal.ink,
                opacity: 0.8,
              }}
            >
              {name}
            </Text>

            <View
              style={{
                marginTop: 'auto',
                paddingTop: 4,
                borderTopWidth: 1,
                borderTopColor: pal.ink + '24',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 4,
              }}
            >
              <Text
                numberOfLines={1}
                style={{ fontSize: 10, fontWeight: '700', color: pal.ink, opacity: 0.7, flex: 1 }}
              >
                {subtitle}
              </Text>
              <Text style={{ fontSize: 10, fontWeight: '800', color: pal.accent }}>{pal.typeTag}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  )
}
