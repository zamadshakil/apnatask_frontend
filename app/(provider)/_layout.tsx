import { Stack } from 'expo-router';
import React from 'react';
import { Theme } from '../../src/styles/theme';
import { roboto } from '../../src/styles/roboto';
import { useAppReducedMotion } from '../../src/providers/MotionSettings';
import i18n from '../../src/i18n';

export default function ProviderLayout() {
  const reduced = useAppReducedMotion();
  return (
    <Stack screenOptions={{ animation: reduced ? 'none' : 'slide_from_right', contentStyle: { backgroundColor: Theme.colors.background }, headerShadowVisible: false, headerStyle: { backgroundColor: Theme.colors.background }, headerTitleStyle: { ...roboto('600'), color: Theme.colors.textPrimary } }}>
      <Stack.Screen name="apply" options={{ title: i18n.t('nav.becomeProvider') }} />
      <Stack.Screen name="kyc" options={{ title: i18n.t('nav.identity') }} />
      <Stack.Screen name="area" options={{ title: i18n.t('everyday.workArea') }} />
      <Stack.Screen name="services" options={{ title: i18n.t('everyday.services') }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="job/[id]" options={{ title: i18n.t('nav.taskOffer') }} />
      <Stack.Screen name="thread/[id]" options={{ title: i18n.t('nav.conversation') }} />
    </Stack>
  );
}
