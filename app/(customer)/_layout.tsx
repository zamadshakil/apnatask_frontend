import { Redirect, Stack } from 'expo-router';
import React from 'react';
import AccountUnavailable from '../../src/components/AccountUnavailable';
import { StateView } from '../../src/components/Screen';
import { useSession } from '../../src/providers/AuthProvider';
import { Theme } from '../../src/styles/theme';
import { roboto } from '../../src/styles/roboto';
import { useAppReducedMotion } from '../../src/providers/MotionSettings';
import i18n from '../../src/i18n';

export default function CustomerLayout() {
  const reduced = useAppReducedMotion();
  const { session, user, loading, profileMissing, accountUnavailable, retryAccount } = useSession();
  if (loading) return <StateView title={i18n.t('nav.loadingAccount')} loading />;
  if (accountUnavailable) return <AccountUnavailable onRetry={retryAccount} />;
  if (!session) return <Redirect href="/(auth)/phone" />;
  if (profileMissing) return <Redirect href="/(auth)/onboarding" />;
  if (!user) return <AccountUnavailable onRetry={retryAccount} />;
  return <Stack screenOptions={{ animation: reduced ? 'none' : 'slide_from_right', headerShadowVisible: false, headerTintColor: Theme.colors.primary, headerStyle: { backgroundColor: Theme.colors.background }, headerTitleStyle: { ...roboto('600'), color: Theme.colors.textPrimary }, contentStyle: { backgroundColor: Theme.colors.background } }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="task/new" options={{ title: i18n.t('nav.postTask'), presentation: 'modal', animation: reduced ? 'none' : 'slide_from_bottom' }} /><Stack.Screen name="task/[id]" options={{ title: i18n.t('nav.taskDetails') }} /><Stack.Screen name="thread/[id]" options={{ title: i18n.t('nav.conversation') }} /><Stack.Screen name="support" options={{ title: i18n.t('nav.support'), presentation: 'modal', animation: reduced ? 'none' : 'slide_from_bottom' }} /></Stack>;
}
