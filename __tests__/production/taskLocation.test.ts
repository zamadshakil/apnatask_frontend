import { addressPayload, hasPin, pinSummary } from '../../src/utils/taskLocation';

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
