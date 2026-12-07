import { Easing } from 'react-native';

// Animate UI 2.4.6 press and fade tokens, adapted to React Native Animated units.
export const pressScale = 0.97;
export const pressSpring = { stiffness: 550, damping: 30, mass: 1 };
export const fadeTiming = { duration: 200, easing: Easing.bezier(0.23, 1, 0.32, 1) };
