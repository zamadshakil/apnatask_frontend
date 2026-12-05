import type { Session } from '@supabase/supabase-js';
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import Index from '../../app/index';
import { ACCOUNT_LOAD_TIMEOUT_MS, AuthProvider } from '../../src/providers/AuthProvider';
import { typedApi } from '../../src/services/api';
import { supabase } from '../../src/services/supabaseClient';

jest.mock('../../src/config/runtime', () => ({ runtime: {} }));
jest.mock('../../src/services/api', () => ({ typedApi: { GET: jest.fn() } }));
jest.mock('../../src/services/supabaseClient', () => ({
  supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn() } },
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({
  t: (key: string) => ({
    'accountStartup.opening': 'Opening ApnaTask…',
    'accountStartup.unavailable': 'Couldn’t load ApnaTask',
    'common.retry': 'Try again',
  } as Record<string, string>)[key] ?? key,
}) }));
jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return {
    useLocalSearchParams: jest.fn(),
    Redirect: ({ href }: { href: unknown }) => <Text>{JSON.stringify(href)}</Text>,
  };
});

const getSession = jest.mocked(supabase.auth.getSession);
const onAuthStateChange = jest.mocked(supabase.auth.onAuthStateChange);
const getProfile = typedApi.GET as jest.Mock;
const testSession = { access_token: 'synthetic-token', user: { id: 'synthetic-user' } } as Session;

function openApp() {
  return render(<AuthProvider><Index /></AuthProvider>);
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers();
  jest.mocked(useLocalSearchParams).mockReturnValue({ intent: 'provider' });
  getSession.mockResolvedValue({ data: { session: testSession }, error: null });
  onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } } as ReturnType<typeof supabase.auth.onAuthStateChange>);
});

afterEach(() => jest.useRealTimers());

test('a stalled profile request stops loading and Retry opens the original destination', async () => {
  getProfile.mockImplementationOnce(() => new Promise(() => undefined));
  const screen = openApp();
  expect(screen.getByText('Opening ApnaTask…')).toBeTruthy();

  await act(async () => jest.advanceTimersByTimeAsync(ACCOUNT_LOAD_TIMEOUT_MS));

  expect(screen.getByText('Couldn’t load ApnaTask')).toBeTruthy();
  expect(screen.queryByText('Opening ApnaTask…')).toBeNull();
  expect(getProfile.mock.calls[0][1].signal.aborted).toBe(true);
  expect(getProfile.mock.calls[0][1].headers.Authorization).toBe('Bearer synthetic-token');

  getProfile.mockResolvedValueOnce({ data: { capabilities: ['provider'] }, response: { status: 200 } });
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Try again' })));
  expect(screen.getByText('"/provider"')).toBeTruthy();
  expect(getSession).toHaveBeenCalledTimes(2);
});

test('a stalled session lookup also stops loading before any profile fetch', async () => {
  getSession.mockImplementationOnce(() => new Promise(() => undefined));
  const screen = openApp();
  await act(async () => jest.advanceTimersByTimeAsync(ACCOUNT_LOAD_TIMEOUT_MS));
  expect(screen.getByText('Couldn’t load ApnaTask')).toBeTruthy();
  expect(getProfile).not.toHaveBeenCalled();
});

test.each([503, 404])('an HTTP %s from the host is shown as an outage', async (status) => {
  getProfile.mockResolvedValue({ response: { status }, error: 'Host unavailable' });
  const screen = openApp();
  await act(async () => undefined);
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  expect(screen.queryByText(/onboarding/)).toBeNull();
});

test('a confirmed missing profile still opens onboarding with the original intent', async () => {
  getProfile.mockResolvedValue({ response: { status: 404 }, error: { detail: 'ApnaTask profile not found' } });
  const screen = openApp();
  await act(async () => undefined);
  expect(screen.getByText('{"pathname":"/(auth)/onboarding","params":{"intent":"provider"}}')).toBeTruthy();
});

test('a signed-out visit still opens sign-in', async () => {
  getSession.mockResolvedValue({ data: { session: null }, error: null });
  const screen = openApp();
  await act(async () => undefined);
  expect(screen.getByText('{"pathname":"/(auth)/phone","params":{"intent":"provider"}}')).toBeTruthy();
  expect(getProfile).not.toHaveBeenCalled();
});

test('a pending profile response cannot restore a session after sign-out', async () => {
  let finishProfile: (value: unknown) => void = () => undefined;
  getProfile.mockImplementationOnce(() => new Promise((resolve) => { finishProfile = resolve; }));
  const screen = openApp();
  await act(async () => undefined);
  const authChanged = onAuthStateChange.mock.calls[0][0];

  await act(async () => authChanged('SIGNED_OUT', null));
  await act(async () => finishProfile({ data: { capabilities: ['provider'] }, response: { status: 200 } }));

  expect(screen.getByText('{"pathname":"/(auth)/phone","params":{"intent":"provider"}}')).toBeTruthy();
  expect(screen.queryByText('"/provider"')).toBeNull();
});
