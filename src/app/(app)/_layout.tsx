import { Redirect, Tabs } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { StampTabBar } from '@/components/navigation/stamp-tab-bar'
import { useAppStore } from '@/features/app'

export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useAppStore((state) => state.onboarded)

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <Tabs tabBar={(props) => <StampTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.home'), tabBarButtonTestID: 'tab-home' }}
      />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  )
}
