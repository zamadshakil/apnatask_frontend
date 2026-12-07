import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleProp, ViewStyle } from 'react-native';
import { useAppReducedMotion } from '../providers/MotionSettings';
import { fadeTiming, pressScale, pressSpring } from '../styles/motionPreset';

const useNativeDriver = Platform.OS !== 'web';

export function usePressFeedback(pressedScale = pressScale) {
  const reduce = useAppReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) scale.setValue(1);
    return () => scale.stopAnimation();
  }, [reduce, scale]);

  function update(pressed: boolean) {
    if (reduce) return;
    Animated.spring(scale, { toValue: pressed ? pressedScale : 1, ...pressSpring, useNativeDriver }).start();
  }

  return { scale, update };
}

export function FadeIn({ children, delay = 0, distance = 6, style }: React.PropsWithChildren<{ delay?: number; distance?: number; style?: StyleProp<ViewStyle> }>) {
  const reduce = useAppReducedMotion();
  // Web pages render readable content in the initial HTML. The native entry
  // animation is short and carries no state or interaction gate.
  const animate = useNativeDriver && !reduce;
  const progress = useRef(new Animated.Value(animate ? 0 : 1)).current;
  useEffect(() => {
    if (!animate) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, { ...fadeTiming, toValue: 1, delay: Math.min(delay, 80), useNativeDriver });
    animation.start();
    return () => animation.stop();
  }, [animate, delay, progress]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return <Animated.View style={[style, animate && { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}
