import React from 'react';
import { ActivityIndicator, Platform, StyleProp, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { Theme } from '../styles/theme';
import PressTarget from './PressTarget';
import { Text } from './Typography';

interface ButtonProps {
  title: string;
  accessibilityLabel?: string;
  expanded?: boolean;
  onPress: () => void;
  type?: 'primary' | 'secondary' | 'outline' | 'accent' | 'danger' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export default function Button({ title, accessibilityLabel = title, expanded, onPress, type = 'primary', size = 'md', loading = false, disabled = false, icon, style, textStyle, testID }: ButtonProps) {
  const foreground = type === 'outline' || type === 'glass' ? Theme.colors.primary : Theme.colors.white;

  return (
    <PressTarget
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      aria-expanded={expanded}
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, sizeStyles[size], typeStyles[type], type === 'primary' && styles.primaryDepth, disabled && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.94}
    >
      {loading ? <ActivityIndicator size="small" color={foreground} /> : <>{icon}<Text style={[styles.text, sizeTextStyles[size], { color: foreground }, disabled && styles.disabledText, textStyle]}>{title}</Text></>}
    </PressTarget>
  );
}

const sizeStyles: Record<string, ViewStyle> = {
  sm: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 17 },
  md: { minHeight: 52, paddingVertical: 14, paddingHorizontal: 22 },
  lg: { minHeight: 58, paddingVertical: 17, paddingHorizontal: 28 },
};
const sizeTextStyles: Record<string, TextStyle> = { sm: { fontSize: 13 }, md: { fontSize: 16 }, lg: { fontSize: 17 } };
const typeStyles: Record<string, ViewStyle> = {
  primary: { backgroundColor: Theme.colors.primary, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  secondary: { backgroundColor: Theme.colors.primaryLight },
  outline: { backgroundColor: Theme.colors.surfaceGlassStrong, borderWidth: 1, borderColor: 'rgba(7,94,84,0.22)' },
  accent: { backgroundColor: Theme.colors.accent },
  danger: { backgroundColor: Theme.colors.error },
  glass: { backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: Theme.colors.glassBorder },
};

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: Theme.radius.action, gap: 8 },
  primaryDepth: Platform.OS === 'web' ? ({ boxShadow: Theme.webShadows.md } as ViewStyle) : Theme.shadows.md,
  text: { ...Theme.typography.button, flexShrink: 1 },
  disabled: { opacity: 0.45 },
  disabledText: { opacity: 0.8 },
});
