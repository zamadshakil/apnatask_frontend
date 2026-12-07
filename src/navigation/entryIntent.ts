export type EntryIntent = 'customer' | 'provider' | 'post';
export type EntryDestination = '/(customer)/(tabs)' | '/(customer)/(tabs)/account' | '/(customer)/task/new' | '/(provider)/apply' | '/provider';
export type EntryQuery = { intent?: string | string[]; service?: string | string[] };

type EntryUser = {
  capabilities: readonly string[];
  provider_kyc_status?: string | null;
};

export function parseEntryIntent(value: string | string[] | undefined): EntryIntent {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate === 'provider' || candidate === 'post' ? candidate : 'customer';
}

export function parseServiceSlug(value: string | string[] | undefined): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && /^[a-z0-9-]{1,64}$/.test(candidate) ? candidate : undefined;
}

export function parseEntryQuery(query: EntryQuery): { intent: EntryIntent; service?: string } {
  const intent = parseEntryIntent(query.intent);
  const service = intent === 'post' ? parseServiceSlug(query.service) : undefined;
  return service ? { intent, service } : { intent };
}

export function resolveEntryDestination(intent: EntryIntent, user: EntryUser): EntryDestination {
  if (intent === 'post') return '/(customer)/task/new';
  if (intent === 'customer') return '/(customer)/(tabs)';
  if (user.capabilities.includes('provider')) return '/provider';
  if (user.provider_kyc_status === 'pending') return '/(customer)/(tabs)/account';
  return '/(provider)/apply';
}
