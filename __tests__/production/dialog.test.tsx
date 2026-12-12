import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { DialogProvider, useDialog } from '../../src/components/Dialog';

let dialog: ReturnType<typeof useDialog>;
function Capture() {
  dialog = useDialog();
  return <Text>ready</Text>;
}
const setup = () => render(<DialogProvider><Capture /></DialogProvider>);
const deleteOptions = {
  title: 'Delete your account?', message: 'This starts deletion.', confirmLabel: 'Delete account', cancelLabel: 'Keep account', destructive: true,
};

it('resolves true and closes when the confirm button is pressed', async () => {
  const screen = setup();
  let result!: Promise<boolean>;
  act(() => { result = dialog.confirm(deleteOptions); });
  expect(screen.getByText('Delete your account?')).toBeTruthy();
  expect(screen.getByText('This starts deletion.')).toBeTruthy();
  fireEvent.press(screen.getByText('Delete account'));
  await expect(result).resolves.toBe(true);
  expect(screen.queryByText('Delete your account?')).toBeNull();
});

it('resolves false when cancelled', async () => {
  const screen = setup();
  let result!: Promise<boolean>;
  act(() => { result = dialog.confirm(deleteOptions); });
  fireEvent.press(screen.getByText('Keep account'));
  await expect(result).resolves.toBe(false);
});

it('alert resolves after OK', async () => {
  const screen = setup();
  let result!: Promise<void>;
  act(() => { result = dialog.alert('Export requested'); });
  fireEvent.press(screen.getByText('OK'));
  await expect(result).resolves.toBeUndefined();
  expect(screen.queryByText('Export requested')).toBeNull();
});

it('does not stack a second dialog over an open one', async () => {
  const screen = setup();
  let first!: Promise<boolean>;
  let second!: Promise<boolean>;
  act(() => { first = dialog.confirm(deleteOptions); });
  act(() => { second = dialog.confirm({ ...deleteOptions, title: 'Second dialog' }); });
  await expect(second).resolves.toBe(false);
  expect(screen.queryByText('Second dialog')).toBeNull();
  fireEvent.press(screen.getByText('Keep account'));
  await expect(first).resolves.toBe(false);
});
