import { Redirect, Stack } from 'expo-router';
import React from 'react';
import AccountUnavailable from '../../src/components/AccountUnavailable';
import { StateView } from '../../src/components/Screen';
import { useSession } from '../../src/providers/AuthProvider';
import { Theme } from '../../src/styles/theme';
import i18n from '../../src/i18n';

export default function CanonicalProviderLayout() {
  const { user, loading, accountUnavailable, retryAccount } = useSession();
  if (loading) return <StateView title={i18n.t('nav.checkingProvider')} loading />;
  if (accountUnavailable) return <AccountUnavailable onRetry={retryAccount} />;
  if (!user?.capabilities.includes('provider')) return <Redirect href="/account" />;
  return <Stack screenOptions={{ animation: 'slide_from_right', contentStyle: { backgroundColor: Theme.colors.background }, headerShadowVisible: false, headerStyle: { backgroundColor: Theme.colors.background }, headerTitleStyle: { color: Theme.colors.textPrimary } }}><Stack.Screen name="(tabs)" options={{ headerShown: false }} /><Stack.Screen name="job/[id]" options={{ title: i18n.t('nav.taskOffer') }} /><Stack.Screen name="thread/[id]" options={{ title: i18n.t('nav.conversation') }} /></Stack>;
}
