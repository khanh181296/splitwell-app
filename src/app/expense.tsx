import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Pressable, View } from 'react-native'

import { SubScreen } from '@/components/layout/sub-screen'
import { Button, Chip, Input, Text } from '@/components/ui'
import {
  currencyDigits,
  formatMoney,
  parseAmount,
  splitEqually,
  useSplitStore,
  useTrip,
} from '@/features/split'
import { maybeShowInterstitial } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { useLanguage } from '@/lib/i18n'
import { playEffect } from '@/lib/sound'

/** Add or edit one expense: what, how much, who paid and who shares it */
export default function ExpenseScreen() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { tripId, id } = useLocalSearchParams<{ tripId: string; id?: string }>()
  const trip = useTrip(tripId)
  const existing = trip?.expenses.find((item) => item.id === id)
  const digits = currencyDigits(trip?.currency ?? 'USD')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [amountText, setAmountText] = useState(existing ? String(existing.amount) : '')
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? trip?.members[0]?.id ?? '')
  const [splitAmong, setSplitAmong] = useState<string[]>(
    existing?.splitAmong ?? trip?.members.map((member) => member.id) ?? [],
  )

  if (!trip) return null

  const amount = parseAmount(amountText, digits)
  const valid = title.trim() && amount && paidBy && splitAmong.length > 0
  const share =
    amount && splitAmong.length ? splitEqually(amount, splitAmong.length, digits)[0]! : 0
  const allSelected = splitAmong.length === trip.members.length

  const toggle = (memberId: string) => {
    void Haptics.selectionAsync()
    setSplitAmong((current) =>
      current.includes(memberId)
        ? current.filter((item) => item !== memberId)
        : [...current, memberId],
    )
  }

  const save = () => {
    useSplitStore.getState().saveExpense(trip.id, {
      id: existing?.id,
      title: title.trim(),
      amount: amount!,
      paidBy,
      splitAmong,
    })
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    playEffect('kaching')
    if (!existing) analytics.track({ name: 'expense_added', sharers: splitAmong.length })
    router.back()
    maybeShowInterstitial()
  }

  const remove = () =>
    Alert.alert(t('split.deleteExpenseTitle'), existing?.title, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          useSplitStore.getState().removeExpense(trip.id, existing!.id)
          router.back()
        },
      },
    ])

  return (
    <SubScreen title={existing ? t('split.editExpense') : t('split.addExpense')}>
      <Input
        label={t('split.expenseTitle')}
        value={title}
        onChangeText={setTitle}
        placeholder={t('split.expenseTitlePlaceholder')}
        maxLength={50}
      />
      <Input
        label={t('split.amount', { currency: trip.currency })}
        value={amountText}
        onChangeText={setAmountText}
        placeholder={digits ? '0.00' : '0'}
        keyboardType={digits ? 'decimal-pad' : 'number-pad'}
        hint={amount ? formatMoney(amount, trip.currency, language) : undefined}
        testID="expense-amount"
      />

      <View className="gap-2">
        <Text variant="label">{t('split.paidBy')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {trip.members.map((member) => (
            <Chip
              key={member.id}
              label={member.name}
              selected={member.id === paidBy}
              onPress={() => setPaidBy(member.id)}
            />
          ))}
        </View>
      </View>

      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Text variant="label">{t('split.splitAmong')}</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() =>
              setSplitAmong(allSelected ? [] : trip.members.map((member) => member.id))
            }
          >
            <Text variant="caption" tone="primary">
              {allSelected ? t('split.selectNone') : t('split.selectAll')}
            </Text>
          </Pressable>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {trip.members.map((member) => (
            <Chip
              key={member.id}
              emoji={splitAmong.includes(member.id) ? '✓' : undefined}
              label={member.name}
              selected={splitAmong.includes(member.id)}
              onPress={() => toggle(member.id)}
            />
          ))}
        </View>
        {share > 0 && (
          <Text variant="caption" tone="muted">
            {t('split.eachPays', {
              amount: formatMoney(share, trip.currency, language),
              count: splitAmong.length,
            })}
          </Text>
        )}
      </View>

      <Button label={t('common.save')} disabled={!valid} onPress={save} testID="save-expense" />
      {existing && (
        <Button variant="ghost" icon={Trash2} label={t('split.deleteExpense')} onPress={remove} />
      )}
    </SubScreen>
  )
}
