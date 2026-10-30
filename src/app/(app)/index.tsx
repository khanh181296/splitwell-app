import { router } from 'expo-router'
import { Plus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'

import { Float } from '@/components/motion'
import { Button, Screen, Text } from '@/components/ui'
import { formatMoney, TripTicket, tripTotal, useSplitStore } from '@/features/split'
import { analytics } from '@/lib/analytics'
import { useLanguage } from '@/lib/i18n'
import { playEffect, useScreenMusic } from '@/lib/sound'

export default function TripsScreen() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const trips = useSplitStore((state) => state.trips)
  useScreenMusic('world')

  const trySample = () => {
    const store = useSplitStore.getState()
    const sample = t('split.sample', { returnObjects: true }) as {
      name: string
      currency: string
      members: string[]
      expenses: [title: string, amount: number, payer: number][]
    }
    const id = store.saveTrip({
      name: sample.name,
      emoji: '🏖️',
      currency: sample.currency,
      members: sample.members.join('\n'),
    })
    const members = useSplitStore.getState().trips.find((trip) => trip.id === id)!.members
    for (const [title, amount, payer] of [...sample.expenses].reverse()) {
      store.saveExpense(id, {
        title,
        amount,
        paidBy: members[payer]!.id,
        splitAmong: members.map((member) => member.id),
      })
    }
    playEffect('kaching')
    analytics.track({ name: 'trip_created', members: members.length, sample: true })
    router.push({ pathname: '/trip/[id]', params: { id } })
  }

  return (
    <Screen scroll contentClassName="gap-4">
      <Text variant="h1">{t('split.title')}</Text>

      {trips.length === 0 ? (
        <View className="items-center gap-3 rounded-3xl bg-secondary p-6">
          <Float>
            <Text className="text-7xl">💸</Text>
          </Float>
          <Text variant="h3" className="text-center">
            {t('split.emptyTitle')}
          </Text>
          <Text tone="muted" className="text-center">
            {t('split.emptyBody')}
          </Text>
          <Button
            className="self-stretch"
            icon={Plus}
            label={t('split.newTrip')}
            onPress={() => router.push('/trip-edit')}
            testID="new-trip"
          />
          <Button
            className="self-stretch"
            variant="outline"
            label={t('split.trySample')}
            onPress={trySample}
            testID="sample-trip"
          />
        </View>
      ) : (
        <>
          {trips.map((trip, index) => (
            <Animated.View key={trip.id} entering={FadeInDown.delay(index * 60)}>
              <TripTicket
                trip={trip}
                total={formatMoney(tripTotal(trip), trip.currency, language)}
                totalLabel={t('split.total')}
                meta={t('split.tripMeta', {
                  members: trip.members.length,
                  expenses: trip.expenses.length,
                })}
                date={new Intl.DateTimeFormat(language, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }).format(trip.createdAt)}
              />
            </Animated.View>
          ))}
          <Button
            icon={Plus}
            variant="outline"
            label={t('split.newTrip')}
            onPress={() => router.push('/trip-edit')}
            testID="new-trip"
          />
        </>
      )}
    </Screen>
  )
}
