import type { Session } from '@supabase/supabase-js';
import { act, fireEvent, render } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import Onboarding from '../../app/(auth)/onboarding';
import { AuthProvider, useSession } from '../../src/providers/AuthProvider';
import { typedApi } from '../../src/services/api';
import { supabase } from '../../src/services/supabaseClient';

jest.mock('../../src/config/runtime', () => ({ runtime: {} }));
jest.mock('../../src/services/api', () => ({
  createIdempotencyKey: jest.fn(() => 'test-request-key'),
  typedApi: { GET: jest.fn(), POST: jest.fn() },
}));
jest.mock('../../src/services/supabaseClient', () => ({
  supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn() } },
}));
jest.mock('../../src/i18n', () => ({
  __esModule: true,
  default: { language: 'en' },
  setLocale: jest.fn(async () => undefined),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

const readProfile = typedApi.GET as jest.Mock;
const saveProfile = typedApi.POST as jest.Mock;
const testSession = { access_token: 'synthetic-token', user: { id: 'synthetic-user' } } as Session;

function CurrentProfile() {
  const { user } = useSession();
  return <Text>{user?.display_name}</Text>;
}

async function openForm() {
  const screen = render(<AuthProvider><Onboarding /><CurrentProfile /></AuthProvider>);
  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'English' })));
  fireEvent.changeText(screen.getByDisplayValue(''), 'Sample Customer');
  return screen;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.mocked(useLocalSearchParams).mockReturnValue({ intent: 'provider' });
  jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: testSession }, error: null });
  jest.mocked(supabase.auth.onAuthStateChange).mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  } as ReturnType<typeof supabase.auth.onAuthStateChange>);
  readProfile.mockReset().mockResolvedValue({ response: { status: 404 }, error: { detail: 'ApnaTask profile not found' } });
  saveProfile.mockReset();
});

afterEach(() => jest.useRealTimers());

test('a stalled profile save allows retry and keeps the entered name', async () => {
  saveProfile.mockImplementation(() => new Promise(() => undefined));
  const screen = await openForm();
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'onboarding.create' })); });
  expect(screen.getByRole('button', { name: 'onboarding.create' })).toBeBusy();

  await act(async () => jest.advanceTimersByTimeAsync(12_000));
  expect(screen.getByRole('alert').props.children).toBe('onboarding.saveTimeout');
  expect(screen.getByDisplayValue('Sample Customer')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'common.retry' })).toBeEnabled();
  expect(saveProfile.mock.calls[0][1].signal.aborted).toBe(true);
});

test('a successful profile save can continue without a second profile read', async () => {
  readProfile.mockImplementationOnce(() => Promise.resolve({
    response: { status: 404 }, error: { detail: 'ApnaTask profile not found' },
  })).mockImplementation(() => new Promise(() => undefined));
  saveProfile.mockResolvedValue({
    response: { status: 200 },
    data: {
      id: 'synthetic-user',
      display_name: 'Sample Customer',
      phone: null,
      locale: 'en',
      provider_id: null,
      provider_kyc_status: null,
      capabilities: ['customer'],
    },
  });
  const screen = await openForm();
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'onboarding.create' })); });
  expect(screen.getByText('Sample Customer')).toBeTruthy();
  expect(router.replace).toHaveBeenCalledWith({ pathname: '/', params: { intent: 'provider' } });
});
