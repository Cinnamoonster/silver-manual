import React, { useId, useRef, useState } from 'react'
import { Image, Platform, Pressable, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import type { Summary } from '../catalog'
import { useVisualPack } from '../catalog/visualPack'
import { boxPalette } from './motion'
import { short } from './LibraryEntries'
import { measureNode, useSharedTransition } from './SharedTransition'

// Authentic darkroom film box end-flap label paper stacked in a drawer.
// Displays real scanned packaging texture when a local visual pack is mounted,
// or an authentic cardboard tuck-flap memo tab (crease, thumb notch, ISO stamp,
// process code, format spec, and DX contact bars) by default.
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
  const { texturesFor } = useVisualPack()
  const tex = texturesFor(item.id)
  const realFlapUri = tex?.front ?? tex?.end
  const tileRef = useRef<View>(null)
  const { launch } = useSharedTransition()
  const [hoverX, setHoverX] = useState<number | null>(null)
  const boxWidth = useRef(150)

  const name = short(item.title)
  const clamped = reduced ? 0 : Math.max(-1, Math.min(1, depth))
  const rotateX = -clamped * 11
  const scale = 1 - Math.abs(clamped) * 0.042
  const glarePos =
    hoverX !== null
      ? Math.max(0.1, Math.min(0.9, hoverX))
      : Math.max(0.15, Math.min(0.85, 0.5 - clamped * 0.32))
  const sheenOpacity = reduced ? 0 : hoverX !== null ? 0.3 : Math.max(0.06, 0.2 - Math.abs(clamped) * 0.12)

  const handlePress = () => {
    measureNode(tileRef.current, (rect) => {
      if (rect) {
        launch({
          item,
          from: rect,
          fromAngle: 8,
          fromTilt: 38,
          card: false,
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
          borderColor: 'rgba(18, 22, 20, 0.32)',
          borderBottomWidth: pressed ? 2 : 5,
          borderBottomColor: 'rgba(8, 11, 10, 0.52)',
          transform: pressed ? [{ translateY: 2 }, { scale: 0.985 }] : undefined,
        })}
      >
        {realFlapUri ? (
          <View style={{ minHeight: 108, backgroundColor: '#121614' }}>
            <Image
              source={{ uri: realFlapUri }}
              resizeMode="cover"
              style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' }}
            />
            {/* Bottom caption scrim for crisp legibility over any real box artwork */}
            <View
              style={{
                marginTop: 'auto',
                backgroundColor: 'rgba(14, 18, 16, 0.78)',
                paddingHorizontal: 8,
                paddingVertical: 5,
                gap: 2,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '800', color: '#f8f8f2', flex: 1 }}>
                  {name}
                </Text>
                {!!pal.speed && (
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#ffd166', fontVariant: ['tabular-nums'] }}>
                    {pal.speed}
                  </Text>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <Text numberOfLines={1} style={{ fontSize: 9.5, fontWeight: '700', color: '#c8d2cc' }}>
                  {pal.processCode} · {pal.formatSpec}
                </Text>
                <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#e5ece8' }}>{pal.typeTag}</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={{ minHeight: 108 }}>
            {/* Top manufacturer header strip like a real film box end-flap */}
            <View
              style={{
                backgroundColor: pal.accent,
                paddingHorizontal: 9,
                paddingTop: 7,
                paddingBottom: 5,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 4,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 9.5,
                  fontWeight: '900',
                  letterSpacing: 1,
                  color: '#ffffff',
                  flexShrink: 1,
                }}
              >
                {pal.brand}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 9,
                  fontWeight: '800',
                  letterSpacing: 0.6,
                  color: 'rgba(255,255,255,0.9)',
                }}
              >
                {pal.processCode}
              </Text>
            </View>

            {/* Body: left authentic DX-contact strip + center stock code & ISO box stamp */}
            <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6, paddingBottom: 7, gap: 6 }}>
              <View style={{ flex: 1, justifyContent: 'space-between', gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 }}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      fontSize: pal.code.length > 6 ? 16 : 21,
                      fontWeight: '900',
                      letterSpacing: -0.7,
                      color: pal.ink,
                      lineHeight: 23,
                      flexShrink: 1,
                    }}
                  >
                    {pal.code}
                  </Text>
                  {!!pal.speed && (
                    <View
                      style={{
                        borderWidth: 1.2,
                        borderColor: pal.ink,
                        backgroundColor: pal.ink,
                        paddingHorizontal: 4.5,
                        paddingVertical: 1,
                        borderRadius: 2.5,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 9.5,
                          fontWeight: '900',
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
                  style={{
                    fontSize: 10.5,
                    fontWeight: '700',
                    color: pal.ink,
                    opacity: 0.84,
                  }}
                >
                  {name}
                </Text>

                {/* Bottom die-cut memo footer: format & film class */}
                <View
                  style={{
                    marginTop: 2,
                    paddingTop: 4,
                    borderTopWidth: 1,
                    borderTopColor: pal.ink + '28',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 4,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 9.5,
                      fontWeight: '800',
                      fontVariant: ['tabular-nums'],
                      color: pal.ink,
                      opacity: 0.72,
                    }}
                  >
                    {pal.formatSpec}
                  </Text>
                  <Text style={{ fontSize: 9.5, fontWeight: '800', color: pal.accent }}>
                    {item.productionStatus?.state === 'discontinued'
                      ? `停产${item.productionStatus.discontinued_year ? ' ' + item.productionStatus.discontinued_year : ''}`
                      : item.productionStatus?.state === 'revived'
                        ? '复产 · ' + pal.typeTag
                        : pal.typeTag}
                  </Text>
                </View>
              </View>

              {/* Mini vertical DX-code checkerboard motif (classic 35mm canister/box flap detail) */}
              <View style={{ width: 9, justifyContent: 'space-between', paddingVertical: 2, opacity: 0.52 }}>
                <View style={{ height: 10, backgroundColor: pal.ink, borderRadius: 1 }} />
                <View style={{ height: 6, backgroundColor: pal.accent, borderRadius: 1 }} />
                <View style={{ height: 12, backgroundColor: pal.ink, borderRadius: 1 }} />
                <View style={{ height: 6, borderWidth: 1, borderColor: pal.ink, borderRadius: 1 }} />
                <View style={{ height: 9, backgroundColor: pal.ink, borderRadius: 1 }} />
              </View>
            </View>
          </View>
        )}

        {/* Physical carton tuck-flap crease lines, semicircular thumb notch & live specular glare */}
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
          <Svg width="100%" height="100%" viewBox="0 0 180 108" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={uid + 'g'} x1="0" y1="0" x2="1" y2="0.7">
                <Stop offset={String(Math.max(0, glarePos - 0.26))} stopColor="#fff" stopOpacity="0" />
                <Stop offset={String(glarePos)} stopColor="#fffef5" stopOpacity="1" />
                <Stop offset={String(Math.min(1, glarePos + 0.26))} stopColor="#fff" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            {/* Tuck-in flap die-cut shoulder creases */}
            <Path
              d="M6 12H174 M6 99H174"
              stroke={realFlapUri ? '#ffffff' : pal.ink}
              strokeOpacity={realFlapUri ? '0.24' : '0.16'}
              strokeWidth="0.9"
              strokeDasharray="4 2"
              fill="none"
            />
            {/* Semicircular darkroom drawer thumb-pull cutout */}
            <Path d="M77 0A13 8.5 0 0 0 103 0Z" fill="#0b0e0d" opacity="0.48" />
            <Rect width="180" height="108" fill={'url(#' + uid + 'g)'} opacity={sheenOpacity} />
          </Svg>
        </View>
      </Pressable>
    </View>
  )
}
