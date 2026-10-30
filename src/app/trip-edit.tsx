import { router, useLocalSearchParams } from 'expo-router'
import { Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, ScrollView, View } from 'react-native'

import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Chip, Input, Text } from '@/components/ui'
import {
  CURRENCIES,
  MAX_MEMBERS,
  parseMembers,
  TRIP_EMOJIS,
  useSplitStore,
  useTrip,
} from '@/features/split'
import { analytics } from '@/lib/analytics'
import { useLanguage } from '@/lib/i18n'
import { playEffect } from '@/lib/sound'

const DEFAULT_CURRENCY: Record<string, string> = {
  vi: 'VND',
  en: 'USD',
  es: 'EUR',
  ko: 'KRW',
  ja: 'JPY',
  zh: 'CNY',
}

/** Create a trip or group, or edit its name, currency and members */
export default function TripEditScreen() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const existing = useTrip(id)
  const [name, setName] = useState(existing?.name ?? '')
  const [emoji, setEmoji] = useState(existing?.emoji ?? TRIP_EMOJIS[0]!)
  const [currency, setCurrency] = useState(
    existing?.currency ?? DEFAULT_CURRENCY[language] ?? 'USD',
  )
  const [members, setMembers] = useState(existing?.members.map((m) => m.name).join('\n') ?? '')
  const count = parseMembers(members).length
  const valid = name.trim() && count >= 2

  const save = () => {
    const tripId = useSplitStore
      .getState()
      .saveTrip({ id: existing?.id, name: name.trim(), emoji, currency, members })
    playEffect('kaching')
    if (existing) router.back()
    else {
      analytics.track({ name: 'trip_created', members: count, sample: false })
      router.replace({ pathname: '/trip/[id]', params: { id: tripId } })
    }
  }

  const remove = () =>
    Alert.alert(t('split.deleteTripTitle'), t('split.deleteTripBody', { name: existing?.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          useSplitStore.getState().removeTrip(existing!.id)
          router.dismissTo('/')
        },
      },
    ])

  return (
    <SubScreen title={existing ? t('split.editTrip') : t('split.newTrip')}>
      <View className="flex-row flex-wrap gap-2">
        {TRIP_EMOJIS.map((item) => (
          <Chip key={item} label={item} selected={item === emoji} onPress={() => setEmoji(item)} />
        ))}
      </View>
      <Input
        label={t('split.tripName')}
        value={name}
        onChangeText={setName}
        placeholder={t('split.tripNamePlaceholder')}
        maxLength={40}
      />
      <View className="gap-2">
        <Text variant="label">{t('split.currency')}</Text>
        <ScrollView
          horizontal
          className="grow-0"
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {CURRENCIES.map((item) => (
            <Chip
              key={item}
              label={item}
              selected={item === currency}
              onPress={() => setCurrency(item)}
            />
          ))}
        </ScrollView>
      </View>
      <Input
        label={t('split.members', { count, max: MAX_MEMBERS })}
        hint={t('split.membersHint')}
        value={members}
        onChangeText={setMembers}
        placeholder={t('split.membersPlaceholder')}
        multiline
        className="min-h-40"
        autoCapitalize="words"
      />
      <Button label={t('common.save')} disabled={!valid} onPress={save} testID="save-trip" />
      {existing && (
        <Button variant="ghost" icon={Trash2} label={t('split.deleteTrip')} onPress={remove} />
      )}
    </SubScreen>
  )
}
