import React from 'react';
import { Animated, TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import { usePressFeedback } from './Motion';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function PressTarget({ disabled, style, onPressIn, onPressOut, ...props }: TouchableOpacityProps) {
  const { scale, update } = usePressFeedback();
  return (
    <AnimatedTouchable
      {...props}
      disabled={disabled}
      style={[{ transform: [{ scale }] }, style]}
      onPressIn={(event) => { if (!disabled) update(true); onPressIn?.(event); }}
      onPressOut={(event) => { update(false); onPressOut?.(event); }}
    />
  );
}
