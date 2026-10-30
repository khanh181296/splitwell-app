import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { Text } from '@/components/ui'
import { useThemeColors } from '@/lib/theme'

import type { Trip } from '../logic'

const NOTCH = 11

/**
 * A trip as a boarding pass: the trip on the main part, a torn-off stub with the total, and a
 * perforated line between them with a half-moon notch top and bottom.
 */
export function TripTicket({
  trip,
  total,
  totalLabel,
  meta,
  date,
}: {
  trip: Trip
  total: string
  totalLabel: string
  meta: string
  date: string
}) {
  const { colors } = useThemeColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.name}, ${total}`}
      onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
      className="active:scale-[0.98]"
    >
      <View
        style={{
          flexDirection: 'row',
          borderRadius: 22,
          backgroundColor: colors.paper,
          borderWidth: 1.5,
          borderColor: colors.border,
          overflow: 'hidden',
        }}
      >
        <View style={{ width: 8, backgroundColor: colors.mango }} />
        <View style={{ flex: 1, padding: 14, gap: 6 }}>
          <View className="flex-row items-center gap-2">
            <Text className="text-2xl">{trip.emoji}</Text>
            <Text className="flex-1 font-nunito-black text-lg" numberOfLines={1}>
              {trip.name}
            </Text>
          </View>
          <Text variant="caption" tone="muted">
            {meta}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral }} />
            <Text className="font-nunito-bold text-[11px] uppercase tracking-widest text-muted-foreground">
              {date}
            </Text>
          </View>
        </View>
        <View style={{ width: 1, alignSelf: 'stretch', marginVertical: 14 }}>
          <Svg width={2} height="100%">
            <Path d="M1 0 V2000" stroke={colors.input} strokeWidth={2} strokeDasharray="4 5" />
          </Svg>
        </View>
        <View
          style={{
            width: 104,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 10,
            gap: 2,
          }}
        >
          <Text className="font-nunito-bold text-[10px] uppercase tracking-widest text-muted-foreground">
            {totalLabel}
          </Text>
          <Text
            className="text-center font-nunito-black text-base text-primary"
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {total}
          </Text>
        </View>
      </View>
      {/* Half-moon notches punched into the perforation */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: 124 - NOTCH + 1,
          top: -NOTCH,
          width: NOTCH * 2,
          height: NOTCH * 2,
          borderRadius: NOTCH,
          backgroundColor: colors.background,
          borderWidth: 1.5,
          borderColor: colors.border,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: 124 - NOTCH + 1,
          bottom: -NOTCH,
          width: NOTCH * 2,
          height: NOTCH * 2,
          borderRadius: NOTCH,
          backgroundColor: colors.background,
          borderWidth: 1.5,
          borderColor: colors.border,
        }}
      />
    </Pressable>
  )
}

/** A thermal-paper receipt: plain paper with a zigzag torn edge along the bottom */
export function Receipt({ children, width }: { children: React.ReactNode; width: number }) {
  const { colors } = useThemeColors()
  const teeth = Math.max(8, Math.round(width / 14))
  const step = width / teeth
  let d = 'M0 0'
  for (let i = 0; i < teeth; i++) d += ` L${i * step + step / 2} 9 L${(i + 1) * step} 0`
  d += ` V0 H0 Z`
  return (
    <View>
      <View
        style={{
          backgroundColor: colors.paper,
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
          paddingHorizontal: 18,
          paddingTop: 18,
          paddingBottom: 10,
          gap: 10,
        }}
      >
        {children}
      </View>
      {width > 0 && (
        <Svg width={width} height={10}>
          <Path d={d} fill={colors.paper} />
        </Svg>
      )}
    </View>
  )
}

/** A dashed rule across a receipt */
export function ReceiptRule() {
  const { colors } = useThemeColors()
  return (
    <Svg width="100%" height={2}>
      <Path d="M0 1 H2000" stroke={colors.input} strokeWidth={1.5} strokeDasharray="5 4" />
    </Svg>
  )
}
