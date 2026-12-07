import { Platform, type TextStyle } from 'react-native';

const faces = {
  400: 'Roboto-Regular',
  500: 'Roboto-Medium',
  600: 'Roboto-SemiBold',
  700: 'Roboto-Bold',
  800: 'Roboto-ExtraBold',
} as const;

export function roboto(weight: TextStyle['fontWeight'] = '400'): TextStyle {
  if (Platform.OS === 'web') return { fontFamily: 'Roboto, Arial, sans-serif', fontWeight: weight };
  const numeric = weight === 'bold' ? 700 : Number(weight) || 400;
  const face = Math.min(800, Math.max(400, Math.round(numeric / 100) * 100)) as keyof typeof faces;
  return { fontFamily: faces[face], fontWeight: 'normal' };
}
