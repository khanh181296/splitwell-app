import * as Haptics from 'expo-haptics'
import type { LucideIcon } from 'lucide-react-native'
import { Plane, Settings } from 'lucide-react-native'
import { useEffect } from 'react'
import { Platform, Pressable, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon, Text } from '@/components/ui'
import { playEffect } from '@/lib/sound'
import { useThemeColors } from '@/lib/theme'

import type { TabBarProps } from './fun-tab-bar'

const ICONS: Record<string, LucideIcon> = { index: Plane, settings: Settings }

/** A passport stamp ring that thumps down around the chosen tab */
function Stamp({ focused, icon }: { focused: boolean; icon: LucideIcon }) {
  const { colors } = useThemeColors()
  const scale = useSharedValue(focused ? 1 : 0)
  const turn = useSharedValue(0)
  useEffect(() => {
    if (focused) {
      scale.value = withSequence(withTiming(1.35, { duration: 90 }), withSpring(1, { damping: 7 }))
      turn.value = withSequence(withTiming(-14, { duration: 90 }), withSpring(-6, { damping: 8 }))
    } else scale.value = withTiming(0, { duration: 150 })
  }, [focused, scale, turn])
  const ring = useAnimatedStyle(() => ({
    opacity: scale.value > 0 ? 1 : 0,
    transform: [{ scale: scale.value }, { rotate: `${turn.value}deg` }],
  }))
  return (
    <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: 52,
            height: 52,
            borderRadius: 26,
            borderWidth: 2.5,
            borderStyle: 'dashed',
            borderColor: colors.mango,
            backgroundColor: 'rgba(246,168,56,0.14)',
          },
          ring,
        ]}
      />
      <Icon
        as={icon}
        size={24}
        color={focused ? 'mango' : 'muted-foreground'}
        strokeWidth={focused ? 2.5 : 2}
      />
    </View>
  )
}

/** The luggage-tag tab bar: navy, with a passport stamp landing on the chosen tab */
export function StampTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets()
  const { colors } = useThemeColors()
  return (
    <View
      style={{
        backgroundColor: colors.navy,
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom, 8),
      }}
    >
      <View className="flex-row">
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const { options } = descriptors[route.key]!
          const label = typeof options.title === 'string' ? options.title : route.name
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (Platform.OS !== 'web') void Haptics.selectionAsync()
            if (!focused) playEffect('coin')
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
          }
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              testID={options.tabBarButtonTestID ?? `tab-${route.name}`}
              onPress={onPress}
              className="flex-1 items-center"
            >
              <Stamp focused={focused} icon={ICONS[route.name] ?? Plane} />
              <Text
                numberOfLines={1}
                className={`text-[11px] ${focused ? 'font-nunito-black text-mango' : 'font-nunito-semibold text-muted-foreground'}`}
              >
                {label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
