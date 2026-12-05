import { Redirect, type Href, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import AccountUnavailable from '../src/components/AccountUnavailable';
import { StateView } from '../src/components/Screen';
import { parseEntryIntent, resolveEntryDestination } from '../src/navigation/entryIntent';
import { useSession } from '../src/providers/AuthProvider';

export default function Index() {
  const params = useLocalSearchParams<{ intent?: string | string[] }>();
  const intent = parseEntryIntent(params.intent);
  const { t } = useTranslation();
  const { session, user, loading, profileMissing, accountUnavailable, retryAccount } = useSession();
  if (loading) return <StateView title={t('accountStartup.opening')} loading />;
  if (accountUnavailable) return <AccountUnavailable onRetry={retryAccount} />;
  if (!session) return <Redirect href={{ pathname: '/(auth)/phone', params: { intent } }} />;
  if (profileMissing) return <Redirect href={{ pathname: '/(auth)/onboarding', params: { intent } }} />;
  if (!user) return <AccountUnavailable onRetry={retryAccount} />;
  // `/provider` is a real canonical route, but Expo's generated union currently
  // omits it because the legacy route-group tree exposes the same provider tabs.
  return <Redirect href={resolveEntryDestination(intent, user) as Href} />;
}
