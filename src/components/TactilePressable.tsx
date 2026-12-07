import React from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { usePressFeedback } from './Motion';

interface TactilePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
}

export default function TactilePressable({ style, pressedScale, onPressIn, onPressOut, children, ...props }: TactilePressableProps) {
  const { scale, update } = usePressFeedback(pressedScale);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...props}
        onPressIn={(event) => { update(true); onPressIn?.(event); }}
        onPressOut={(event) => { update(false); onPressOut?.(event); }}
        style={({ pressed }) => [style, pressed && { opacity: 0.92 }]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
