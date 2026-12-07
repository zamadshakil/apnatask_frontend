import { motionTokens } from '@animate-ui/react/utils/motion';
import { Easing } from 'react-native';

export const pressScale = motionTokens.scale.press;
export const pressSpring = { stiffness: motionTokens.spring.press.stiffness, damping: motionTokens.spring.press.damping, mass: 1 };
export const fadeTiming = { duration: motionTokens.transition.fade.duration * 1000, easing: Easing.bezier(...motionTokens.ease.out) };
