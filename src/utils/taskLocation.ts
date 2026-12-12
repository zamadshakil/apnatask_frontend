// The map pin is the task location. Area names are helpful but optional: a
// missing name must never stop a customer from posting.

type PinDraft = { latitude?: number; longitude?: number };
type NamedDraft = PinDraft & { address?: string; area?: string; city?: string };

export function hasPin(draft: PinDraft): draft is { latitude: number; longitude: number } {
  return typeof draft.latitude === 'number' && Number.isFinite(draft.latitude)
    && typeof draft.longitude === 'number' && Number.isFinite(draft.longitude);
}

export function pinSummary(draft: NamedDraft, fallback: string): string {
  const names = [draft.area?.trim(), draft.city?.trim()].filter((value): value is string => !!value);
  return [...new Set(names)].join(' · ') || fallback;
}

export function addressPayload(draft: NamedDraft & { latitude: number; longitude: number }) {
  return {
    label: 'Task location',
    address_line: draft.address?.trim() ?? '',
    area: draft.area?.trim() ?? '',
    city: draft.city?.trim() ?? '',
    latitude: draft.latitude,
    longitude: draft.longitude,
  };
}
