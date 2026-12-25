import { addressPayload, hasPin, pinSummary, savedPinLabel, savedPinUrl } from '../../src/utils/taskLocation';

test('a pin needs both coordinates, and zero is a valid coordinate', () => {
  expect(hasPin({ latitude: 33.7, longitude: 73.0 })).toBe(true);
  expect(hasPin({ latitude: 0, longitude: 0 })).toBe(true);
  expect(hasPin({ latitude: 33.7 })).toBe(false);
  expect(hasPin({})).toBe(false);
});

test('pin summary joins known names and falls back when blank', () => {
  expect(pinSummary({ area: 'F-8', city: 'Islamabad', latitude: 33.7 }, 'Pinned location')).toBe('F-8 · Islamabad');
  expect(pinSummary({ area: 'Islamabad', city: 'Islamabad' }, 'Pinned location')).toBe('Islamabad');
  expect(pinSummary({ area: ' ', city: '' }, 'Pinned location')).toBe('Pinned location');
});

test('address payload trims names and allows blanks', () => {
  expect(addressPayload({ latitude: 33.7, longitude: 73.0, address: ' Street 5 ', area: ' F-8', city: undefined })).toEqual({
    label: 'Task location', address_line: 'Street 5', area: 'F-8', city: '', latitude: 33.7, longitude: 73.0,
  });
});

test('an assigned pin stays usable when the address lookup found no name', () => {
  const pin = { address_line: ' ', area: '', city: '', latitude: 31.51, longitude: 74.34 };
  expect(savedPinLabel(pin, 'Pinned location')).toBe('Pinned location');
  expect(savedPinLabel({ ...pin, area: 'Gulberg', city: 'Lahore' }, 'Pinned location')).toBe('Gulberg · Lahore');
  expect(savedPinUrl(pin)).toBe('https://www.openstreetmap.org/?mlat=31.51&mlon=74.34#map=18/31.51/74.34');
});
