import React, { useEffect, useRef } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useAppReducedMotion } from '../providers/MotionSettings';
import { fadeTiming, pressSpring } from '../styles/motionPreset';
import { Theme } from '../styles/theme';
import i18n from '../i18n';
import TactilePressable from './TactilePressable';
import { Text } from './Typography';

export type OfferReviewSheetProps = React.PropsWithChildren<{
  title: string;
  busy: boolean;
  onClose: () => void;
}>;

export default function OfferReviewSheet({ title, busy, onClose, children }: OfferReviewSheetProps) {
  const { height } = useWindowDimensions();
  const reduced = useAppReducedMotion();
  const offset = useRef(new Animated.Value(reduced ? 0 : 32)).current;
  const current = useRef({ busy, onClose, reduced });
  current.current = { busy, onClose, reduced };
  const start = useRef(0);
  useEffect(() => {
    if (reduced) {
      offset.setValue(0);
      return;
    }
    const animation = Animated.timing(offset, { ...fadeTiming, toValue: 0, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [reduced, offset]);

  const settle = () => {
    if (current.current.reduced) offset.setValue(0);
    else Animated.spring(offset, { ...pressSpring, toValue: 0, overshootClamping: true, useNativeDriver: false }).start();
  };
  const gesture = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, state) => !current.current.reduced && !current.current.busy && Math.abs(state.dy) > 6 && Math.abs(state.dy) > Math.abs(state.dx),
    onPanResponderGrant: () => offset.stopAnimation((value) => { start.current = value; }),
    onPanResponderMove: (_, state) => offset.setValue(Math.max(0, start.current + state.dy)),
    onPanResponderRelease: (_, state) => {
      if (!current.current.busy && (state.dy > 95 || (state.dy > 24 && state.vy > 0.65))) current.current.onClose();
      else settle();
    },
    onPanResponderTerminate: settle,
  })).current;
  const close = () => { if (!busy) onClose(); };

  return (
    <Modal transparent animationType="none" visible onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} importantForAccessibility="no" />
        <Animated.View accessibilityViewIsModal style={[styles.panel, { maxHeight: height * 0.9, transform: [{ translateY: offset }] }]}>
          <SafeAreaView edges={['bottom']} style={styles.safe}>
            <View {...gesture.panHandlers} style={styles.handle} accessible={false}><View style={styles.grip} /></View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.title}>{title}</Text>
                <TactilePressable
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('quote.close')}
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={close}
                  style={[styles.closeButton, busy && styles.disabled]}
                >
                  <X size={18} color={Theme.colors.primary} strokeWidth={1.8} accessible={false} />
                </TactilePressable>
              </View>
              {children}
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12,32,26,.48)' },
  panel: { alignSelf: 'center', width: '100%', maxWidth: 560, backgroundColor: Theme.colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, flexShrink: 1 },
  safe: { flexShrink: 1 },
  handle: { minHeight: 34, justifyContent: 'center', alignItems: 'center' },
  grip: { width: 36, height: 4, borderRadius: 2, backgroundColor: Theme.colors.textTertiary },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 },
  title: { ...Theme.typography.h2, color: Theme.colors.textPrimary, flexShrink: 1 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Theme.radius.action, borderWidth: 1, borderColor: Theme.colors.border },
  disabled: { opacity: 0.55 },
});
