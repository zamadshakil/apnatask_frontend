import { Redirect, type Href, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import AccountUnavailable from '../src/components/AccountUnavailable';
import { StateView } from '../src/components/Screen';
import { type EntryQuery, parseEntryQuery, resolveEntryDestination } from '../src/navigation/entryIntent';
import { useSession } from '../src/providers/AuthProvider';

export default function Index() {
  const entry = parseEntryQuery(useLocalSearchParams<EntryQuery>());
  const { t } = useTranslation();
  const { session, user, loading, profileMissing, accountUnavailable, retryAccount } = useSession();
  if (loading) return <StateView title={t('accountStartup.opening')} loading />;
  if (accountUnavailable) return <AccountUnavailable onRetry={retryAccount} />;
  if (!session) return <Redirect href={{ pathname: '/(auth)/phone', params: entry }} />;
  if (profileMissing) return <Redirect href={{ pathname: '/(auth)/onboarding', params: entry }} />;
  if (!user) return <AccountUnavailable onRetry={retryAccount} />;
  // `/provider` is a real canonical route, but Expo's generated union currently
  // omits it because the legacy route-group tree exposes the same provider tabs.
  const pathname = resolveEntryDestination(entry.intent, user);
  return <Redirect href={entry.service && pathname === '/(customer)/task/new'
    ? { pathname, params: { service: entry.service } }
    : pathname as Href} />;
}
