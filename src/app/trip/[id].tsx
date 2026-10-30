import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowRight, Pencil, Plus, Share2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Icon, SegmentedControl, Text } from '@/components/ui'
import {
  balances,
  currencyDigits,
  formatMoney,
  Receipt,
  ReceiptRule,
  settleUp,
  type Trip,
  tripTotal,
  useTrip,
} from '@/features/split'
import { analytics } from '@/lib/analytics'
import { useLanguage } from '@/lib/i18n'
import { shareText } from '@/lib/share'
import { playEffect } from '@/lib/sound'

type Tab = 'expenses' | 'balances'

export default function TripScreen() {
  const { t } = useTranslation()
  const { id } = useLocalSearchParams<{ id: string }>()
  const trip = useTrip(id)
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState<Tab>('expenses')

  if (!trip) return null

  return (
    <SubScreen
      title={`${trip.emoji} ${trip.name}`}
      footer={
        <View className="px-5 pt-2" style={{ paddingBottom: insets.bottom + 12 }}>
          <Button
            size="lg"
            icon={Plus}
            label={t('split.addExpense')}
            onPress={() => router.push({ pathname: '/expense', params: { tripId: trip.id } })}
            testID="add-expense"
          />
        </View>
      }
    >
      <Summary trip={trip} />
      <SegmentedControl<Tab>
        options={[
          { value: 'expenses', label: t('split.expenses') },
          { value: 'balances', label: t('split.balances') },
        ]}
        value={tab}
        onChange={(value) => {
          void Haptics.selectionAsync()
          setTab(value)
        }}
      />
      {tab === 'expenses' ? <Expenses trip={trip} /> : <Balances trip={trip} />}
    </SubScreen>
  )
}

function Summary({ trip }: { trip: Trip }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const total = tripTotal(trip)

  return (
    <View className="gap-1 overflow-hidden rounded-3xl bg-primary p-5">
      <View className="absolute -right-8 -top-10 size-32 rounded-full bg-white/10" />
      <View className="absolute -bottom-12 left-10 size-28 rounded-full bg-white/10" />
      <View className="flex-row items-center justify-between">
        <Text className="text-primary-foreground opacity-90">{t('split.totalSpent')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('split.editTrip')}
          hitSlop={8}
          onPress={() => router.push({ pathname: '/trip-edit', params: { id: trip.id } })}
          className="flex-row items-center gap-1 rounded-full bg-white/20 px-3 py-1 active:opacity-70"
        >
          <Icon as={Pencil} size={14} color="primary-foreground" />
          <Text variant="caption" className="text-primary-foreground">
            {t('split.members_short', { count: trip.members.length })}
          </Text>
        </Pressable>
      </View>
      <Text className="font-nunito-black text-4xl leading-[48px] text-primary-foreground">
        {formatMoney(total, trip.currency, language)}
      </Text>
      <Text variant="caption" className="text-primary-foreground opacity-90">
        {t('split.perPerson', {
          amount: formatMoney(total / Math.max(1, trip.members.length), trip.currency, language),
        })}
      </Text>
    </View>
  )
}

function Expenses({ trip }: { trip: Trip }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const name = (memberId: string) => trip.members.find((m) => m.id === memberId)?.name ?? '?'

  if (!trip.expenses.length) {
    return (
      <Animated.View entering={FadeIn}>
        <View className="items-center gap-2 py-10">
          <Text className="text-5xl">🧾</Text>
          <Text tone="muted" className="text-center">
            {t('split.noExpenses')}
          </Text>
        </View>
      </Animated.View>
    )
  }

  return (
    <View className="gap-2">
      {trip.expenses.map((expense, index) => (
        <Animated.View key={expense.id} entering={FadeInDown.delay(Math.min(index, 8) * 40)}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/expense', params: { tripId: trip.id, id: expense.id } })
            }
            className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4 active:opacity-80"
          >
            <View className="size-10 items-center justify-center rounded-full bg-secondary">
              <Text className="font-nunito-black text-base text-primary">
                {name(expense.paidBy).charAt(0).toLocaleUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text variant="label" numberOfLines={1}>
                {expense.title}
              </Text>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {t('split.paidBySplit', {
                  name: name(expense.paidBy),
                  count: expense.splitAmong.length,
                })}
              </Text>
            </View>
            <Text variant="label">{formatMoney(expense.amount, trip.currency, language)}</Text>
          </Pressable>
        </Animated.View>
      ))}
    </View>
  )
}

function Balances({ trip }: { trip: Trip }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const net = balances(trip)
  const transfers = settleUp(net, currencyDigits(trip.currency))
  const largest = Math.max(1, ...Object.values(net).map(Math.abs))
  const [width, setWidth] = useState(0)
  const money = (amount: number) => formatMoney(amount, trip.currency, language)
  const name = (memberId: string) => trip.members.find((m) => m.id === memberId)?.name ?? '?'

  const share = async () => {
    const lines = [
      `${trip.emoji} ${trip.name}`,
      t('split.shareTotal', { amount: money(tripTotal(trip)) }),
      '',
      ...(transfers.length
        ? transfers.map((item) =>
            t('split.shareLine', {
              from: name(item.from),
              to: name(item.to),
              amount: money(item.amount),
            }),
          )
        : [t('split.allSettled')]),
      '',
      t('split.shareFooter'),
    ]
    playEffect('printer')
    analytics.track({ name: 'summary_shared', transfers: transfers.length })
    const result = await shareText(lines.join('\n'))
    if (result === 'copied') toast.success(t('share.copied'))
    else if (result === 'failed') toast.error(t('share.failed'))
  }

  return (
    <View className="gap-4">
      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        {trip.members.map((member, index) => {
          const value = net[member.id] ?? 0
          const width = `${Math.max(4, (Math.abs(value) / largest) * 100)}%` as const
          return (
            <Animated.View key={member.id} entering={FadeInDown.delay(index * 50)}>
              <View className="gap-1">
                <View className="flex-row justify-between gap-3">
                  <Text variant="label" numberOfLines={1} className="flex-1">
                    {member.name}
                  </Text>
                  <Text
                    variant="label"
                    className={value > 0 ? 'text-success' : value < 0 ? 'text-destructive' : ''}
                  >
                    {value > 0 ? '+' : ''}
                    {money(value)}
                  </Text>
                </View>
                <View className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <View
                    className={`h-full rounded-full ${value >= 0 ? 'bg-success' : 'bg-destructive'}`}
                    style={{ width }}
                  />
                </View>
              </View>
            </Animated.View>
          )
        })}
      </View>

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Receipt width={width}>
          <View className="items-center gap-0.5">
            <Text className="text-2xl">{trip.emoji}</Text>
            <Text className="font-nunito-black text-base uppercase tracking-widest">
              {t('split.settleTitle')}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {trip.name}
            </Text>
          </View>
          <ReceiptRule />
          {transfers.length ? (
            transfers.map((item, index) => (
              <Animated.View
                key={`${item.from}-${item.to}`}
                entering={FadeInDown.delay(200 + index * 140)}
              >
                <View className="flex-row items-center gap-2">
                  <Text className="max-w-[30%] font-nunito-bold" numberOfLines={1}>
                    {name(item.from)}
                  </Text>
                  <Icon as={ArrowRight} size={16} color="coral" />
                  <Text className="flex-1 font-nunito-bold" numberOfLines={1}>
                    {name(item.to)}
                  </Text>
                  <Text className="font-nunito-black text-primary">{money(item.amount)}</Text>
                </View>
              </Animated.View>
            ))
          ) : (
            <View className="items-center gap-1 py-2">
              <View className="-rotate-6 rounded-lg border-2 border-stamp px-3 py-1">
                <Text className="font-nunito-black text-lg uppercase tracking-widest text-stamp">
                  {t('split.allSettled')}
                </Text>
              </View>
            </View>
          )}
          <ReceiptRule />
          <View className="flex-row justify-between">
            <Text className="font-nunito-bold uppercase tracking-widest" tone="muted">
              {t('split.total')}
            </Text>
            <Text className="font-nunito-black">{money(tripTotal(trip))}</Text>
          </View>
        </Receipt>
      </View>

      <Button
        variant="outline"
        icon={Share2}
        label={t('split.share')}
        onPress={() => void share()}
        testID="share-summary"
      />
    </View>
  )
}
