import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { Theme } from '../styles/theme';
import i18n from '../i18n';

// React Native's Alert.alert does nothing in a web browser, so every message
// and confirmation in the app goes through this one in-app dialog instead.

type ConfirmOptions = { title: string; message?: string; confirmLabel: string; cancelLabel: string; destructive?: boolean };
type DialogApi = { alert(title: string, message?: string): Promise<void>; confirm(options: ConfirmOptions): Promise<boolean> };
type OpenDialog = ConfirmOptions & { kind: 'alert' | 'confirm'; resolve: (value: boolean) => void };

const DialogContext = createContext<DialogApi | null>(null);

export function DialogProvider({ children }: React.PropsWithChildren) {
  const [open, setOpen] = useState<OpenDialog | null>(null);
  const current = useRef<OpenDialog | null>(null);

  const show = useCallback((dialog: Omit<OpenDialog, 'resolve'>) => new Promise<boolean>((resolve) => {
    // One dialog at a time: a double tap must not stack two confirmations.
    if (current.current) return resolve(false);
    current.current = { ...dialog, resolve };
    setOpen(current.current);
  }), []);

  const close = useCallback((value: boolean) => {
    const dialog = current.current;
    current.current = null;
    setOpen(null);
    dialog?.resolve(value);
  }, []);

  const api = useMemo<DialogApi>(() => ({
    alert: async (title, message) => {
      await show({ kind: 'alert', title, message, confirmLabel: i18n.t('everyday.ok'), cancelLabel: '' });
    },
    confirm: (options) => show({ kind: 'confirm', ...options }),
  }), [show]);

  return (
    <DialogContext.Provider value={api}>
      {children}
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => close(false)}>
        {open && <View style={styles.backdrop}>
          <View accessibilityRole="alert" accessibilityViewIsModal style={styles.card}>
            <Text style={styles.title}>{open.title}</Text>
            {!!open.message && <Text style={styles.message}>{open.message}</Text>}
            <View style={styles.actions}>
              {open.kind === 'confirm' && (
                <Pressable accessibilityRole="button" accessibilityLabel={open.cancelLabel} onPress={() => close(false)} style={[styles.button, styles.secondary]}>
                  <Text style={styles.secondaryText}>{open.cancelLabel}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={open.confirmLabel} onPress={() => close(true)}
                style={[styles.button, open.destructive ? styles.destructive : styles.primary]}>
                <Text style={styles.primaryText}>{open.confirmLabel}</Text>
              </Pressable>
            </View>
          </View>
        </View>}
      </Modal>
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogApi {
  const api = useContext(DialogContext);
  if (!api) throw new Error('useDialog must be used inside DialogProvider');
  return api;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(6, 30, 28, 0.45)', alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl },
  card: { width: '100%', maxWidth: 420, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.lg, padding: Theme.spacing.xl },
  title: { ...Theme.typography.h3, color: Theme.colors.textPrimary },
  message: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginTop: Theme.spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Theme.spacing.sm, marginTop: Theme.spacing.xl },
  button: { minHeight: 44, minWidth: 96, paddingHorizontal: Theme.spacing.lg, borderRadius: Theme.radius.action, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: Theme.colors.primary },
  destructive: { backgroundColor: Theme.colors.error },
  secondary: { backgroundColor: Theme.colors.surfaceMuted, borderWidth: 1, borderColor: Theme.colors.border },
  primaryText: { ...Theme.typography.body, fontWeight: '600', color: Theme.colors.white },
  secondaryText: { ...Theme.typography.body, fontWeight: '600', color: Theme.colors.textPrimary },
});
